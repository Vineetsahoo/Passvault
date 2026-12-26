import { randomInt } from './crypto.ts';

const SETS = { lower: 'abcdefghijkmnopqrstuvwxyz', upper: 'ABCDEFGHJKLMNPQRSTUVWXYZ', digits: '23456789', symbols: '!@#$%^&*-_=+?' };
export type GeneratorOptions = { length: number; upper: boolean; digits: boolean; symbols: boolean };

export function generatePassword({ length, ...use }: GeneratorOptions) {
  const sets = [SETS.lower, use.upper && SETS.upper, use.digits && SETS.digits, use.symbols && SETS.symbols].filter(Boolean) as string[];
  const pick = (set: string) => set[randomInt(set.length)];
  const chars = [...sets.map(pick), ...Array.from({ length: length - sets.length }, () => pick(sets.join('')))];
  for (let i = chars.length - 1; i > 0; i--) { const j = randomInt(i + 1); [chars[i], chars[j]] = [chars[j], chars[i]]; }
  return chars.join('');
}

const COMMON = /pass(word)?|qwerty|asdf|admin|welcome|letmein|iloveyou|abc123|india|monkey|dragon|football|cricket/gi;
/** Rough guess-resistance: 0 very weak, 1 weak, 2 fair, 3 strong, 4 very strong. */
export function strength(password: string): 0 | 1 | 2 | 3 | 4 {
  // Predictable parts count as a single character each.
  const core = password.replace(COMMON, 'x').replace(/(.)\1{2,}/g, '$1').replace(/(?:0123|1234|2345|3456|4567|5678|6789)\d*/g, '1').replace(/(19|20)\d\d/g, '1');
  const pool = (/[a-z]/.test(core) ? 26 : 0) + (/[A-Z]/.test(core) ? 26 : 0) + (/\d/.test(core) ? 10 : 0) + (/[^a-zA-Z\d]/.test(core) ? 30 : 0);
  const bits = core.length * Math.log2(pool || 1);
  return bits < 28 ? 0 : bits < 45 ? 1 : bits < 60 ? 2 : bits < 80 ? 3 : 4;
}
export const STRENGTH = ['Very weak', 'Weak', 'Fair', 'Strong', 'Very strong'];

/** Have I Been Pwned range check: only the first 5 characters of the SHA-1 are sent. */
export async function timesLeaked(password: string): Promise<number> {
  const digest = await crypto.subtle.digest('SHA-1', new TextEncoder().encode(password));
  const hex = [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('').toUpperCase();
  const res = await fetch(`https://api.pwnedpasswords.com/range/${hex.slice(0, 5)}`, { headers: { 'Add-Padding': 'true' } });
  if (!res.ok) throw new Error('The leak check service did not answer. Try again later.');
  const line = (await res.text()).split('\n').find((l) => l.startsWith(hex.slice(5)));
  return line ? Number(line.split(':')[1]) : 0;
}
