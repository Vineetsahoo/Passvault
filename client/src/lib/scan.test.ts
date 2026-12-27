import assert from 'node:assert/strict';
import { test } from 'node:test';
import { deriveFromLink, newShareKey, newVaultKey, unwrapVaultKey, wrapVaultKey } from './crypto.ts';
import { buildReminders, calendarFile } from './reminders.ts';
import { readScan, write } from './scan.ts';
import type { Item } from './types.ts';

const O = 'https://pv.test', NOW = new Date('2026-12-27T00:00:00Z');
const scan = (t: string, f?: string) => readScan(t, f, O, NOW);
const row = (s: ReturnType<typeof scan>, k: string) => s.rows.find(([n]) => n === k)?.[1];

test('Wi-Fi codes, with escaped characters', () => {
  const s = scan('WIFI:S:Cafe\\; Upstairs;T:WPA;P:pa\\:ss\\\\w\\;rd;H:true;;');
  assert.equal(s.title, 'Cafe; Upstairs'); assert.equal(row(s, 'Password'), 'pa:ss\\w;rd'); assert.equal(s.save?.data.password, 'pa:ss\\w;rd');
  assert.equal(scan('WIFI:T:nopass;S:Free;;').warnings.length, 1);
});
test('what we write, we read back', () => {
  const wifi = scan(write.wifi({ name: 'A;b,c:"d"', password: 'x\\y;z' })); assert.equal(wifi.title, 'A;b,c:"d"'); assert.equal(row(wifi, 'Password'), 'x\\y;z');
  const upi = scan(write.upi({ id: 'asha@okbank', name: 'Asha & Co', amount: '250.5', note: 'Tea' })); assert.equal(upi.title, 'Asha & Co'); assert.equal(row(upi, 'Amount'), '₹250.5'); assert.equal(row(upi, 'Pays to'), 'asha@okbank');
  const contact = scan(write.contact({ name: 'Asha, Rao', phone: '+91 98', email: 'a@b.co' })); assert.equal(contact.title, 'Asha, Rao'); assert.equal(row(contact, 'Email'), 'a@b.co');
  assert.equal(write.link({ url: 'example.com' }), 'https://example.com'); assert.equal(write.upi({ id: 'nope' }), '');
});
test('contacts from vCard and MECARD', () => {
  const v = scan('BEGIN:VCARD\r\nVERSION:3.0\r\nN:Rao;Asha;;;\r\nFN:Asha Rao\r\nORG:Iron Yard\\, Pune\r\nitem1.TEL;TYPE=CELL:+91 98765\r\n 43210\r\nEND:VCARD');
  assert.equal(v.title, 'Asha Rao'); assert.equal(row(v, 'Phone'), '+91 9876543210'); assert.equal(row(v, 'Company'), 'Iron Yard, Pune'); assert.equal(v.actions[1].href, 'tel:+919876543210');
  const m = scan('MECARD:N:Rao,Asha;TEL:98765;;'); assert.equal(m.title, 'Asha Rao'); assert.match(m.actions[0].file!.text, /BEGIN:VCARD/);
});
test('links are named by their real site, and tricks are pointed out', () => {
  assert.equal(scan('https://www.example.com/a').warnings.length, 0);
  const at = scan('https://bank.com@evil.test/login'); assert.equal(at.title, 'evil.test'); assert.match(at.warnings[0], /evil\.test/);
  for (const bad of ['http://a.test', 'https://bit.ly/x', 'https://10.0.0.1/x', 'https://xn--pple-43d.com', 'https://a.test/x.apk']) assert.equal(scan(bad).warnings.length, 1, bad);
});
test('nothing that could run code becomes a link', () => {
  for (const bad of ['javascript:alert(1)', 'data:text/html,<script>', 'intent://x#Intent;end', 'file:///etc/passwd', 'upi://pay?pa=<b>']) assert.ok(scan(bad).actions.every((a) => !a.href && !a.to), bad);
  assert.equal(scan('https://evil.test/link#x').type, 'Link'); assert.equal(scan(`${O}/link#abc`).actions[0].to, '/link#abc');
  assert.ok(scan('tel:*#06#').actions.every((a) => !a.href));
});
test('boarding pass', () => {
  const s = scan('M1RAO/ASHA            EABC123 DELGOI6E 0221 032Y014C0032 100', 'Aztec');
  assert.equal(s.type, 'Boarding pass'); assert.equal(s.title, 'DEL to GOI'); assert.equal(row(s, 'Flight'), '6E 221'); assert.equal(row(s, 'Seat'), '14C'); assert.equal(row(s, 'Booking'), 'ABC123');
  assert.equal(s.save?.data.expiresOn, '2027-02-01'); assert.equal(s.save?.data.format, 'Aztec'); assert.equal(s.save?.data.holder, 'ASHA RAO');
});
test('events, products, two-step setup, shop codes, places, messages', () => {
  const e = scan('BEGIN:VEVENT\nSUMMARY:Night Cinema\nDTSTART:20270103T183000\nEND:VEVENT'); assert.equal(e.title, 'Night Cinema'); assert.match(e.actions[0].file!.text, /^BEGIN:VCALENDAR[\s\S]*UID:/); assert.equal(e.save?.data.expiresOn, '2027-01-03');
  assert.equal(scan('8901030865278', 'EAN13').type, 'Product'); assert.equal(scan('9780140449136', 'EAN13').type, 'Book');
  const o = scan('otpauth://totp/Shop:asha%40b.co?secret=JBSWY3DPEHPK3PXP&issuer=Shop'); assert.equal(o.title, 'Shop'); assert.equal(o.save?.data.username, 'asha@b.co');
  assert.equal(scan('00020101021126360014A0000005240114011400000000000000520454115303356540510.005802IN5910Corner Tea6004Pune6304ABCD').title, 'Corner Tea');
  assert.equal(scan('geo:15.49,73.82').type, 'Place'); assert.equal(scan('SMSTO:12345:JOIN').rows[0][1], 'JOIN'); assert.equal(scan('mailto:a@b.co?subject=Hi%20there').rows[0][1], 'Hi there');
  assert.equal(scan('LIB-20481', 'Code128').save?.data.format, 'Code128'); assert.equal(scan('https://%').type, 'Text');
});
test('a link code opens the vault key it locked, and no other', async () => {
  const raw = newVaultKey(), secret = newShareKey(), a = await deriveFromLink(secret), b = await deriveFromLink(secret);
  assert.equal(a.authHash, b.authHash); assert.notEqual(a.authHash, secret);
  assert.deepEqual(await unwrapVaultKey(await wrapVaultKey(raw, a.wrappingKey), b.wrappingKey), raw);
  await assert.rejects(async () => unwrapVaultKey(await wrapVaultKey(raw, a.wrappingKey), (await deriveFromLink(newShareKey())).wrappingKey));
});
test('reminders are planned at 9 in the morning, never in the past, with no names', () => {
  const item = { id: 'x', kind: 'pass', data: { title: 'Secret gym', expiresOn: '2027-01-10' } } as unknown as Item;
  const list = buildReminders([item, { ...item, id: 'y', data: { title: 'No date' } }], { remindDays: 30 }, +new Date(2026, 11, 27));
  assert.deepEqual(list.map((r) => r.daysLeft), [7, 1, 0]); assert.equal(new Date(list[0].sendAt).getHours(), 9); assert.equal(new Date(list[0].sendAt).getDate(), 3);
  assert.ok(!JSON.stringify(list).includes('gym'));
  const ics = calendarFile('Gym, north', '2026-12-31', 30, 'x'); assert.match(ics, /DTEND;VALUE=DATE:20270101/); assert.match(ics, /SUMMARY:Gym\\, north expires/); assert.equal(ics.match(/VALARM/g)!.length, 4);
});
