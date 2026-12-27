import type { Data, Kind } from './types.ts';

/** What a code says, and what a person can do with it. Everything is worked out on the device. */
export type ScanAction = { label: string; href?: string; to?: string; copy?: string; file?: { name: string; text: string; mime: string } };
export type Scan = { type: string; title: string; rows: [string, string][]; warnings: string[]; notes: string[]; actions: ScanAction[]; save?: { kind: Kind; data: Data }; format: string; text: string };

/* ── Small readers ── */
const pick = (rows: [string, string | undefined | null | false][]) => rows.filter((r): r is [string, string] => Boolean(r[1]));
/** Splits "S:My\;Net;P:x;;" on separators that are not escaped. */
function fields(text: string) {
  const out: [string, string][] = [];
  for (const part of text.match(/(?:\\.|[^;\\])+/g) ?? []) {
    const at = part.indexOf(':');
    if (at > 0) out.push([part.slice(0, at).toUpperCase(), part.slice(at + 1).replace(/\\(.)/g, '$1')]);
  }
  return out;
}
const vText = (v: string) => v.replace(/\\n/gi, '\n').replace(/\\([,;\\])/g, '$1').trim();
/** Lines of a vCard or calendar event as [name, value]. Folded lines are joined first. */
const lines = (text: string) => text.replace(/\r?\n[ \t]/g, '').split(/\r?\n/).map((l): [string, string] => { const at = l.indexOf(':'); return [l.slice(0, at).split(';')[0].replace(/^item\d+\./i, '').toUpperCase(), l.slice(at + 1)]; });
const query = (text: string) => new URLSearchParams(text.slice(text.indexOf('?') + 1).replace(/\+/g, '%2B'));
const decode = (text: string) => { try { return decodeURIComponent(text); } catch { return text; } };
const esc = (v: string) => v.replace(/([\\;,":])/g, '\\$1');
const vEsc = (v: string) => v.replace(/([\\;,])/g, '\\$1').replace(/\r?\n/g, '\\n');

const SHORT = new Set(['bit.ly', 'tinyurl.com', 't.co', 'goo.gl', 'is.gd', 'ow.ly', 'cutt.ly', 'rb.gy', 'shorturl.at', 't.ly', 'rebrand.ly', 'tiny.cc', 'buff.ly', 'qr.link', 'qrco.de', 'l.ead.me', 'me-qr.com']);
/** Signs of a dressed-up address. None of these proves a site is bad, and their absence doesn't prove it is good. */
export function linkWarnings(url: URL): string[] {
  const out: string[] = [], host = url.hostname;
  if (url.username || url.password) out.push(`The real site is ${host}. The part before the @ is there to mislead.`);
  if (/^\d+\.\d+\.\d+\.\d+$/.test(host) || host.startsWith('[')) out.push('It points to a bare number, not a named site.');
  if (/(^|\.)xn--/.test(host)) out.push('The name uses look-alike letters from another alphabet.');
  if (SHORT.has(host.replace(/^www\./, ''))) out.push('This is a short link, so you can\'t see where it ends up.');
  if (url.protocol === 'http:') out.push('The connection is not encrypted. Don\'t type a password or card number there.');
  if (/\.(apk|exe|dmg|msi|scr|bat|zip|rar|mobileconfig)$/i.test(url.pathname)) out.push('It downloads a file. Only open it if you expected one.');
  return out;
}

/** Day of the year to a date, choosing the year that puts it closest to now. */
function flightDate(day: number, now: Date) {
  const options = [-1, 0, 1].map((n) => new Date(Date.UTC(now.getUTCFullYear() + n, 0, day)));
  return options.sort((a, b) => Math.abs(+a - +now) - Math.abs(+b - +now))[0].toISOString().slice(0, 10);
}
/** Bank merchant codes (EMV): two digits of name, two of length, then the value. */
function tlv(text: string) {
  const out = new Map<string, string>();
  for (let i = 0; i + 4 <= text.length;) { const n = Number(text.slice(i + 2, i + 4)); if (Number.isNaN(n)) break; out.set(text.slice(i, i + 2), text.slice(i + 4, i + 4 + n)); i += 4 + n; }
  return out;
}
const PRODUCT = new Set(['EAN13', 'EAN8', 'UPCA', 'UPCE', 'ISBN']);
const rupees = (n: string) => `₹${Number(n).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

export function readScan(raw: string, format = 'QRCode', origin = '', now = new Date()): Scan {
  const text = raw.trim(), upper = text.toUpperCase();
  const make = (s: Partial<Scan> & Pick<Scan, 'type' | 'title'>): Scan => ({ rows: [], warnings: [], notes: [], format, text: raw, ...s, actions: [...(s.actions ?? []), { label: s.actions?.some((a) => a.copy) ? 'Copy everything' : 'Copy', copy: text }] });
  const asPass = (title: string, data: Partial<Data> = {}): Scan['save'] => ({ kind: 'pass', data: { title, code: raw, format, ...data } as Data });

  /* PassVault's own codes */
  if (origin && text.startsWith(`${origin}/link#`)) return make({ type: 'PassVault device link', title: 'Open your vault here', notes: ['This code came from a device where your vault is open.'], actions: [{ label: 'Link this device', to: text.slice(origin.length) }] });
  if (origin && text.startsWith(`${origin}/s/`)) return make({ type: 'PassVault share', title: 'Something shared with you', actions: [{ label: 'Open it', to: text.slice(origin.length) }] });

  if (upper.startsWith('WIFI:')) {
    const f = Object.fromEntries(fields(text.slice(5))), name = f.S ?? 'Wi-Fi network', open = !f.P;
    return make({ type: 'Wi-Fi', title: name, rows: pick([['Password', f.P], ['Security', open ? 'None' : f.T === 'SAE' ? 'WPA3' : f.T || 'WPA'], ['Hidden network', f.H?.toLowerCase() === 'true' && 'Yes']]),
      notes: ['Websites aren\'t allowed to join a network for you. Copy the password, open Wi-Fi settings, choose this network and paste.'], warnings: open ? ['This network has no password, so others nearby can watch what isn\'t encrypted.'] : [],
      actions: f.P ? [{ label: 'Copy password', copy: f.P }] : [{ label: 'Copy name', copy: name }], save: f.P ? { kind: 'password', data: { title: name, username: name, password: f.P, category: 'Wi-Fi' } } : undefined });
  }
  if (upper.startsWith('BEGIN:VCARD') || upper.startsWith('MECARD:')) {
    const me = upper.startsWith('MECARD:'), all = me ? fields(text.slice(7)) : lines(text).map(([k, v]): [string, string] => [k, vText(v)]);
    const get = (k: string) => all.filter(([n]) => n === k).map(([, v]) => v).filter(Boolean);
    const plain = me ? get('N')[0]?.split(',').reverse().join(' ').trim() : get('FN')[0] ?? get('N')[0]?.split(';').slice(0, 2).reverse().join(' ').trim();
    const name = plain || get('ORG')[0] || 'Contact', tel = get('TEL').map((t) => t.replace(/^tel:/i, '')), email = get('EMAIL'), adr = get('ADR').map((a) => a.split(';').filter(Boolean).join(', '));
    const card = me ? ['BEGIN:VCARD', 'VERSION:3.0', `FN:${vEsc(name)}`, `N:${vEsc(name)};;;;`, ...tel.map((t) => `TEL:${t}`), ...email.map((e) => `EMAIL:${e}`), ...adr.map((a) => `ADR:;;${vEsc(a)};;;;`), 'END:VCARD'].join('\r\n') : text;
    return make({ type: 'Contact', title: name, rows: pick([['Phone', tel.join('\n')], ['Email', email.join('\n')], ['Company', get('ORG')[0]?.replace(/;+/g, ', ')], ['Job', get('TITLE')[0]], ['Address', adr[0]], ['Website', get('URL')[0]], ['Note', get('NOTE')[0]]]),
      actions: [{ label: 'Save contact', file: { name: `${name.replace(/[^\p{L}\p{N} ]/gu, '').trim() || 'contact'}.vcf`, text: card, mime: 'text/vcard' } }, ...(tel[0] ? [{ label: 'Call', href: `tel:${tel[0].replace(/[^\d+*#]/g, '')}` }] : [])] });
  }
  if (/^BEGIN:V(EVENT|CALENDAR)/.test(upper)) {
    const all = lines(text), get = (k: string) => { const v = all.find(([n]) => n === k)?.[1]; return v && vText(v); };
    const when = (v?: string) => { const m = v?.match(/^(\d{4})(\d\d)(\d\d)(?:T(\d\d)(\d\d)(\d\d)?(Z)?)?/); if (!m) return undefined; const d = new Date(`${m[1]}-${m[2]}-${m[3]}T${m[4] ?? '00'}:${m[5] ?? '00'}:00${m[7] ?? ''}`); return d.toLocaleString('en-IN', { dateStyle: 'medium', ...(m[4] && { timeStyle: 'short' }) }); };
    const start = get('DTSTART'), day = start?.match(/^(\d{4})(\d\d)(\d\d)/);
    const file = upper.startsWith('BEGIN:VCALENDAR') ? text : `BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//PassVault//Scan//EN\r\n${text.includes('UID:') ? text : text.replace(/BEGIN:VEVENT\r?\n/i, `BEGIN:VEVENT\r\nUID:${day?.[0] ?? '0'}-scan@passvault\r\nDTSTAMP:${now.toISOString().replace(/[-:]|\.\d+/g, '')}\r\n`)}\r\nEND:VCALENDAR`;
    return make({ type: 'Event', title: get('SUMMARY') ?? 'Event', rows: pick([['Starts', when(start)], ['Ends', when(get('DTEND'))], ['Where', get('LOCATION')], ['Details', get('DESCRIPTION')]]),
      actions: [{ label: 'Add to calendar', file: { name: 'event.ics', text: file, mime: 'text/calendar' } }], save: asPass(get('SUMMARY') ?? 'Event', { type: 'Ticket', ...(day && { expiresOn: `${day[1]}-${day[2]}-${day[3]}` }) }) });
  }
  if (upper.startsWith('UPI:')) {
    const q = query(text), to = q.get('pa') ?? '', name = q.get('pn') ?? '', amount = q.get('am');
    return make({ type: 'UPI payment', title: name || to || 'UPI payment', rows: pick([['Pays to', to], ['Amount', amount && Number(amount) > 0 ? rupees(amount) : 'You choose'], ['Note', q.get('tn')]]),
      warnings: ['Scanning a code only ever sends money. If someone says you need to scan or enter your PIN to receive it, it is a scam.'], notes: ['Your UPI app shows the name registered with the bank. Check it matches before you enter your PIN.'],
      actions: /^[\w.-]+@[\w.-]+$/.test(to) ? [{ label: 'Pay in a UPI app', href: text.replace(/^upi:/i, 'upi:') }, { label: 'Copy UPI ID', copy: to }] : [] });
  }
  if (/^0002(01|02)/.test(text) && text.length > 40) {
    const m = tlv(text), amount = m.get('54');
    if (m.get('59')) return make({ type: 'Shop payment code', title: m.get('59')!, rows: pick([['City', m.get('60')], ['Amount', amount && `${m.get('53') === '356' ? '₹' : ''}${amount}`], ['Country', m.get('58')]]), notes: ['Banks don\'t let websites open this kind. Scan it again from inside your payment app.'] });
  }
  if (upper.startsWith('OTPAUTH://')) {
    const label = decode(text.split('?')[0].split('/').slice(3).join('/')), q = query(text), name = q.get('issuer') || label.split(':')[0] || 'Account';
    return make({ type: 'Two-step setup', title: name, rows: pick([['Account', label.includes(':') ? label.split(':').slice(1).join(':').trim() : label]]), warnings: ['This code is a secret. Anyone who photographs it can make your sign-in codes.'],
      notes: ['Save it with a password and PassVault shows the six-digit code whenever you need it.'], save: { kind: 'password', data: { title: name, username: label.split(':').at(-1)!.trim(), totp: text, category: 'Account' } } });
  }
  if (/^(MAILTO:|MATMSG:)/.test(upper)) {
    const f = upper.startsWith('MATMSG:') ? Object.fromEntries(fields(text.slice(7))) : { TO: decode(text.slice(7).split('?')[0]), SUB: query(text.includes('?') ? text : '?').get('subject') ?? '', BODY: query(text.includes('?') ? text : '?').get('body') ?? '' };
    return make({ type: 'Email', title: f.TO, rows: pick([['Subject', f.SUB], ['Message', f.BODY]]), actions: [{ label: 'Write email', href: `mailto:${encodeURIComponent(f.TO)}?subject=${encodeURIComponent(f.SUB ?? '')}&body=${encodeURIComponent(f.BODY ?? '')}` }] });
  }
  if (upper.startsWith('TEL:')) { const n = text.slice(4); return make({ type: 'Phone number', title: n, warnings: /[*#]/.test(n) ? ['This is a phone command, not a normal number. It can change your phone\'s settings.'] : [], actions: /[*#]/.test(n) ? [] : [{ label: 'Call', href: `tel:${n.replace(/[^\d+]/g, '')}` }] }); }
  if (/^(SMSTO|SMS):/.test(upper)) {
    const rest = text.slice(text.indexOf(':') + 1), to = rest.split(/[:?]/)[0], message = rest.includes('?') ? query(rest).get('body') ?? '' : rest.split(':').slice(1).join(':');
    return make({ type: 'Text message', title: to, rows: pick([['Message', message]]), warnings: ['Read the message before you send it. Some numbers charge extra.'], actions: [{ label: 'Write message', href: `sms:${to.replace(/[^\d+]/g, '')}?&body=${encodeURIComponent(message)}` }] });
  }
  if (upper.startsWith('GEO:')) {
    const [lat, lon] = text.slice(4).split(/[,;?]/).map(Number), name = text.includes('?') ? query(text).get('q') : null;
    if (Math.abs(lat) <= 90 && Math.abs(lon) <= 180) return make({ type: 'Place', title: name || `${lat}, ${lon}`, rows: [['Position', `${lat}, ${lon}`]], actions: [{ label: 'Open in maps', href: `https://www.google.com/maps/search/?api=1&query=${lat},${lon}` }] });
  }
  if (/^M[1-4][A-Z/ .'-]{20}[E ][A-Z0-9 ]{7}[A-Z]{6}/i.test(raw) && raw.length >= 58) {
    const at = (a: number, b: number) => raw.slice(a, b).trim(), [last, first = ''] = at(2, 22).split('/'), day = Number(at(44, 47));
    const flight = `${at(36, 39)} ${at(39, 44).replace(/^0+/, '')}`, route = `${at(30, 33)} to ${at(33, 36)}`, date = day ? flightDate(day, now) : undefined, seat = at(48, 52).replace(/^0+/, '');
    return make({ type: 'Boarding pass', title: route, rows: pick([['Flight', flight], ['Date', date && new Date(`${date}T00:00`).toLocaleDateString('en-IN', { dateStyle: 'medium' })], ['Seat', seat], ['Passenger', `${first} ${last}`.trim()], ['Booking', at(23, 30)]]),
      warnings: ['Don\'t post a photo of this. The booking code and name are enough to change your flight.'], save: asPass(route, { type: 'Boarding pass', holder: `${first} ${last}`.trim(), number: at(23, 30), expiresOn: date, notes: `Flight ${flight}${seat && `, seat ${seat}`}` }) });
  }
  if (/^https?:\/\//i.test(text) || /^www\.[^\s]+\.[a-z]{2,}/i.test(text)) {
    try {
      const url = new URL(/^www\./i.test(text) ? `https://${text}` : text);
      return make({ type: 'Link', title: url.hostname.replace(/^www\./, ''), rows: [['Full address', url.href]], warnings: linkWarnings(url), notes: ['Check the name above is the one you expect. Stickers with fake codes get stuck over real ones.'], actions: [{ label: 'Open link', href: url.href }], save: asPass(url.hostname.replace(/^www\./, ''), { type: 'Ticket' }) });
    } catch { /* not an address after all */ }
  }
  if (/^\d{500,}$/.test(text) || upper.includes('PRINTLETTERBARCODEDATA')) return make({ type: 'Aadhaar', title: 'Aadhaar code', warnings: ['This holds personal details from an Aadhaar card. Only show it to someone who has a legal reason to check it.'], save: asPass('Aadhaar', { type: 'ID card' }) });
  if (PRODUCT.has(format)) {
    const book = /^97[89]/.test(text);
    return make({ type: book ? 'Book' : 'Product', title: text, notes: [book ? '' : 'If this is on a store card, save it and show it at the till.'].filter(Boolean), actions: [book ? { label: 'Look up the book', href: `https://openlibrary.org/isbn/${text}` } : { label: 'Search the web', href: `https://www.google.com/search?q=${text}` }], save: asPass(book ? 'Book' : 'Store card', { type: 'Loyalty card', number: text }) });
  }
  return make({ type: format === 'QRCode' ? 'Text' : 'Pass or ticket', title: text.length > 60 ? `${text.slice(0, 60)}…` : text || 'Empty code', rows: text.length > 60 ? [['Full text', text]] : [], notes: ['A gate or counter reads this kind. Save it as a pass and PassVault shows the same code when you need it.'], save: asPass('New pass', { type: format === 'QRCode' ? 'Ticket' : 'Membership', ...(text.length <= 40 && { number: text }) }) });
}

/* ── The other direction: text for a new code ── */
export const write = {
  link: (v: Record<string, string>) => (/^[a-z][a-z\d+.-]*:/i.test(v.url ?? '') ? v.url : v.url ? `https://${v.url}` : ''),
  wifi: (v: Record<string, string>) => (v.name ? `WIFI:T:${v.password ? 'WPA' : 'nopass'};S:${esc(v.name)};${v.password ? `P:${esc(v.password)};` : ''};` : ''),
  upi: (v: Record<string, string>) => (/^[\w.-]+@[\w.-]+$/.test(v.id ?? '') ? `upi://pay?pa=${encodeURIComponent(v.id).replace('%40', '@')}&pn=${encodeURIComponent(v.name ?? '')}${Number(v.amount) > 0 ? `&am=${Number(v.amount).toFixed(2)}` : ''}&cu=INR${v.note ? `&tn=${encodeURIComponent(v.note)}` : ''}` : ''),
  contact: (v: Record<string, string>) => (v.name ? ['BEGIN:VCARD', 'VERSION:3.0', `N:${vEsc(v.name)};;;;`, `FN:${vEsc(v.name)}`, v.phone && `TEL;TYPE=CELL:${v.phone}`, v.email && `EMAIL:${v.email}`, v.company && `ORG:${vEsc(v.company)}`, 'END:VCARD'].filter(Boolean).join('\n') : ''),
  text: (v: Record<string, string>) => v.text ?? '',
};
