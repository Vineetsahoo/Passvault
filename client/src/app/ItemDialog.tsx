import { Glyph } from '../icons.tsx';
import { CODE_NAMES, CodeImage, isWide } from '../CodeImage.tsx';
import { stayAwake } from '../lib/device.ts';
import { calendarFile } from '../lib/reminders.ts';
import { takeDraft } from './draft.ts';
import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { ago, expiryText, formatDate, today } from '../lib/dates.ts';
import { download } from '../lib/csv.ts';
import { generatePassword, STRENGTH, strength } from '../lib/passwords.ts';
import { useVault } from '../lib/store.tsx';
import { parseTotp, totpCode } from '../lib/totp.ts';
import type { Data, Item, Kind, OldPassword } from '../lib/types.ts';
import { PassCard } from '../PassCard.tsx';
import { Confirm, Field, Form, Modal, PlainInput, Select, Switch, TextArea } from '../ui.tsx';
import { FIELDS, NOUN, OPTION_NAMES, toPass, type FieldDef } from './fields.ts';
import { message } from '../lib/api.ts';
const Scanner = lazy(() => import('./Scanner.tsx'));

export const StrengthBar = ({ password }: { password: string }) => {
  const level = strength(password);
  return (
    <span className="flex items-center gap-3 text-sm"><span className="flex flex-1 gap-1" aria-hidden="true">{[0, 1, 2, 3, 4].map((i) => <span key={i} className={`h-1.5 flex-1 ${i <= level ? (level <= 1 ? 'bg-signal' : 'bg-paper') : 'bg-rule'}`} />)}</span>{STRENGTH[level]}</span>
  );
};

function PasswordInput({ value, onChange, required }: { value: string; onChange: (v: string) => void; required?: boolean }) {
  const [show, setShow] = useState(!value), [open, setOpen] = useState(false);
  const [options, setOptions] = useState({ length: 20, upper: true, digits: true, symbols: true });
  const make = (next = options) => { setOptions(next); setShow(true); onChange(generatePassword(next)); };
  return (
    <div className="grid gap-2">
      <div className="flex gap-2">
        <div className="min-w-0 flex-1"><PlainInput type={show ? 'text' : 'password'} value={value} required={required} autoComplete="off" autoCapitalize="none" spellCheck={false} onChange={(e) => onChange(e.target.value)} /></div>
        <button type="button" className="icon-btn border-2 border-rule" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'}>{show ? <Glyph name="eyeOff" size={18} /> : <Glyph name="eye" size={18} />}</button>
        <button type="button" className="icon-btn border-2 border-rule" onClick={() => { setOpen(true); make(); }} aria-label="Generate a password"><Glyph name="dice" size={18} /></button>
      </div>
      {value && <StrengthBar password={value} />}
      {open && (
        <div className="border border-rule p-3">
          <label className="block text-sm font-semibold">Length: {options.length}<input type="range" min={10} max={40} value={options.length} onChange={(e) => make({ ...options, length: Number(e.target.value) })} className="mt-2 block w-full accent-red" /></label>
          {([['upper', 'Capital letters'], ['digits', 'Numbers'], ['symbols', 'Symbols']] as const).map(([k, label]) => <Switch key={k} label={label} on={options[k]} onChange={(on) => make({ ...options, [k]: on })} />)}
        </div>
      )}
    </div>
  );
}

function CodeInput({ value, onChange }: { value: string; onChange: (v: string, format?: string) => void }) {
  const [scanning, setScanning] = useState(false);
  return (
    <div className="grid gap-2">
      <div className="flex gap-2"><div className="min-w-0 flex-1"><PlainInput value={value} maxLength={2000} onChange={(e) => onChange(e.target.value)} /></div>
        <button type="button" className="btn btn-line btn-small" onClick={() => setScanning(!scanning)}><Glyph name="scan" size={18} />{scanning ? 'Stop' : 'Scan'}</button></div>
      {scanning && <Suspense fallback={<p>Loading the scanner…</p>}><Scanner onHit={(hit) => { onChange(hit.text, hit.format); setScanning(false); }} /></Suspense>}
    </div>
  );
}

const oldPasswords = (data: Data): OldPassword[] => { try { return JSON.parse(data.history ?? '[]'); } catch { return []; } };
const MAX_FILE = 2 * 1024 * 1024;
export function ItemForm({ kind, item, onDone }: { kind: Kind; item?: Item; onDone: () => void }) {
  const vault = useVault();
  const [data, setData] = useState<Data>(() => item?.data ?? takeDraft(kind) ?? { title: '', ...(kind === 'transaction' ? { date: today(), direction: 'Spent' } : {}) });
  const [file, setFile] = useState<File | null>(null);
  const set = (key: string, value: string) => setData((d) => ({ ...d, [key]: value }));
  const submit = async () => {
    if (file && file.size > MAX_FILE) throw new Error('That file is over 2 MB. Choose a smaller one.');
    const next: Data = { ...data, title: data.title.trim() };
    if (!next.title) throw new Error('Give it a name.');
    if (next.url && !/^https?:\/\//i.test(next.url)) next.url = `https://${next.url}`;
    for (const f of FIELDS[kind]) if (f.options && !next[f.key]) next[f.key] = f.options[0];
    if (next.totp && !parseTotp(next.totp)) throw new Error('That two-step setup key is not valid. Copy it again, or scan the QR code.');
    if (kind === 'password' && next.password !== item?.data.password) {
      next.changedAt = new Date().toISOString();
      if (item?.data.password) next.history = JSON.stringify([{ value: item.data.password, until: next.changedAt }, ...oldPasswords(item.data)].slice(0, 5));
    }
    if (file) Object.assign(next, { fileName: file.name, mime: file.type });
    const id = item ? (await vault.edit(item, next), item.id) : (await vault.add([{ kind, data: next }]))[0].id;
    if (file) {
      try { await vault.putFile(id, file); }
      catch (error) { vault.toast(`The details were saved but the file was not. ${message(error)}`, true); return onDone(); }
    }
    vault.toast(item ? 'Changes saved' : `${NOUN[kind][0].toUpperCase()}${NOUN[kind].slice(1)} added`);
    onDone();
  };
  const control = (f: FieldDef) => {
    const value = data[f.key] ?? '';
    if (f.options) return <Select value={value || f.options[0]} onChange={(e) => set(f.key, e.target.value)}>{f.options.map((o) => <option key={o} value={o}>{OPTION_NAMES[o] ?? o}</option>)}</Select>;
    if (f.type === 'textarea') return <TextArea value={value} maxLength={5000} onChange={(e) => set(f.key, e.target.value)} />;
    if (f.type === 'password') return <PasswordInput value={value} required={f.required} onChange={(v) => set(f.key, v)} />;
    if (f.type === 'code') return <CodeInput value={value} onChange={(v, format) => { set(f.key, v); if (format && kind === 'pass') set('format', format in CODE_NAMES ? format : 'Code128'); }} />;
    if (f.type === 'file') return <><PlainInput type="file" accept="image/*,application/pdf" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />{data.fileName && !file && <p className="mt-1.5 break-all text-sm">Saved file: {data.fileName}</p>}</>;
    return undefined;
  };
  return (
    <Form action={item ? 'Save changes' : `Add ${NOUN[kind]}`} busyText="Encrypting and saving…" submit={submit}>
      <div className="grid gap-5 sm:grid-cols-2">
        {FIELDS[kind].map((f) => {
          const child = control(f);
          return <Field key={f.key} label={f.label} hint={f.hint} className={f.half ? '' : 'sm:col-span-2'} required={f.required || Boolean(f.options)} placeholder={f.placeholder} maxLength={300}
            type={f.type === 'number' ? 'number' : f.type === 'date' ? 'date' : 'text'} inputMode={f.type === 'url' ? 'url' : undefined} step={f.type === 'number' ? '0.01' : undefined} min={f.type === 'number' ? 0 : undefined}
            value={child ? undefined : data[f.key] ?? ''} onChange={child ? undefined : (e) => set(f.key, e.target.value)}>{child}</Field>;
        })}
      </div>
    </Form>
  );
}

let clearing = 0;
/** Copies text. Secrets are wiped from the clipboard after 30 seconds, if the browser lets us. */
export function useCopy() {
  const { toast } = useVault();
  return async (value: string, what: string, secret = false) => {
    try { await navigator.clipboard.writeText(value); } catch { return toast('Copying is blocked in this browser. Select the text and copy it by hand.', true); }
    clearTimeout(clearing);
    if (secret) clearing = window.setTimeout(() => navigator.clipboard.writeText('').catch(() => { /* the tab is in the background */ }), 30_000);
    toast(`${what[0].toUpperCase()}${what.slice(1)} copied${secret ? '. It clears in 30 seconds' : ''}`);
  };
}
export function CopyButton({ value, what, secret, className = 'icon-btn' }: { value: string; what: string; secret?: boolean; className?: string }) {
  const copy = useCopy();
  return <button type="button" className={className} aria-label={`Copy ${what}`} onClick={() => copy(value, what, secret)}><Glyph name="copy" size={18} /></button>;
}

/** The current two-step code, with a bar that runs down to the next one. */
export function LiveCode({ setup }: { setup: string }) {
  const totp = useMemo(() => parseTotp(setup), [setup]), [code, setCode] = useState(''), [left, setLeft] = useState(1);
  useEffect(() => {
    if (!totp) return;
    let step = -1;
    const tick = () => { const s = Date.now() / 1000, n = Math.floor(s / totp.period); setLeft(1 - (s % totp.period) / totp.period); if (n !== step) { step = n; totpCode(totp).then(setCode); } };
    tick(); const timer = setInterval(tick, 500);
    return () => clearInterval(timer);
  }, [totp]);
  if (!totp) return null;
  return (
    <div className="grain mb-4 bg-red p-4 text-paper"><div className="flex items-center justify-between gap-3"><div><p className="text-sm font-semibold">Two-step code</p><p className="display text-6xl tabular-nums" aria-label={code.split('').join(' ')}>{code.slice(0, code.length / 2)} {code.slice(code.length / 2)}</p></div><CopyButton value={code} what="code" secret className="icon-btn border-2 border-paper hover:bg-ink" /></div>
      <div className="mt-2 h-1.5 bg-ink/40"><div className="h-full origin-left bg-paper transition-transform duration-500 ease-linear" style={{ transform: `scaleX(${left})` }} /></div></div>
  );
}

const HOURS: [string, number][] = [['1 hour', 1], ['1 day', 24], ['7 days', 168], ['30 days', 720]];
const SECRET = new Set(['password', 'code', 'totp']);
function ShareForm({ item, onBack }: { item: Item; onBack: () => void }) {
  const vault = useVault();
  const available = FIELDS[item.kind].filter((f) => f.key !== 'title' && f.key !== 'tone' && f.key !== 'format' && f.type !== 'file' && item.data[f.key]);
  const [picked, setPicked] = useState(available.filter((f) => f.key !== 'notes' && f.key !== 'totp').map((f) => f.key));
  const [views, setViews] = useState('1'), [hours, setHours] = useState('24'), [link, setLink] = useState('');
  if (link) return (
    <div className="grid gap-4">
      <p>Send this link to one person. It opens {views === '1' ? 'once' : `${views} times`} and then closes. Anyone who has the whole link can open it.</p>
      <div className="flex gap-2"><input readOnly value={link} aria-label="Share link" className="field" onFocus={(e) => e.target.select()} /><CopyButton value={link} what="link" className="icon-btn border-2 border-rule" /></div>
      <div className="flex gap-3">{'share' in navigator && <button className="btn btn-red" onClick={() => navigator.share({ url: link }).catch(() => {})}>Send link</button>}<button className="btn btn-line" onClick={onBack}>Done</button></div>
    </div>
  );
  return (
    <Form action="Create link" busyText="Encrypting…" submit={async () => { if (!picked.length) throw new Error('Choose at least one thing to share.'); setLink(await vault.share(item, Object.fromEntries(available.filter((f) => picked.includes(f.key)).map((f) => [f.key, item.data[f.key]!]).concat(picked.includes('code') && item.data.format ? [['format', item.data.format]] : [])), Number(views), Number(hours))); }}
      footer={<button type="button" className="btn btn-line" onClick={onBack}>Cancel</button>}>
      <fieldset><legend className="mb-1 text-sm font-semibold">What to include</legend>
        {available.map((f) => <label key={f.key} className="flex min-h-11 items-center gap-3"><input type="checkbox" className="h-5 w-5 accent-red" checked={picked.includes(f.key)} onChange={(e) => setPicked(e.target.checked ? [...picked, f.key] : picked.filter((k) => k !== f.key))} />{f.label}</label>)}</fieldset>
      <div className="grid grid-cols-2 gap-4">
        <Field label="Can be opened"><Select value={views} onChange={(e) => setViews(e.target.value)}>{[1, 2, 5, 10].map((n) => <option key={n} value={n}>{n === 1 ? 'Once' : `${n} times`}</option>)}</Select></Field>
        <Field label="Closes after"><Select value={hours} onChange={(e) => setHours(e.target.value)}>{HOURS.map(([t, h]) => <option key={h} value={h}>{t}</option>)}</Select></Field>
      </div>
    </Form>
  );
}

function Row({ field, value }: { field: FieldDef; value: string }) {
  const hidden = field.key === 'password' || field.key === 'totp', [show, setShow] = useState(!hidden);
  return (
    <div className="flex items-center justify-between gap-3 border-b border-rule py-2">
      <div className="min-w-0"><dt className="text-sm text-ash">{field.label}</dt>
        <dd className="whitespace-pre-wrap break-words font-semibold">{!show ? '••••••••••••' : field.type === 'date' ? (field.key === 'expiresOn' ? `${formatDate(value)} (${expiryText(value).toLowerCase()})` : formatDate(value)) : field.type === 'url' && /^https?:\/\//i.test(value) ? <a className="link" href={value} target="_blank" rel="noreferrer">{value.replace(/^https?:\/\//, '')}</a> : value}</dd></div>
      <div className="flex shrink-0">
        {hidden && <button type="button" className="icon-btn" onClick={() => setShow(!show)} aria-label={`${show ? 'Hide' : 'Show'} ${field.label.toLowerCase()}`}>{show ? <Glyph name="eyeOff" size={18} /> : <Glyph name="eye" size={18} />}</button>}
        {(SECRET.has(field.key) || ['username', 'number', 'url'].includes(field.key)) && <CopyButton value={value} what={field.label.toLowerCase()} secret={hidden} />}
      </div>
    </div>
  );
}

export function ItemDialog({ item, onClose }: { item: Item; onClose: () => void }) {
  const vault = useVault();
  const [mode, setMode] = useState<'view' | 'edit' | 'share'>('view'), [url, setUrl] = useState('');
  const live = vault.items.find((i) => i.id === item.id) ?? item;
  const { data } = live;
  const openFile = async (save: boolean) => {
    try {
      const bytes = await vault.getFile(live.id);
      if (save) return download(data.fileName ?? 'document', bytes, data.mime);
      setUrl(URL.createObjectURL(new Blob([bytes], { type: data.mime })));
    } catch (error) { vault.toast(message(error), true); }
  };
  return (
    <Modal title={mode === 'edit' ? `Edit ${data.title}` : mode === 'share' ? `Share ${data.title}` : data.title} onClose={onClose} wide={live.kind === 'pass' && mode === 'view'}>
      {mode === 'edit' && <ItemForm kind={live.kind} item={live} onDone={() => setMode('view')} />}
      {mode === 'share' && <ShareForm item={live} onBack={() => setMode('view')} />}
      {mode === 'view' && (
        <div className={live.kind === 'pass' ? 'grid gap-7 sm:grid-cols-[17rem_1fr]' : ''}>
          {live.kind === 'pass' && <div><PassCard pass={toPass(live)} className="mx-auto w-full max-w-[17rem]" />{data.code && <BigCode code={data.code} format={data.format} />}</div>}
          <div>
            {url && <img src={url} alt={data.fileName} className="mb-4 max-h-80 w-full bg-ink object-contain" />}
            {data.totp && <LiveCode setup={data.totp} />}
            <dl>{FIELDS[live.kind].filter((f) => !['title', 'tone', 'file', 'format'].includes(f.key) && data[f.key]).map((f) => <Row key={f.key} field={f} value={data[f.key]!} />)}</dl>
            {live.kind === 'password' && data.password && <div className="mt-4"><StrengthBar password={data.password} /></div>}
            {live.kind === 'password' && oldPasswords(data).length > 0 && <details className="mt-4 border border-rule"><summary className="flex min-h-11 cursor-pointer items-center px-3 font-semibold">Earlier passwords ({oldPasswords(data).length})</summary><ul className="px-3 pb-2">{oldPasswords(data).map((o) => <li key={o.until} className="flex items-center justify-between gap-3 border-t border-rule py-1"><span className="min-w-0"><span className="block break-all font-semibold">{o.value}</span><span className="text-sm text-ash">Used until {formatDate(o.until)}</span></span><CopyButton value={o.value} what="earlier password" secret /></li>)}</ul></details>}
            {live.fileSize ? <div className="mt-4 flex flex-wrap gap-3">{data.mime?.startsWith('image/') && data.mime !== 'image/svg+xml' && !url && <button className="btn btn-line btn-small" onClick={() => openFile(false)}><Glyph name="eye" size={18} />Show picture</button>}<button className="btn btn-line btn-small" onClick={() => openFile(true)}><Glyph name="download" size={18} />Download file</button></div> : null}
            <p className="mt-4 text-sm text-ash">Updated {ago(live.updatedAt)}</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <button className="btn btn-red btn-small" onClick={() => setMode('edit')}>Edit</button>
              {live.kind !== 'transaction' && <button className="btn btn-line btn-small" aria-pressed={data.pinned === '1'} onClick={() => vault.edit(live, { ...data, pinned: data.pinned === '1' ? '' : '1' }, true).then(() => vault.toast(data.pinned === '1' ? 'Removed from the top' : 'Kept at the top'), (e) => vault.toast(message(e), true))}>{data.pinned === '1' ? 'Unpin' : 'Pin'}</button>}
              {data.expiresOn && live.kind !== 'transaction' && <button className="btn btn-line btn-small" onClick={() => download(`${data.title.replace(/[^\p{L}\p{N} ]/gu, '').trim() || 'reminder'}.ics`, calendarFile(data.title, data.expiresOn!, vault.prefs.remindDays, live.id), 'text/calendar')}>Add to calendar</button>}
              {live.kind !== 'transaction' && <button className="btn btn-line btn-small" onClick={() => setMode('share')}>Share</button>}
              {live.fileSize ? <Confirm question={`Delete ${data.title} and its file?`} action="Delete" onConfirm={async () => { await vault.remove(live); vault.toast('Deleted'); onClose(); }}>Delete</Confirm>
                : <button className="btn btn-line btn-small" onClick={() => { onClose(); vault.remove(live).then(() => vault.toast(`${data.title} deleted`, false, { label: 'Undo', run: () => vault.add([{ kind: live.kind, data }]).then(() => vault.toast('Restored'), (e) => vault.toast(message(e), true)) }), (e) => vault.toast(message(e), true)); }}>Delete</button>}
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
}

/** The code as a gate or till reads it: dark on light, as large as the screen allows, and the screen stays on. */
function BigCode({ code, format }: { code: string; format?: string }) {
  const [open, setOpen] = useState(false), wide = isWide(format);
  useEffect(() => { if (!open) return; let done = false, release = () => {}; stayAwake().then((r) => { if (done) r(); else release = r; }); return () => { done = true; release(); }; }, [open]);
  return (
    <>
      <button className="btn btn-paper btn-small mt-4 w-full" onClick={() => setOpen(true)}>Show code full size</button>
      {open && <button className="fixed inset-0 z-50 grid place-items-center bg-paper p-6 text-ink" onClick={() => setOpen(false)} aria-label="Close the code"><span className={`w-full ${wide ? 'max-w-2xl' : 'max-w-md'}`}><CodeImage code={code} format={format} className={wide ? 'h-48 w-full sm:h-64' : 'h-auto w-full'} /><span className="mt-6 block break-all text-lg font-bold">{code.length > 120 ? `${code.slice(0, 120)}…` : code}</span><span className="mt-2 block text-lead">Turn your screen brightness up if it doesn't scan. Tap anywhere to close.</span></span></button>}
    </>
  );
}
