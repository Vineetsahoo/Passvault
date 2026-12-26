/** Two-step codes for the accounts you store (RFC 6238). Worked out on the device. */
const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
export type TotpSetup = { secret: Uint8Array<ArrayBuffer>; digits: number; period: number; hash: 'SHA-1' | 'SHA-256' | 'SHA-512' };

/** Accepts a setup key as sites print it, or the otpauth:// text inside their QR code. */
export function parseTotp(input: string): TotpSetup | null {
  let key = input.trim(), digits = 6, period = 30, hash: TotpSetup['hash'] = 'SHA-1';
  if (/^otpauth:/i.test(key)) {
    try {
      const q = new URL(key).searchParams;
      key = q.get('secret') ?? ''; digits = Number(q.get('digits')) || 6; period = Number(q.get('period')) || 30;
      hash = ({ SHA256: 'SHA-256', SHA512: 'SHA-512' } as const)[(q.get('algorithm') ?? '').toUpperCase() as 'SHA256'] ?? 'SHA-1';
    } catch { return null; }
  }
  key = key.toUpperCase().replace(/[\s-]/g, '').replace(/=+$/, '');
  if (!/^[A-Z2-7]{8,}$/.test(key) || digits < 6 || digits > 8 || period < 10) return null;
  const out: number[] = []; let bits = 0, value = 0;
  for (const c of key) { value = ((value << 5) | ALPHABET.indexOf(c)) & 0xffff; bits += 5; if (bits >= 8) { bits -= 8; out.push((value >>> bits) & 255); } }
  return { secret: new Uint8Array(out), digits, period, hash };
}
export async function totpCode({ secret, digits, period, hash }: TotpSetup, now = Date.now()) {
  const counter = new DataView(new ArrayBuffer(8)); counter.setBigUint64(0, BigInt(Math.floor(now / 1000 / period)));
  const key = await crypto.subtle.importKey('raw', secret, { name: 'HMAC', hash }, false, ['sign']);
  const mac = new DataView(await crypto.subtle.sign('HMAC', key, counter.buffer)), at = mac.getUint8(mac.byteLength - 1) & 15;
  return String((mac.getUint32(at) & 0x7fffffff) % 10 ** digits).padStart(digits, '0');
}
