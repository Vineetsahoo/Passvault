// Runs against a real, empty Postgres named in DATABASE_URL (schema.sql applied).
import assert from 'node:assert/strict';
import { randomBytes, randomUUID } from 'node:crypto';
import { after, test } from 'node:test';
import { app } from '../src/app.js';
import { close, query } from '../src/db.js';
import { totpAt } from '../src/security.js';

after(close);
const secret = () => randomBytes(32).toString('base64url');
const blob = (n = 40) => ({ iv: randomBytes(12).toString('base64url'), ct: randomBytes(n).toString('base64url') });
let ip = 0;
function client() {
  const address = `10.0.0.${++ip}`;
  const self = { cookie: '', async call(method, path, body, headers = { 'x-passvault': '1' }) {
    const res = await app.request(`http://localhost/api${path}`, { method, body: body && JSON.stringify(body),
      headers: { 'content-type': 'application/json', cookie: self.cookie, 'x-forwarded-for': address, ...headers } });
    const set = res.headers.get('set-cookie');
    if (set) self.cookie = set.split(';')[0];
    return { status: res.status, set, ...(await res.json()) };
  } };
  return self;
}
async function signUp() {
  const c = client();
  c.email = `u${randomBytes(6).toString('hex')}@example.com`; c.auth = secret(); c.recovery = secret();
  const res = await c.call('POST', '/auth/signup', { email: c.email, authHash: c.auth, wrappedKey: blob(48), recoveryHash: c.recovery, recoveryWrappedKey: blob(48), prefs: blob() });
  assert.equal(res.status, 201, JSON.stringify(res));
  assert.match(res.set, /HttpOnly/); assert.match(res.set, /SameSite=Strict/);
  return c;
}
const add = async (c, kind = 'password') => (await c.call('POST', '/vault/items', { items: [{ kind, data: blob() }] })).items[0];

test('sign up, sign out, sign in', async () => {
  const c = await signUp();
  assert.equal((await c.call('GET', '/account/me')).email, c.email);
  const old = c.cookie;
  await c.call('POST', '/auth/signout', {});
  c.cookie = old;
  assert.equal((await c.call('GET', '/account/me')).status, 401);
  assert.equal((await c.call('POST', '/auth/signin', { email: c.email, authHash: secret() })).error, 'wrong_credentials');
  assert.equal((await c.call('POST', '/auth/signin', { email: 'nobody@example.com', authHash: secret() })).error, 'wrong_credentials');
  assert.equal((await c.call('POST', '/auth/signin', { email: c.email.toUpperCase(), authHash: c.auth })).status, 200);
  assert.equal((await c.call('GET', '/account/me')).status, 200);
});
test('duplicate email is refused', async () => {
  const c = await signUp();
  const res = await client().call('POST', '/auth/signup', { email: c.email, authHash: secret(), wrappedKey: blob(48), recoveryHash: secret(), recoveryWrappedKey: blob(48), prefs: blob() });
  assert.equal(res.error, 'email_taken');
});
test('writes without the app header are refused', async () => {
  const c = await signUp();
  assert.equal((await c.call('POST', '/vault/backups', {}, {})).status, 403);
});
test('sign-in attempts are limited', async () => {
  const c = await signUp();
  let last;
  for (let i = 0; i < 11; i++) last = await c.call('POST', '/auth/signin', { email: c.email, authHash: secret() });
  assert.equal(last.status, 429);
});
test('plain text is never accepted as vault data', async () => {
  const c = await signUp();
  for (const data of ['hunter2', { password: 'hunter2' }, { iv: 'x', ct: 'hunter2' }, null])
    assert.equal((await c.call('POST', '/vault/items', { items: [{ kind: 'password', data }] })).status, 400);
});
test('items: create, edit with version check, delete', async () => {
  const c = await signUp();
  const item = await add(c);
  const edit = await c.call('PUT', `/vault/items/${item.id}`, { data: blob(), rev: 1 });
  assert.equal(edit.item.rev, 2);
  assert.equal((await c.call('PUT', `/vault/items/${item.id}`, { data: blob(), rev: 1 })).error, 'changed_elsewhere');
  assert.equal((await c.call('DELETE', `/vault/items/${item.id}`)).status, 200);
  assert.equal((await c.call('GET', '/vault/items')).items.length, 0);
});
test('one account cannot reach another account\'s data', async () => {
  const a = await signUp(), b = await signUp();
  const item = await add(a, 'document');
  await a.call('PUT', `/vault/items/${item.id}/file`, { file: blob(200) });
  await add(a);
  const backup = await a.call('POST', '/vault/backups', {});
  const share = await a.call('POST', '/vault/shares', { label: blob(), data: blob(), maxViews: 1, hours: 1 });
  const [device] = (await a.call('GET', '/account/devices')).devices;
  for (const [method, path, body] of [
    ['PUT', `/vault/items/${item.id}`, { data: blob(), rev: 1 }], ['DELETE', `/vault/items/${item.id}`],
    ['GET', `/vault/items/${item.id}/file`], ['PUT', `/vault/items/${item.id}/file`, { file: blob() }],
    ['POST', `/vault/backups/${backup.id}/restore`, {}], ['DELETE', `/vault/backups/${backup.id}`], ['DELETE', `/vault/shares/${share.id}`],
  ]) assert.equal((await b.call(method, path, body)).status, 404, `${method} ${path}`);
  assert.equal((await b.call('DELETE', `/account/devices/${device.id}`)).removed, 0);
  assert.equal((await b.call('GET', '/vault/items')).items.length, 0);
  assert.equal((await a.call('GET', `/vault/items/${item.id}/file`)).status, 200);
});
test('signed-out visitors get nothing', async () => {
  for (const path of ['/vault/items', '/vault/backups', '/vault/shares', '/account/me', '/account/devices', '/account/history'])
    assert.equal((await client().call('GET', path)).status, 401, path);
});
test('backup restores entries and leaves documents alone', async () => {
  const c = await signUp();
  const kept = await add(c), doc = await add(c, 'document');
  const { id } = await c.call('POST', '/vault/backups', {});
  await c.call('DELETE', `/vault/items/${kept.id}`);
  await add(c); await add(c, 'pass');
  assert.equal((await c.call('POST', `/vault/backups/${id}/restore`, {})).restored, 1);
  const { items } = await c.call('GET', '/vault/items');
  assert.equal(items.length, 2);
  assert.deepEqual(items.find((i) => i.kind === 'password').data, kept.data);
  assert.ok(items.some((i) => i.id === doc.id));
  assert.equal((await c.call('GET', '/vault/backups')).backups[0].reason, 'before_restore');
});
test('share links stop after their last view, even when opened at once', async () => {
  const c = await signUp();
  const { id } = await c.call('POST', '/vault/shares', { label: blob(), data: blob(), maxViews: 2, hours: 1 });
  const results = await Promise.all([1, 2, 3, 4, 5].map(() => client().call('POST', `/public/shares/${id}/open`, {})));
  assert.equal(results.filter((r) => r.status === 200).length, 2);
});
test('two-step sign-in, with no code reuse', async () => {
  const c = await signUp();
  assert.equal((await c.call('POST', '/account/two-step/start', { currentHash: secret() })).error, 'wrong_password');
  const { secret: totp } = await c.call('POST', '/account/two-step/start', { currentHash: c.auth });
  const step = Math.floor(Date.now() / 30000);
  assert.equal((await c.call('POST', '/account/two-step/enable', { code: totpAt(totp, step) })).status, 200);
  const fresh = client();
  assert.equal((await fresh.call('POST', '/auth/signin', { email: c.email, authHash: c.auth })).error, 'totp_required');
  assert.equal((await fresh.call('POST', '/auth/signin', { email: c.email, authHash: c.auth, code: totpAt(totp, step) })).error, 'totp_wrong');
  assert.equal((await fresh.call('POST', '/auth/signin', { email: c.email, authHash: c.auth, code: totpAt(totp, step + 1) })).status, 200);
});
test('TOTP matches the RFC 6238 test vector', () => {
  assert.equal(totpAt('GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ', 1), '287082');
});
test('changing the master password signs other devices out', async () => {
  const c = await signUp(), other = client(), next = secret();
  await other.call('POST', '/auth/signin', { email: c.email, authHash: c.auth });
  assert.equal((await c.call('POST', '/account/password', { currentHash: c.auth, authHash: next, wrappedKey: blob(48) })).status, 200);
  assert.equal((await other.call('GET', '/account/me')).status, 401);
  assert.equal((await c.call('GET', '/account/me')).status, 200);
  assert.equal((await other.call('POST', '/auth/signin', { email: c.email, authHash: c.auth })).status, 401);
  assert.equal((await other.call('POST', '/auth/signin', { email: c.email, authHash: next })).status, 200);
});
test('recovery code resets the master password', async () => {
  const c = await signUp(), fresh = client(), next = secret();
  assert.equal((await fresh.call('POST', '/auth/recover/start', { email: c.email, recoveryHash: secret() })).status, 401);
  assert.ok((await fresh.call('POST', '/auth/recover/start', { email: c.email, recoveryHash: c.recovery })).recoveryWrappedKey.ct);
  assert.equal((await fresh.call('POST', '/auth/recover/finish', { email: c.email, recoveryHash: c.recovery, authHash: next, wrappedKey: blob(48) })).status, 200);
  assert.equal((await fresh.call('GET', '/account/me')).status, 200);
  assert.equal((await c.call('GET', '/account/me')).status, 401);
});
test('deleting an account removes everything', async () => {
  const c = await signUp();
  await add(c); await c.call('POST', '/vault/backups', {});
  const { id } = await c.call('GET', '/account/me');
  assert.equal((await c.call('POST', '/account/delete', { currentHash: c.auth })).status, 200);
  for (const table of ['items', 'sessions', 'backups', 'events', 'shares', 'files'])
    assert.equal((await query(`select count(*)::int as n from ${table} where user_id = $1`, [id]))[0].n, 0, table);
});
test('contact form saves, and validates', async () => {
  assert.equal((await client().call('POST', '/public/contact', { name: 'A', email: 'nope', topic: 'Help', message: 'Hi' })).status, 400);
  assert.equal((await client().call('POST', '/public/contact', { name: 'A', email: 'a@b.co', topic: 'Help', message: 'Hi' })).status, 201);
});
test('adding the same item twice, as a retry would, saves it once', async () => {
  const c = await signUp(), other = await signUp(), item = { id: randomUUID(), kind: 'pass', data: blob() };
  const [a, b] = await Promise.all([c.call('POST', '/vault/items', { items: [item] }), c.call('POST', '/vault/items', { items: [item] })]);
  assert.deepEqual([a.status, b.status, a.items[0].id, b.items[0].id], [201, 201, item.id, item.id]);
  assert.equal((await c.call('GET', '/vault/items')).items.length, 1);
  assert.equal((await c.call('GET', '/account/history')).events.filter((e) => e.type === 'item.added').length, 1);
  assert.equal((await other.call('POST', '/vault/items', { items: [item] })).status, 409, 'another account cannot claim the id');
  assert.equal((await other.call('GET', '/vault/items')).items.length, 0);
});
test('several items come back in the order they were sent', async () => {
  const c = await signUp(), items = Array.from({ length: 5 }, () => ({ id: randomUUID(), kind: 'password', data: blob() }));
  assert.deepEqual((await c.call('POST', '/vault/items', { items })).items.map((i) => i.id), items.map((i) => i.id));
});
test('the API survives the database dropping every connection', async () => {
  const c = await signUp();
  await query('select pg_terminate_backend(pid) from pg_stat_activity where datname = current_database() and pid <> pg_backend_pid()').catch(() => {});
  await new Promise((resolve) => setTimeout(resolve, 200));
  const results = await Promise.all(Array.from({ length: 8 }, () => c.call('GET', '/account/me')));
  assert.ok(results.every((r) => r.status === 200), JSON.stringify(results.map((r) => r.status)));
});
