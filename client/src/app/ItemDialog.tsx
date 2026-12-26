import { QRCodeSVG } from 'qrcode.react';
import { Copy, Dices, Download, Eye, EyeOff, ScanLine } from 'lucide-react';
import { lazy, Suspense, useState } from 'react';
import { ago, expiryText, formatDate, today } from '../lib/dates.ts';
import { download } from '../lib/csv.ts';
import { generatePassword, STRENGTH, strength } from '../lib/passwords.ts';
import { useVault } from '../lib/store.tsx';
import type { Data, Item, Kind } from '../lib/types.ts';
import { PassCard } from '../PassCard.tsx';
import { Confirm, Field, Form, Modal, PlainInput, Select, Switch, TextArea } from '../ui.tsx';
import { FIELDS, NOUN, TONE_NAMES, toPass, type FieldDef } from './fields.ts';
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
        <button type="button" className="icon-btn border-2 border-rule" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'}>{show ? <EyeOff size={18} /> : <Eye size={18} />}</button>
        <button type="button" className="icon-btn border-2 border-rule" onClick={() => { setOpen(true); make(); }} aria-label="Generate a password"><Dices size={18} /></button>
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

function CodeInput({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [scanning, setScanning] = useState(false);
  return (
    <div className="grid gap-2">
      <div className="flex gap-2"><div className="min-w-0 flex-1"><PlainInput value={value} maxLength={2000} onChange={(e) => onChange(e.target.value)} /></div>
        <button type="button" className="btn btn-line btn-small" onClick={() => setScanning(!scanning)}><ScanLine size={18} />{scanning ? 'Stop' : 'Scan'}</button></div>
      {scanning && <Suspense fallback={<p>Loading the scanner…</p>}><Scanner onCode={(code) => { onChange(code); setScanning(false); }} /></Suspense>}
    </div>
  );
}

const MAX_FILE = 2 * 1024 * 1024;
export function ItemForm({ kind, item, onDone }: { kind: Kind; item?: Item; onDone: () => void }) {
  const vault = useVault();
  const [data, setData] = useState<Data>(item?.data ?? { title: '', ...(kind === 'transaction' ? { date: today(), direction: 'Spent' } : {}) });
  const [file, setFile] = useState<File | null>(null);
  const set = (key: string, value: string) => setData((d) => ({ ...d, [key]: value }));
  const submit = async () => {
    if (file && file.size > MAX_FILE) throw new Error('That file is over 2 MB. Choose a smaller one.');
    const next: Data = { ...data, title: data.title.trim() };
    if (!next.title) throw new Error('Give it a name.');
    if (next.url && !/^https?:\/\//i.test(next.url)) next.url = `https://${next.url}`;
    for (const f of FIELDS[kind]) if (f.options && !next[f.key]) next[f.key] = f.options[0];
    if (kind === 'password' && next.password !== item?.data.password) next.changedAt = new Date().toISOString();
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
    if (f.options) return <Select value={value || f.options[0]} onChange={(e) => set(f.key, e.target.value)}>{f.options.map((o) => <option key={o} value={o}>{TONE_NAMES[o] ?? o}</option>)}</Select>;
    if (f.type === 'textarea') return <TextArea value={value} maxLength={5000} onChange={(e) => set(f.key, e.target.value)} />;
    if (f.type === 'password') return <PasswordInput value={value} required={f.required} onChange={(v) => set(f.key, v)} />;
    if (f.type === 'code') return <CodeInput value={value} onChange={(v) => set(f.key, v)} />;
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

export function CopyButton({ value, what, className = 'icon-btn' }: { value: string; what: string; className?: string }) {
  const { toast } = useVault();
  return <button type="button" className={className} aria-label={`Copy ${what}`} onClick={async () => { try { await navigator.clipboard.writeText(value); toast(`${what[0].toUpperCase()}${what.slice(1)} copied`); } catch { toast('Copying is blocked in this browser. Select the text and copy it by hand.', true); } }}><Copy size={18} /></button>;
}

const HOURS: [string, number][] = [['1 hour', 1], ['1 day', 24], ['7 days', 168], ['30 days', 720]];
const SECRET = new Set(['password', 'code']);
function ShareForm({ item, onBack }: { item: Item; onBack: () => void }) {
  const vault = useVault();
  const available = FIELDS[item.kind].filter((f) => f.key !== 'title' && f.key !== 'tone' && f.type !== 'file' && item.data[f.key]);
  const [picked, setPicked] = useState(available.filter((f) => f.key !== 'notes').map((f) => f.key));
  const [views, setViews] = useState('1'), [hours, setHours] = useState('24'), [link, setLink] = useState('');
  if (link) return (
    <div className="grid gap-4">
      <p>Send this link to one person. It opens {views === '1' ? 'once' : `${views} times`} and then closes. Anyone who has the whole link can open it.</p>
      <div className="flex gap-2"><input readOnly value={link} aria-label="Share link" className="field" onFocus={(e) => e.target.select()} /><CopyButton value={link} what="link" className="icon-btn border-2 border-rule" /></div>
      <div className="flex gap-3">{'share' in navigator && <button className="btn btn-red" onClick={() => navigator.share({ url: link }).catch(() => {})}>Send link</button>}<button className="btn btn-line" onClick={onBack}>Done</button></div>
    </div>
  );
  return (
    <Form action="Create link" busyText="Encrypting…" submit={async () => { if (!picked.length) throw new Error('Choose at least one thing to share.'); setLink(await vault.share(item, Object.fromEntries(available.filter((f) => picked.includes(f.key)).map((f) => [f.key, item.data[f.key]!])), Number(views), Number(hours))); }}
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
  const hidden = field.key === 'password', [show, setShow] = useState(!hidden);
  return (
    <div className="flex items-center justify-between gap-3 border-b border-rule py-2">
      <div className="min-w-0"><dt className="text-sm text-ash">{field.label}</dt>
        <dd className="whitespace-pre-wrap break-words font-semibold">{!show ? '••••••••••••' : field.type === 'date' ? (field.key === 'expiresOn' ? `${formatDate(value)} (${expiryText(value).toLowerCase()})` : formatDate(value)) : field.type === 'url' && /^https?:\/\//i.test(value) ? <a className="link" href={value} target="_blank" rel="noreferrer">{value.replace(/^https?:\/\//, '')}</a> : value}</dd></div>
      <div className="flex shrink-0">
        {hidden && <button type="button" className="icon-btn" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'}>{show ? <EyeOff size={18} /> : <Eye size={18} />}</button>}
        {(SECRET.has(field.key) || ['username', 'number', 'url'].includes(field.key)) && <CopyButton value={value} what={field.label.toLowerCase()} />}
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
          {live.kind === 'pass' && <div><PassCard pass={toPass(live)} className="mx-auto w-full max-w-[17rem]" />{data.code && <BigCode code={data.code} />}</div>}
          <div>
            {url && <img src={url} alt={data.fileName} className="mb-4 max-h-80 w-full bg-ink object-contain" />}
            <dl>{FIELDS[live.kind].filter((f) => !['title', 'tone', 'file'].includes(f.key) && data[f.key]).map((f) => <Row key={f.key} field={f} value={data[f.key]!} />)}</dl>
            {live.kind === 'password' && data.password && <div className="mt-4"><StrengthBar password={data.password} /></div>}
            {live.fileSize ? <div className="mt-4 flex flex-wrap gap-3">{data.mime?.startsWith('image/') && data.mime !== 'image/svg+xml' && !url && <button className="btn btn-line btn-small" onClick={() => openFile(false)}><Eye size={18} />Show picture</button>}<button className="btn btn-line btn-small" onClick={() => openFile(true)}><Download size={18} />Download file</button></div> : null}
            <p className="mt-4 text-sm text-ash">Updated {ago(live.updatedAt)}</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <button className="btn btn-red btn-small" onClick={() => setMode('edit')}>Edit</button>
              {live.kind !== 'transaction' && <button className="btn btn-line btn-small" onClick={() => setMode('share')}>Share</button>}
              <Confirm question={`Delete ${data.title}?`} action="Delete" onConfirm={async () => { await vault.remove(live); vault.toast('Deleted'); onClose(); }}>Delete</Confirm>
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
}

function BigCode({ code }: { code: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button className="btn btn-paper btn-small mt-4 w-full" onClick={() => setOpen(true)}>Show code full size</button>
      {open && <button className="fixed inset-0 z-50 grid place-items-center bg-paper p-6 text-ink" onClick={() => setOpen(false)} aria-label="Close the code"><span className="w-full max-w-md"><QRCodeSVG value={code} level="M" className="h-auto w-full" bgColor="#F9F9F7" fgColor="#111111" /><span className="mt-6 block break-all text-lg font-bold">{code}</span><span className="mt-2 block text-lead">Tap anywhere to close</span></span></button>}
    </>
  );
}
