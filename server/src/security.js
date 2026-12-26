import { createHash, createHmac, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { HTTPException } from 'hono/http-exception';
import { one } from './db.js';

const scryptAsync = promisify(scrypt);
export const sha256 = (value) => createHash('sha256').update(value).digest('hex');
export const newToken = () => randomBytes(32).toString('base64url');

export function fail(status, code, message) {
  throw new HTTPException(status, { res: Response.json({ error: code, message }, { status }) });
}

/** The browser already stretched the master password. This protects the result at rest. */
export async function hashSecret(secret) {
  const salt = randomBytes(16);
  const key = await scryptAsync(secret, salt, 32);
  return `${salt.toString('base64url')}.${key.toString('base64url')}`;
}

const DUMMY = `${'A'.repeat(22)}.${'A'.repeat(43)}`;
/** Pass undefined as stored for an unknown account: it costs the same time and returns false. */
export async function verifySecret(secret, stored) {
  const [salt, expected] = (stored ?? DUMMY).split('.').map((part) => Buffer.from(part, 'base64url'));
  const actual = await scryptAsync(secret, salt, 32);
  return timingSafeEqual(actual, expected) && Boolean(stored);
}

/** Counters live in Postgres because the function can run as many separate processes. */
export async function rateLimit(key, max, minutes) {
  const row = await one(
    `insert into rate_limits(key, count, resets_at) values ($1, 1, now() + make_interval(mins => $2))
     on conflict (key) do update set
       count = case when rate_limits.resets_at < now() then 1 else rate_limits.count + 1 end,
       resets_at = case when rate_limits.resets_at < now() then excluded.resets_at else rate_limits.resets_at end
     returning count`,
    [sha256(key), minutes],
  );
  if (row.count > max) fail(429, 'rate_limited', `Too many attempts. Wait ${minutes} minutes and try again.`);
}

/* ── Two-step codes (RFC 6238, SHA-1, 6 digits, 30 seconds) ─────────────── */
const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
export const newTotpSecret = () => [...randomBytes(32)].map((byte) => ALPHABET[byte & 31]).join('');

function base32Decode(text) {
  let bits = 0, value = 0;
  const out = [];
  for (const char of text) {
    value = (value << 5) | ALPHABET.indexOf(char);
    bits += 5;
    if (bits >= 8) { bits -= 8; out.push((value >>> bits) & 255); }
  }
  return Buffer.from(out);
}

export function totpAt(secret, step) {
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(step));
  const mac = createHmac('sha1', base32Decode(secret)).update(counter).digest();
  const offset = mac[19] & 15;
  return String((mac.readUInt32BE(offset) & 0x7fffffff) % 1e6).padStart(6, '0');
}

/** Returns the matched time step, or 0. A step at or before lastStep is a replay. */
export function checkTotp(secret, code, lastStep = 0) {
  const now = Math.floor(Date.now() / 30000);
  for (const step of [now, now - 1, now + 1]) {
    if (step > Number(lastStep) && timingSafeEqual(Buffer.from(totpAt(secret, step)), Buffer.from(code))) return step;
  }
  return 0;
}

export function deviceName(ua = '') {
  const browser = /Edg\//.test(ua) ? 'Edge' : /OPR\//.test(ua) ? 'Opera' : /SamsungBrowser/.test(ua) ? 'Samsung Internet'
    : /Firefox|FxiOS/.test(ua) ? 'Firefox' : /Chrome|CriOS/.test(ua) ? 'Chrome' : /Safari/.test(ua) ? 'Safari' : 'Browser';
  const os = /iPhone/.test(ua) ? 'iPhone' : /iPad/.test(ua) ? 'iPad' : /Android/.test(ua) ? 'Android' : /Windows/.test(ua) ? 'Windows'
    : /Mac OS/.test(ua) ? 'Mac' : /Linux/.test(ua) ? 'Linux' : 'unknown device';
  return `${browser} on ${os}`;
}
