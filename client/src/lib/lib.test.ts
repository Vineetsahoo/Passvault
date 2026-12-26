import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as c from './crypto.ts';
import { parseCsv, toCsv } from './csv.ts';
import { generatePassword, strength } from './passwords.ts';
import { buildAlerts, passwordHealth } from './alerts.ts';
import { parseTotp, totpCode } from './totp.ts';
import { DEFAULT_PREFS, type Item } from './types.ts';

test('vault key survives wrap by password and by recovery code; wrong secrets fail', async () => {
  const raw = c.newVaultKey(), code = c.newRecoveryCode();
  const pw = await c.deriveFromPassword('correct horse', 'A@b.co '), again = await c.deriveFromPassword('correct horse', 'a@b.co');
  assert.equal(pw.authHash, again.authHash);
  assert.equal(pw.authHash.length, 43);
  assert.deepEqual(await c.unwrapVaultKey(await c.wrapVaultKey(raw, pw.wrappingKey), again.wrappingKey), raw);
  const rec = await c.deriveFromRecovery(code, 'a@b.co'), typed = await c.deriveFromRecovery(code.toLowerCase().replaceAll('-', ' '), 'a@b.co');
  assert.equal(rec.authHash, typed.authHash);
  await assert.rejects(async () => c.unwrapVaultKey(await c.wrapVaultKey(raw, pw.wrappingKey), rec.wrappingKey));
});
test('sealed data is bound to its context and to its content', async () => {
  const key = await c.useVaultKey(c.newVaultKey());
  const sealed = await c.seal(key, { title: 'Ünïcode ₹' }, 'item:pass');
  assert.deepEqual(await c.open(key, sealed, 'item:pass'), { title: 'Ünïcode ₹' });
  await assert.rejects(c.open(key, sealed, 'item:password'));
  await assert.rejects(c.open(key, { ...sealed, ct: `A${sealed.ct.slice(1) === '' ? '' : sealed.ct.slice(1).replace(/^./, (x) => (x === 'B' ? 'C' : 'B'))}` }, 'item:pass'));
});
test('generator honours its options', () => {
  for (let i = 0; i < 50; i++) {
    const p = generatePassword({ length: 16, upper: true, digits: true, symbols: false });
    assert.equal(p.length, 16); assert.match(p, /[A-Z]/); assert.match(p, /\d/); assert.doesNotMatch(p, /[^a-zA-Z0-9]/);
    assert.ok(strength(p) >= 3);
  }
});
test('strength spots predictable passwords', () => {
  for (const weak of ['password123', 'Qwerty@2024', 'aaaaaaaaaaaa', '123456789012']) assert.ok(strength(weak) <= 1, weak);
});
test('csv round trip with quotes, commas, newlines and formulas', () => {
  const rows = [{ name: 'a,"b"\nc', amount: '-5' }, { name: '=HYPERLINK("x")', amount: '3' }];
  assert.deepEqual(parseCsv(toCsv(rows, ['name', 'amount'])), [rows[0], { ...rows[1], name: `'${rows[1].name}` }]);
});
test('health and alerts', () => {
  const make = (id: string, data: object): Item => ({ id, kind: 'password', data: { title: id, ...data }, rev: 1, createdAt: new Date().toISOString(), updatedAt: '', fileSize: null });
  const items = [make('a', { password: 'abc' }), make('b', { password: 'v8#Kq2!mZp0rT6xW' }), make('c', { password: 'v8#Kq2!mZp0rT6xW', expiresOn: '2020-01-01' }), make('d', { password: 'L0ng&unique-Phrase!77' })];
  const health = passwordHealth(items);
  assert.deepEqual([health.weak.length, health.reused.length, health.score], [1, 2, 25]);
  assert.deepEqual(buildAlerts(items, [], DEFAULT_PREFS).map((a) => a.group), ['expiry', 'security', 'security']);
});
test('stored two-step codes match RFC 6238 and accept what sites print', async () => {
  const key = parseTotp('GEZD GNBV GY3T QOJQ GEZD GNBV GY3T QOJQ')!;
  assert.equal(await totpCode(key, 59_000), '287082');
  const full = parseTotp('otpauth://totp/Site:me?secret=GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ&digits=8&period=30')!;
  assert.equal(await totpCode(full, 1111111109_000), '07081804');
  for (const bad of ['', 'hello', 'otpauth://totp/x', '0189!!']) assert.equal(parseTotp(bad), null, bad);
});
