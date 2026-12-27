import webpush from 'web-push';
import { one, query } from './db.js';
import { newToken, sha256 } from './security.js';

/*
 * Alerts that reach a person when PassVault is closed. They say what happened and
 * never name an item, because the server can't read names.
 */
export const APP_URL = process.env.APP_URL ?? 'https://passvault-liard.vercel.app';
export const mailReady = () => Boolean(process.env.BREVO_API_KEY && process.env.MAIL_FROM);

/** The two ways out. Tests replace them. */
export const wires = {
  push: (subscription, payload, options) => webpush.sendNotification(subscription, payload, options),
  mail: async (message) => {
    const res = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST', signal: AbortSignal.timeout(8000), headers: { 'api-key': process.env.BREVO_API_KEY, 'content-type': 'application/json' },
      body: JSON.stringify({ sender: { name: 'PassVault', email: process.env.MAIL_FROM }, to: [{ email: message.to }], subject: message.subject, textContent: message.text }),
    });
    if (!res.ok) throw new Error(`Mail service answered ${res.status}`);
  },
};

/** The push key pair is made once and kept in the database, so there is nothing to configure. */
let keys;
export const pushKeys = () => (keys ??= (async () => {
  await query('insert into app_keys(name, value) select $1, $2 where not exists (select 1 from app_keys where name = $1) on conflict do nothing', ['push', webpush.generateVAPIDKeys()]);
  return (await one('select value from app_keys where name = $1', ['push'])).value;
})().catch((error) => { keys = undefined; throw error; }));

/* Only the browsers' own push services. Anything else could aim this server at a stranger. */
const PUSH_HOSTS = [/^fcm\.googleapis\.com$/, /^([\w-]+\.)*push\.services\.mozilla\.com$/, /^([\w-]+\.)*push\.apple\.com$/, /^([\w-]+\.)*notify\.windows\.com$/];
export function isPushEndpoint(value) {
  if (typeof value !== 'string' || value.length > 1000) return false;
  try { const url = new URL(value); return url.protocol === 'https:' && !url.port && !url.username && PUSH_HOSTS.some((h) => h.test(url.hostname)); } catch { return false; }
}

export const subscriptions = (userId) => query('select session_id, endpoint, p256dh, auth from push_subscriptions where user_id = $1', [userId]);

export async function pushTo(subs, message) {
  if (!subs.length) return 0;
  const { publicKey, privateKey } = await pushKeys();
  const results = await Promise.all(subs.map(async (s) => {
    try {
      await wires.push({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify(message),
        { vapidDetails: { subject: APP_URL, publicKey, privateKey }, TTL: 86_400, urgency: message.urgent ? 'high' : 'normal', timeout: 6000 });
      return true;
    } catch (error) {
      // The browser dropped this address for good, so stop using it.
      if (error.statusCode === 404 || error.statusCode === 410) await query('delete from push_subscriptions where endpoint = $1', [s.endpoint]);
      else console.error('Push not delivered:', error.statusCode ?? error.message);
      return false;
    }
  }));
  return results.filter(Boolean).length;
}

/** At most 20 alert emails a day for each person. */
const mailAllowed = async (userId) => (await one(
  `insert into rate_limits(key, count, resets_at) values ($1, 1, now() + interval '1 day')
   on conflict (key) do update set count = case when rate_limits.resets_at < now() then 1 else rate_limits.count + 1 end,
     resets_at = case when rate_limits.resets_at < now() then excluded.resets_at else rate_limits.resets_at end returning count`, [sha256(`mail:${userId}`)])).count <= 20;

export async function sendConfirmation(user) {
  const token = newToken();
  await query('update users set email_token = $2 where id = $1', [user.id, token]);
  await wires.mail({ to: user.email, subject: 'Turn on PassVault email alerts',
    text: `Open this link to get PassVault alerts at this address:\n\n${APP_URL}/email-alerts#confirm.${user.id}.${token}\n\nIf you didn't ask for this, ignore this email and nothing will change.` });
}

/**
 * message: { title, body, url, tag, urgent }. Never throws: an alert that can't be sent
 * must not break the action it is about.
 */
export async function notify(userId, message, { except, email = true, subs } = {}) {
  try {
    const targets = (subs ?? await subscriptions(userId)).filter((s) => s.session_id !== except);
    const user = email && mailReady() ? await one('select email, email_token from users where id = $1 and email_alerts', [userId]) : undefined;
    await Promise.all([
      pushTo(targets, message),
      user && mailAllowed(userId).then((ok) => ok && wires.mail({ to: user.email, subject: message.title,
        text: `${message.body}\n\n${APP_URL}${message.url}\n\nTo stop these emails, open ${APP_URL}/email-alerts#stop.${userId}.${user.email_token}` })),
    ]);
  } catch (error) { console.error('Alert not sent:', error.message); }
}

const KIND = { password: 'A password', pass: 'A pass', document: 'A document', transaction: 'An item' };
/** Sends what has fallen due. A row is removed as it is taken, so running twice can't send twice. */
export async function sendReminders() {
  const due = await query(`delete from reminders r using items i where i.id = r.item_id and r.send_at <= now() returning r.user_id, r.item_id, r.days_left, i.kind, r.send_at > now() - interval '36 hours' as fresh`);
  const people = Map.groupBy(due.filter((r) => r.fresh), (r) => r.user_id);
  for (const [userId, rows] of people) {
    rows.sort((a, b) => a.days_left - b.days_left);
    const [first] = rows, when = first.days_left === 0 ? 'today' : first.days_left === 1 ? 'tomorrow' : `in ${first.days_left} days`;
    const page = { password: 'passwords', pass: 'passes', document: 'documents', transaction: 'transactions' }[first.kind];
    await notify(userId, rows.length === 1
      ? { title: `${KIND[first.kind]} ${first.kind === 'password' ? 'is due for a change' : 'expires'} ${when}`, body: 'Open PassVault to see which one.', url: `/dashboard/${page}?open=${first.item_id}`, tag: `item:${first.item_id}`, urgent: first.days_left <= 1 }
      : { title: `${rows.length} things in your vault need a look`, body: `The first is due ${when}. Open PassVault to see them.`, url: '/dashboard/notifications', tag: 'expiry', urgent: first.days_left <= 1 });
  }
  return due.length;
}
