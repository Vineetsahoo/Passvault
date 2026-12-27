/**
 * All encryption happens here, in the browser.
 *
 * master password --PBKDF2--> stretched key --HKDF--> authHash   (sent to the server to sign in)
 *                                          \-HKDF--> wrapping key (never leaves the device)
 * A random vault key encrypts every item. It is stored on the server only after being
 * wrapped, once by the master password and once by the recovery code.
 */
export type Sealed = { iv: string; ct: string };
const ITERATIONS = 600_000;
const encoder = new TextEncoder();
type Bytes = Uint8Array<ArrayBuffer>;

export const toB64 = (bytes: ArrayBuffer | Bytes) => {
  const view = new Uint8Array(bytes);
  let binary = '';
  for (let i = 0; i < view.length; i += 0x8000) binary += String.fromCharCode(...view.subarray(i, i + 0x8000));
  return btoa(binary).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
};
export const fromB64 = (text: string): Bytes => Uint8Array.from(atob(text.replaceAll('-', '+').replaceAll('_', '/')), (c) => c.charCodeAt(0));
export const randomBytes = (length: number): Bytes => crypto.getRandomValues(new Uint8Array(length));

export async function sealBytes(key: CryptoKey, bytes: Bytes, context: string): Promise<Sealed> {
  const iv = randomBytes(12);
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: encoder.encode(context) }, key, bytes);
  return { iv: toB64(iv), ct: toB64(ct) };
}
export async function openBytes(key: CryptoKey, sealed: Sealed, context: string): Promise<Bytes> {
  return new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromB64(sealed.iv), additionalData: encoder.encode(context) }, key, fromB64(sealed.ct)));
}
export const seal = (key: CryptoKey, value: unknown, context: string) => sealBytes(key, encoder.encode(JSON.stringify(value)), context);
export const open = async <T>(key: CryptoKey, sealed: Sealed, context: string): Promise<T> => JSON.parse(new TextDecoder().decode(await openBytes(key, sealed, context)));

const importKey = (raw: Bytes) => crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt']);

export type Derived = { authHash: string; wrappingKey: CryptoKey };
async function derive(secret: string, email: string, purpose: 'password' | 'recovery'): Promise<Derived> {
  const salt = await crypto.subtle.digest('SHA-256', encoder.encode(`passvault:${purpose}:${email.trim().toLowerCase()}`));
  const base = await crypto.subtle.importKey('raw', encoder.encode(secret.normalize('NFKC')), 'PBKDF2', false, ['deriveBits']);
  const stretched = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: ITERATIONS }, base, 256);
  const hkdf = await crypto.subtle.importKey('raw', stretched, 'HKDF', false, ['deriveBits']);
  const expand = (info: string) => crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: new Uint8Array(), info: encoder.encode(info) }, hkdf, 256);
  return { authHash: toB64(await expand('sign-in')), wrappingKey: await importKey(new Uint8Array(await expand('wrap'))) };
}
export const deriveFromPassword = (password: string, email: string) => derive(password, email, 'password');
export const deriveFromRecovery = (code: string, email: string) => derive(code.toUpperCase().replace(/[^A-Z2-7]/g, ''), email, 'recovery');

/** 100 random bits as 5 groups of 4 letters and digits. */
export function newRecoveryCode() {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  return [...randomBytes(20)].map((b) => alphabet[b & 31]).join('').match(/.{4}/g)!.join('-');
}

const WRAP = 'vault-key';
export const newVaultKey = () => randomBytes(32);
export const wrapVaultKey = (raw: Bytes, by: CryptoKey) => sealBytes(by, raw, WRAP);
export const unwrapVaultKey = (sealed: Sealed, by: CryptoKey) => openBytes(by, sealed, WRAP);
export const useVaultKey = importKey;

/* ── Share links use their own one-off key. ── */
export const newShareKey = () => toB64(randomBytes(32));
export const importShareKey = (text: string) => importKey(fromB64(text));

/* ── A device link: the QR code carries a random secret, which splits the same way a password does. ── */
export async function deriveFromLink(secret: string): Promise<Derived> {
  const hkdf = await crypto.subtle.importKey('raw', fromB64(secret), 'HKDF', false, ['deriveBits']);
  const expand = (info: string) => crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: new Uint8Array(), info: encoder.encode(info) }, hkdf, 256);
  return { authHash: toB64(await expand('link-proof')), wrappingKey: await importKey(new Uint8Array(await expand('link-wrap'))) };
}

/** Unbiased random integer below max. */
export function randomInt(max: number) {
  const limit = Math.floor(0x100000000 / max) * max;
  for (;;) { const [n] = crypto.getRandomValues(new Uint32Array(1)); if (n < limit) return n % max; }
}
