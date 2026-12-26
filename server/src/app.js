import { randomUUID } from 'node:crypto';
import { Hono } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';
import { HTTPException } from 'hono/http-exception';
import { one, query, transaction } from './db.js';
import { checkTotp, deviceName, fail, hashSecret, newToken, newTotpSecret, rateLimit, sha256, verifySecret } from './security.js';

const COOKIE = 'pv_session';
const SESSION_DAYS = 30;
const KINDS = ['password', 'pass', 'document', 'transaction'];
const LIMITS = { items: 2000, itemBytes: 32_000, fileBytes: 4_000_000, storageBytes: 25_000_000, backups: 10, shares: 50 };

/* ── Validation ──────────────────────────────────────────────────────────── */
const isUuid = (v) => /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(v ?? '');
const uuid = (v) => (isUuid(v) ? v : fail(404, 'not_found', 'That item no longer exists.'));
const secret = (v, name) => (typeof v === 'string' && /^[\w-]{43}$/.test(v) ? v : fail(400, 'invalid', `${name} is missing or malformed.`));
const text = (v, name, max) => {
  const value = typeof v === 'string' ? v.trim() : '';
  if (!value || value.length > max) fail(400, 'invalid', `${name} must be between 1 and ${max} characters.`);
  return value;
};
const email = (v) => {
  const value = text(v, 'Email', 254).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) fail(400, 'invalid', 'Enter a valid email address.');
  return value;
};
/** A sealed blob is { iv, ct } in base64url. Anything else is refused, so plain text can't be stored by mistake. */
const sealed = (v, name = 'Encrypted data', max = LIMITS.itemBytes) => {
  if (!v || typeof v !== 'object' || !/^[\w-]{16}$/.test(v.iv ?? '') || typeof v.ct !== 'string' || !/^[\w-]{22,}$/.test(v.ct))
    fail(400, 'invalid', `${name} is missing or malformed.`);
  if (v.ct.length > max) fail(413, 'too_large', `${name} is too large.`);
  return { iv: v.iv, ct: v.ct };
};
const integer = (v, name, min, max) => (Number.isInteger(v) && v >= min && v <= max ? v : fail(400, 'invalid', `${name} must be between ${min} and ${max}.`));
const kind = (v) => (KINDS.includes(v) ? v : fail(400, 'invalid', 'Unknown item type.'));
const body = async (c) => {
  const value = await c.req.json().catch(() => null);
  return value && typeof value === 'object' && !Array.isArray(value) ? value : fail(400, 'invalid', 'Send a JSON object.');
};

/* ── Sessions ────────────────────────────────────────────────────────────── */
// Vercel sets the first header itself, so visitors to the website can't fake it.
const clientIp = (c) => (c.req.header('x-vercel-forwarded-for') ?? c.req.header('x-forwarded-for') ?? 'local').split(',')[0].trim();
const device = (c) => deviceName(c.req.header('user-agent'));
const cookieOptions = (c) => ({
  httpOnly: true, sameSite: 'Strict', path: '/', maxAge: SESSION_DAYS * 86400,
  secure: !/^(localhost|127\.0\.0\.1)(:|$)/.test(c.req.header('host') ?? ''),
});
const logEvent = (userId, type, detail, deviceLabel, run = query) =>
  run('insert into events(user_id, type, detail, device) values ($1,$2,$3,$4)', [userId, type, detail ?? null, deviceLabel ?? null]);

async function startSession(c, userId, run = query) {
  const token = newToken();
  await run(`insert into sessions(user_id, token_hash, device, expires_at) values ($1,$2,$3, now() + make_interval(days => $4))`,
    [userId, sha256(token), device(c), SESSION_DAYS]);
  setCookie(c, COOKIE, token, cookieOptions(c));
}

/** Runs at sign-in. History is kept for a year, everything else until it is of no use. */
async function cleanUp() {
  await query('delete from sessions where expires_at < now()');
  await query(`delete from shares where expires_at < now() - interval '30 days'`);
  await query(`delete from rate_limits where resets_at < now() - interval '1 day'`);
  await query(`delete from events where created_at < now() - interval '1 year'`);
}

async function requireUser(c, next) {
  const token = getCookie(c, COOKIE);
  const row = token && await one(
    `select s.id as session_id, s.last_seen_at, u.* from sessions s join users u on u.id = s.user_id
     where s.token_hash = $1 and s.expires_at > now()`, [sha256(token)]);
  if (!row) fail(401, 'signed_out', 'Sign in to continue.');
  c.set('user', row);
  if (Date.now() - row.last_seen_at > 5 * 60_000) await query('update sessions set last_seen_at = now() where id = $1', [row.session_id]);
  await next();
}

async function confirmPassword(user, authHash) {
  await rateLimit(`confirm:${user.id}`, 10, 15);
  if (!await verifySecret(secret(authHash, 'Master password'), user.auth_hash)) fail(403, 'wrong_password', 'That master password is not right.');
}

/* ── App ─────────────────────────────────────────────────────────────────── */
export const app = new Hono().basePath('/api');

app.use(async (c, next) => {
  await next();
  c.header('Cache-Control', 'no-store');
  c.header('X-Content-Type-Options', 'nosniff');
});
app.use(bodyLimit({ maxSize: 4_300_000, onError: (c) => c.json({ error: 'too_large', message: 'That is too large to upload.' }, 413) }));
// Other sites cannot add this header without a CORS preflight, which is never allowed here.
app.use(async (c, next) => {
  if (c.req.method !== 'GET' && c.req.header('x-passvault') !== '1') fail(403, 'bad_origin', 'Request refused.');
  await next();
});
app.onError((error, c) => {
  if (error instanceof HTTPException) return error.getResponse();
  // The reference ties what a person sees to one line in the logs. No request bodies are logged.
  const reference = randomUUID().slice(0, 8);
  console.error(JSON.stringify({ reference, method: c.req.method, path: c.req.path, code: error.code, message: error.message, stack: error.stack }));
  return c.json({ error: 'server_error', message: `Something went wrong on our side. Try again in a moment. (Reference ${reference})` }, 500);
});
app.notFound((c) => c.json({ error: 'not_found', message: 'No such endpoint.' }, 404));

app.get('/health', async (c) => { await query('select 1'); return c.json({ ok: true }); });

/* ── Account ─────────────────────────────────────────────────────────────── */
app.post('/auth/signup', async (c) => {
  await rateLimit(`signup:${clientIp(c)}`, 10, 60);
  const b = await body(c);
  const values = [email(b.email), await hashSecret(secret(b.authHash, 'Master password')), sealed(b.wrappedKey, 'Vault key', 200),
    await hashSecret(secret(b.recoveryHash, 'Recovery code')), sealed(b.recoveryWrappedKey, 'Recovery key', 200), sealed(b.prefs, 'Profile')];
  await transaction(async (run) => {
    const [user] = await run(
      `insert into users(email, auth_hash, wrapped_key, recovery_hash, recovery_wrapped_key, prefs_blob)
       values ($1,$2,$3,$4,$5,$6) on conflict (email) do nothing returning id`, values);
    if (!user) fail(409, 'email_taken', 'An account with this email already exists. Sign in instead.');
    await startSession(c, user.id, run);
    await logEvent(user.id, 'account.created', null, device(c), run);
  });
  return c.json({ ok: true }, 201);
});

app.post('/auth/signin', async (c) => {
  const b = await body(c);
  const address = email(b.email);
  await rateLimit(`signin-ip:${clientIp(c)}`, 50, 15);
  await rateLimit(`signin:${address}`, 10, 15);
  const user = await one('select * from users where email = $1', [address]);
  if (!await verifySecret(secret(b.authHash, 'Master password'), user?.auth_hash)) {
    if (user) await logEvent(user.id, 'signin.failed', null, device(c));
    fail(401, 'wrong_credentials', 'That email and master password do not match.');
  }
  if (user.totp_secret) {
    if (!b.code) fail(401, 'totp_required', 'Enter the 6-digit code from your authenticator app.');
    const step = /^\d{6}$/.test(b.code) && checkTotp(user.totp_secret, b.code, user.totp_last_step);
    // The where clause makes one code usable once, even in two requests at the same moment.
    const used = step && await one('update users set totp_last_step = $2 where id = $1 and totp_last_step < $2 returning id', [user.id, step]);
    if (!used) fail(401, 'totp_wrong', 'That code did not work. Wait for the next one and try again.');
  }
  await startSession(c, user.id);
  await logEvent(user.id, 'signin', null, device(c));
  await query('delete from rate_limits where key = $1', [sha256(`signin:${address}`)]);
  await cleanUp().catch((error) => console.error('Clean-up skipped:', error.message));
  return c.json({ ok: true });
});

app.post('/auth/signout', async (c) => {
  const token = getCookie(c, COOKIE);
  if (token) await query('delete from sessions where token_hash = $1', [sha256(token)]);
  deleteCookie(c, COOKIE, { path: '/' });
  return c.json({ ok: true });
});

/** Recovery, step 1: trade the recovery code for the vault key it can unwrap. */
async function checkRecovery(c, b) {
  const address = email(b.email);
  await rateLimit(`recover-ip:${clientIp(c)}`, 20, 60);
  await rateLimit(`recover:${address}`, 10, 60);
  const user = await one('select * from users where email = $1', [address]);
  if (!await verifySecret(secret(b.recoveryHash, 'Recovery code'), user?.recovery_hash)) fail(401, 'wrong_recovery', 'That email and recovery code do not match.');
  return user;
}
app.post('/auth/recover/start', async (c) => c.json({ recoveryWrappedKey: (await checkRecovery(c, await body(c))).recovery_wrapped_key }));
app.post('/auth/recover/finish', async (c) => {
  const b = await body(c);
  const user = await checkRecovery(c, b);
  const authHash = await hashSecret(secret(b.authHash, 'New master password'));
  const wrapped = sealed(b.wrappedKey, 'Vault key', 200);
  await transaction(async (run) => {
    await run('update users set auth_hash = $2, wrapped_key = $3, totp_secret = null, totp_pending = null where id = $1', [user.id, authHash, wrapped]);
    await run('delete from sessions where user_id = $1', [user.id]);
    await startSession(c, user.id, run);
    await logEvent(user.id, 'account.recovered', null, device(c), run);
  });
  return c.json({ ok: true });
});

app.use('/account/*', requireUser);
app.get('/account/me', (c) => {
  const u = c.get('user');
  return c.json({ id: u.id, email: u.email, wrappedKey: u.wrapped_key, prefs: u.prefs_blob, twoStep: Boolean(u.totp_secret), createdAt: u.created_at });
});
app.put('/account/prefs', async (c) => {
  await query('update users set prefs_blob = $2 where id = $1', [c.get('user').id, sealed((await body(c)).prefs, 'Profile', 100_000)]);
  return c.json({ ok: true });
});
app.post('/account/password', async (c) => {
  const user = c.get('user'), b = await body(c);
  await confirmPassword(user, b.currentHash);
  const authHash = await hashSecret(secret(b.authHash, 'New master password'));
  const wrapped = sealed(b.wrappedKey, 'Vault key', 200);
  await transaction(async (run) => {
    await run('update users set auth_hash = $2, wrapped_key = $3 where id = $1', [user.id, authHash, wrapped]);
    await run('delete from sessions where user_id = $1 and id <> $2', [user.id, user.session_id]);
    await logEvent(user.id, 'password.changed', null, device(c), run);
  });
  return c.json({ ok: true });
});
app.post('/account/recovery-code', async (c) => {
  const user = c.get('user'), b = await body(c);
  await confirmPassword(user, b.currentHash);
  await query('update users set recovery_hash = $2, recovery_wrapped_key = $3 where id = $1',
    [user.id, await hashSecret(secret(b.recoveryHash, 'Recovery code')), sealed(b.recoveryWrappedKey, 'Recovery key', 200)]);
  await logEvent(user.id, 'recovery.renewed', null, device(c));
  return c.json({ ok: true });
});
app.post('/account/two-step/start', async (c) => {
  const user = c.get('user');
  await confirmPassword(user, (await body(c)).currentHash);
  if (user.totp_secret) fail(409, 'already_on', 'Two-step sign-in is already on.');
  const totp = newTotpSecret();
  await query('update users set totp_pending = $2 where id = $1', [user.id, totp]);
  return c.json({ secret: totp });
});
app.post('/account/two-step/enable', async (c) => {
  const user = c.get('user'), { code } = await body(c);
  await rateLimit(`totp:${user.id}`, 10, 15);
  const step = user.totp_pending && /^\d{6}$/.test(code ?? '') && checkTotp(user.totp_pending, code);
  if (!step) fail(400, 'totp_wrong', 'That code did not work. Check the time on your phone and try the next code.');
  await query('update users set totp_secret = totp_pending, totp_pending = null, totp_last_step = $2 where id = $1', [user.id, step]);
  await logEvent(user.id, 'twostep.on', null, device(c));
  return c.json({ ok: true });
});
app.post('/account/two-step/disable', async (c) => {
  const user = c.get('user');
  await confirmPassword(user, (await body(c)).currentHash);
  await query('update users set totp_secret = null, totp_pending = null where id = $1', [user.id]);
  await logEvent(user.id, 'twostep.off', null, device(c));
  return c.json({ ok: true });
});
app.post('/account/delete', async (c) => {
  const user = c.get('user');
  await confirmPassword(user, (await body(c)).currentHash);
  await query('delete from users where id = $1', [user.id]);
  deleteCookie(c, COOKIE, { path: '/' });
  return c.json({ ok: true });
});

app.get('/account/devices', async (c) => {
  const user = c.get('user');
  const rows = await query('select id, device, created_at, last_seen_at from sessions where user_id = $1 and expires_at > now() order by last_seen_at desc', [user.id]);
  return c.json({ devices: rows.map((r) => ({ id: r.id, name: r.device, signedInAt: r.created_at, lastSeenAt: r.last_seen_at, current: r.id === user.session_id })) });
});
app.delete('/account/devices/:id', async (c) => {
  const user = c.get('user'), id = c.req.param('id');
  const rows = id === 'others'
    ? await query('delete from sessions where user_id = $1 and id <> $2 returning device', [user.id, user.session_id])
    : await query('delete from sessions where user_id = $1 and id = $2 returning device', [user.id, uuid(id)]);
  for (const row of rows) await logEvent(user.id, 'device.removed', row.device, device(c));
  return c.json({ removed: rows.length });
});
app.get('/account/history', async (c) => {
  const before = Number(c.req.query('before')) || Number.MAX_SAFE_INTEGER;
  const rows = await query('select id::int, type, detail, device, created_at as "at" from events where user_id = $1 and id < $2 order by id desc limit 100', [c.get('user').id, before]);
  return c.json({ events: rows });
});

/* ── Vault ───────────────────────────────────────────────────────────────── */
const ITEM = `i.id, i.kind, i.data_blob as data, i.rev, i.created_at as "createdAt", i.updated_at as "updatedAt",
  (select size from files f where f.item_id = i.id) as "fileSize"`;

app.use('/vault/*', requireUser);
app.get('/vault/items', async (c) => c.json({ items: await query(`select ${ITEM} from items i where i.user_id = $1 order by i.created_at desc`, [c.get('user').id]) }));
app.post('/vault/items', async (c) => {
  const user = c.get('user'), b = await body(c);
  if (!Array.isArray(b.items) || !b.items.length || b.items.length > 500) fail(400, 'invalid', 'Send between 1 and 500 items.');
  // The app picks each id, so a retry after a lost reply returns the saved items and adds nothing twice.
  const rows = b.items.map((item) => ({ id: item?.id === undefined ? randomUUID() : isUuid(item.id) ? item.id : fail(400, 'invalid', 'Malformed item id.'), kind: kind(item?.kind), data: sealed(item.data) }));
  const items = await transaction(async (run) => {
    await run('select id from users where id = $1 for update', [user.id]);
    const [{ n }] = await run('select count(*)::int as n from items where user_id = $1', [user.id]);
    if (n + rows.length > LIMITS.items && !(await run('select 1 from items where user_id = $1 and id = $2', [user.id, rows[0].id])).length) fail(409, 'vault_full', `A vault holds up to ${LIMITS.items} items.`);
    const added = await run(
      `insert into items (id, user_id, kind, data_blob) select r.id, $1, r.kind, r.data from jsonb_to_recordset($2::jsonb) as r(id uuid, kind text, data jsonb) on conflict (id) do nothing returning id`,
      [user.id, JSON.stringify(rows)]);
    const saved = await run(`select ${ITEM} from unnest($2::uuid[]) with ordinality as t(id, n) join items i on i.id = t.id where i.user_id = $1 order by t.n`, [user.id, rows.map((r) => r.id)]);
    if (saved.length !== rows.length) fail(409, 'id_taken', 'These items could not be saved. Try again.');
    if (added.length) await logEvent(user.id, added.length > 1 ? 'items.imported' : 'item.added', added.length > 1 ? `${added.length} items` : rows[0].kind, device(c), run);
    return saved;
  });
  return c.json({ items }, 201);
});
app.put('/vault/items/:id', async (c) => {
  const user = c.get('user'), b = await body(c), id = uuid(c.req.param('id'));
  const item = await one(`update items i set data_blob = $3, rev = rev + 1, updated_at = now() where i.id = $1 and i.user_id = $2 and i.rev = $4 returning ${ITEM}`,
    [id, user.id, sealed(b.data), integer(b.rev, 'Version', 1, 2 ** 31 - 1)]);
  if (!item) {
    const exists = await one('select 1 from items where id = $1 and user_id = $2', [id, user.id]);
    if (exists) fail(409, 'changed_elsewhere', 'This item was changed on another device. We loaded the latest version, so check it and save again.');
    fail(404, 'not_found', 'That item no longer exists.');
  }
  if (!b.quiet) await logEvent(user.id, 'item.changed', item.kind, device(c));
  return c.json({ item });
});
app.delete('/vault/items/:id', async (c) => {
  const user = c.get('user');
  const row = await one('delete from items where id = $1 and user_id = $2 returning kind', [uuid(c.req.param('id')), user.id]);
  if (!row) fail(404, 'not_found', 'That item no longer exists.');
  await logEvent(user.id, 'item.deleted', row.kind, device(c));
  return c.json({ ok: true });
});
app.put('/vault/items/:id/file', async (c) => {
  const user = c.get('user'), id = uuid(c.req.param('id'));
  const file = sealed((await body(c)).file, 'File', LIMITS.fileBytes);
  await transaction(async (run) => {
    await run('select id from users where id = $1 for update', [user.id]);
    const [item] = await run('select id from items where id = $1 and user_id = $2', [id, user.id]);
    if (!item) fail(404, 'not_found', 'That item no longer exists.');
    const [{ used }] = await run('select coalesce(sum(size),0)::int as used from files where user_id = $1 and item_id <> $2', [user.id, id]);
    if (used + file.ct.length > LIMITS.storageBytes) fail(409, 'storage_full', 'Your document storage is full. Delete a document to make room.');
    await run(`insert into files(item_id, user_id, data_blob, size) values ($1,$2,$3,$4)
      on conflict (item_id) do update set data_blob = excluded.data_blob, size = excluded.size`, [id, user.id, file, file.ct.length]);
  });
  return c.json({ size: file.ct.length });
});
app.get('/vault/items/:id/file', async (c) => {
  const row = await one('select data_blob from files where item_id = $1 and user_id = $2', [uuid(c.req.param('id')), c.get('user').id]);
  return c.json({ file: row?.data_blob ?? fail(404, 'not_found', 'This document has no file.') });
});

/* ── Backups: copies of the encrypted entries. Document files stay where they are. ── */
async function saveBackup(userId, reason, run) {
  const [row] = await run(
    `insert into backups(user_id, reason, snapshot, item_count)
     select $1, $2, coalesce(jsonb_agg(jsonb_build_object('kind', kind, 'data', data_blob, 'createdAt', created_at)), '[]'), count(*)
     from items where user_id = $1 and kind <> 'document' returning id`, [userId, reason]);
  await run(`delete from backups where user_id = $1 and id not in (select id from backups where user_id = $1 order by created_at desc limit $2)`, [userId, LIMITS.backups]);
  return row.id;
}
app.get('/vault/backups', async (c) => c.json({
  backups: await query(`select id, reason, item_count as "itemCount", created_at as "createdAt", pg_column_size(snapshot) as size from backups where user_id = $1 order by created_at desc`, [c.get('user').id]),
}));
app.post('/vault/backups', async (c) => {
  const user = c.get('user'), { scheduled } = await body(c);
  const id = await transaction((run) => saveBackup(user.id, scheduled ? 'scheduled' : 'manual', run));
  await logEvent(user.id, 'backup.created', scheduled ? 'Scheduled' : null, device(c));
  return c.json({ id }, 201);
});
app.post('/vault/backups/:id/restore', async (c) => {
  const user = c.get('user'), id = uuid(c.req.param('id'));
  const count = await transaction(async (run) => {
    const [backup] = await run('select snapshot from backups where id = $1 and user_id = $2', [id, user.id]);
    if (!backup) fail(404, 'not_found', 'That backup no longer exists.');
    await saveBackup(user.id, 'before_restore', run);
    await run(`delete from items where user_id = $1 and kind <> 'document'`, [user.id]);
    const rows = await run(`insert into items(user_id, kind, data_blob, created_at)
      select $1, r.kind, r.data, r."createdAt" from jsonb_to_recordset($2::jsonb) as r(kind text, data jsonb, "createdAt" timestamptz) returning id`, [user.id, JSON.stringify(backup.snapshot)]);
    await logEvent(user.id, 'backup.restored', `${rows.length} items`, device(c), run);
    return rows.length;
  });
  return c.json({ restored: count });
});
app.delete('/vault/backups/:id', async (c) => {
  const row = await one('delete from backups where id = $1 and user_id = $2 returning id', [uuid(c.req.param('id')), c.get('user').id]);
  if (!row) fail(404, 'not_found', 'That backup no longer exists.');
  return c.json({ ok: true });
});

/* ── Sharing: the key travels in the link after "#", which browsers never send. ── */
app.get('/vault/shares', async (c) => c.json({
  shares: await query(`select id, label_blob as label, views, max_views as "maxViews", expires_at as "expiresAt", created_at as "createdAt" from shares where user_id = $1 order by created_at desc`, [c.get('user').id]),
}));
app.post('/vault/shares', async (c) => {
  const user = c.get('user'), b = await body(c);
  const { n } = await one('select count(*)::int as n from shares where user_id = $1 and expires_at > now()', [user.id]);
  if (n >= LIMITS.shares) fail(409, 'too_many_shares', `You can have ${LIMITS.shares} links open at once. Remove one first.`);
  const row = await one(`insert into shares(user_id, label_blob, data_blob, max_views, expires_at) values ($1,$2,$3,$4, now() + make_interval(hours => $5)) returning id`,
    [user.id, sealed(b.label, 'Label'), sealed(b.data), integer(b.maxViews, 'Number of views', 1, 100), integer(b.hours, 'Hours', 1, 720)]);
  await logEvent(user.id, 'share.created', null, device(c));
  return c.json({ id: row.id }, 201);
});
app.delete('/vault/shares/:id', async (c) => {
  const user = c.get('user');
  const row = await one('delete from shares where id = $1 and user_id = $2 returning id', [uuid(c.req.param('id')), user.id]);
  if (!row) fail(404, 'not_found', 'That link no longer exists.');
  await logEvent(user.id, 'share.removed', null, device(c));
  return c.json({ ok: true });
});
app.post('/public/shares/:id/open', async (c) => {
  await rateLimit(`share:${clientIp(c)}`, 60, 15);
  const id = c.req.param('id');
  const row = isUuid(id) && await one(
    `update shares set views = views + 1 where id = $1 and views < max_views and expires_at > now() returning user_id, data_blob, max_views - views as left, expires_at`, [id]);
  if (!row) fail(404, 'share_closed', 'This link has expired, was removed, or has been opened the maximum number of times.');
  await logEvent(row.user_id, 'share.opened', null, device(c));
  return c.json({ data: row.data_blob, viewsLeft: row.left, expiresAt: row.expires_at });
});

app.post('/public/contact', async (c) => {
  await rateLimit(`contact:${clientIp(c)}`, 5, 60);
  const b = await body(c);
  await query('insert into contact_messages(name, email, topic, message) values ($1,$2,$3,$4)',
    [text(b.name, 'Name', 100), email(b.email), text(b.topic, 'Topic', 60), text(b.message, 'Message', 4000)]);
  return c.json({ ok: true }, 201);
});
