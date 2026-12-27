import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { leaveDraft } from '../app/draft.ts';
import Scanner from '../app/Scanner.tsx';
import { CODE_NAMES, CodeImage } from '../CodeImage.tsx';
import { Glyph, Tile, type TileName } from '../icons.tsx';
import { LINK } from '../lib/alerts.ts';
import { download } from '../lib/csv.ts';
import type { Hit } from '../lib/reader.ts';
import { readScan, write, type Scan as Result, type ScanAction } from '../lib/scan.ts';
import { hasSession } from '../lib/store.tsx';
import { Field, Logo, TextArea } from '../ui.tsx';

const ICONS: Record<string, TileName> = { 'Wi-Fi': 'devices', Contact: 'profile', Event: 'history', 'UPI payment': 'transaction', 'Shop payment code': 'transaction', 'Two-step setup': 'password', Link: 'sharing', 'Boarding pass': 'pass', 'Pass or ticket': 'pass', Product: 'scan', Book: 'document', Aadhaar: 'document', Text: 'document', Email: 'sharing', 'PassVault device link': 'devices', 'PassVault share': 'sharing' };

function Found({ scan, unsafe, onNext }: { scan: Result; unsafe: boolean; onNext: () => void }) {
  const navigate = useNavigate(), [done, setDone] = useState('');
  const act = async (a: ScanAction) => {
    if (a.copy !== undefined) await navigator.clipboard.writeText(a.copy).then(() => setDone(a.label), () => setDone(''));
    if (a.file) {
      const file = new File([a.file.text], a.file.name, { type: a.file.mime });
      // On phones the share sheet hands it straight to Contacts or Calendar. Elsewhere it downloads.
      if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) { try { return await navigator.share({ files: [file] }); } catch (e) { if ((e as Error).name === 'AbortError') return; } }
      download(a.file.name, a.file.text, a.file.mime);
    }
  };
  const save = () => { leaveDraft(scan.save!); navigate(`${LINK[scan.save!.kind]}?new=1`); };
  const main = 'btn min-h-12';
  return (
    <section aria-live="polite" className="on-paper grain rise bg-paper p-5 text-ink sm:p-7">
      <div className="flex items-start gap-4"><Tile name={ICONS[scan.type] ?? 'scan'} className="h-14 w-14" /><div className="min-w-0"><p className="font-semibold text-red">{scan.type}</p><h2 className="title break-words text-2xl [overflow-wrap:anywhere] sm:text-3xl">{scan.title}</h2></div></div>
      {scan.rows.length > 0 && <dl className="mt-5 border-t-2 border-ink">{scan.rows.map(([k, v]) => <div key={k} className="border-b border-card py-2"><dt className="text-sm text-lead">{k}</dt><dd className="max-h-40 overflow-y-auto whitespace-pre-wrap break-words font-semibold [overflow-wrap:anywhere]">{v}</dd></div>)}</dl>}
      {unsafe && <p className="mt-4 border-l-4 border-red pl-3 font-semibold">This code holds data that isn't plain text, so a saved copy may not scan. Keep the original too.</p>}
      {scan.warnings.map((w) => <p key={w} className="mt-4 border-l-4 border-red pl-3 font-semibold text-red">{w}</p>)}
      {scan.notes.map((n) => <p key={n} className="mt-4 text-lead">{n}</p>)}
      <div className="mt-6 flex flex-wrap gap-3">
        {scan.actions.map((a, i) => a.to ? <Link key={a.label} className={`${main} btn-red`} to={a.to}>{a.label}</Link>
          : a.href ? <a key={a.label} className={`${main} ${i ? 'btn-line' : 'btn-red'}`} href={a.href} {...(/^https?:/.test(a.href) && { target: '_blank', rel: 'noopener noreferrer' })}>{a.label}</a>
          : <button key={a.label} className={`${main} ${i ? 'btn-line' : 'btn-red'}`} onClick={() => act(a)}>{done === a.label ? 'Copied' : a.label}</button>)}
        {scan.save && <button className={`${main} btn-ink`} onClick={save}><Glyph name="lock" size={18} />Save to vault</button>}
      </div>
      <button className="link mt-6 min-h-11 font-semibold" onClick={onNext}>Scan another</button>
    </section>
  );
}

function Camera() {
  const [params, setParams] = useSearchParams(), [hit, setHit] = useState<Hit | null>(null), [note, setNote] = useState('');
  const scan = useMemo(() => hit && readScan(hit.text, hit.format, location.origin), [hit]);
  /* A picture sent here from another app's share menu. */
  useEffect(() => {
    if (!params.has('shared')) return;
    setParams({}, { replace: true });
    (async () => {
      const box = await caches.open('shared'), kept = await box.match('/shared-image');
      if (!kept) return;
      await box.delete('/shared-image');
      const { readImage } = await import('../lib/reader.ts'), [first] = await readImage(await kept.blob(), true).catch(() => []);
      if (first) setHit(first); else setNote('No code found in the picture you shared.');
    })();
  }, []);
  return (
    <div className="flex flex-1 flex-col lg:grid lg:grid-cols-[1.25fr_1fr]">
      <div className={`relative ${scan ? 'h-[34svh]' : 'h-[calc(100svh-7.5rem)]'} transition-[height] duration-300 lg:h-[calc(100svh-4rem)]`}>
        <Scanner tall keep paused={Boolean(scan)} onHit={setHit} />
        {note && <p role="alert" className="absolute inset-x-5 top-5 bg-red p-3 font-semibold">{note}</p>}
      </div>
      {scan ? <div className="relative z-10 -mt-6 flex-1 bg-paper lg:mt-0 lg:h-[calc(100svh-4rem)] lg:overflow-y-auto lg:bg-paper"><Found key={scan.text} scan={scan} unsafe={hit!.binary} onNext={() => setHit(null)} /></div> : (
        <div className="hidden bg-red p-10 text-paper lg:flex lg:flex-col lg:justify-end"><h1 className="display text-8xl">Scan anything</h1><p className="lead mt-5 max-w-md">Tickets, store cards, Wi-Fi, payments, contacts, links. You see what a code says before anything opens.</p><p className="mt-5 max-w-md">Read on this device. The picture is never uploaded. You can also paste or drop a picture here.</p></div>)}
    </div>
  );
}

const KINDS = { link: 'Link', wifi: 'Wi-Fi', upi: 'UPI', contact: 'Contact', text: 'Text' } as const;
type MakeKind = keyof typeof KINDS;
const FORMS: Record<MakeKind, [string, string, React.InputHTMLAttributes<HTMLInputElement>?][]> = {
  link: [['url', 'Web address', { inputMode: 'url', placeholder: 'example.com' }]],
  wifi: [['name', 'Network name'], ['password', 'Password']],
  upi: [['id', 'UPI ID', { placeholder: 'name@bank' }], ['name', 'Name shown'], ['amount', 'Amount in ₹', { type: 'number', min: 1, step: '0.01' }], ['note', 'Note']],
  contact: [['name', 'Name'], ['phone', 'Phone', { type: 'tel' }], ['email', 'Email', { type: 'email' }], ['company', 'Company']],
  text: [],
};
function Make() {
  const [kind, setKind] = useState<MakeKind>('link'), [all, setAll] = useState<Partial<Record<MakeKind, Record<string, string>>>>({}), [error, setError] = useState('');
  const values = all[kind] ?? {}, code = write[kind](values), tooLong = new TextEncoder().encode(code).length > 1800;
  const set = (k: string, v: string) => setAll({ ...all, [kind]: { ...values, [k]: v } });
  const picture = async () => {
    const svg = document.querySelector('#made svg')!.cloneNode(true) as SVGElement;
    svg.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    const img = new Image(); img.src = `data:image/svg+xml,${encodeURIComponent(svg.outerHTML)}`; await img.decode();
    const canvas = Object.assign(document.createElement('canvas'), { width: 1200, height: 1200 }), c = canvas.getContext('2d')!;
    c.fillStyle = '#F1EADF'; c.fillRect(0, 0, 1200, 1200); c.imageSmoothingEnabled = false; c.drawImage(img, 100, 100, 1000, 1000);
    return new Promise<Blob>((ok, no) => canvas.toBlob((b) => (b ? ok(b) : no(new Error('empty'))), 'image/png'));
  };
  const give = async (share: boolean) => {
    setError('');
    try {
      const file = new File([await picture()], `qr-${kind}.png`, { type: 'image/png' });
      if (share) await navigator.share({ files: [file] }); else download(file.name, file, 'image/png');
    } catch (e) { if ((e as Error).name !== 'AbortError') setError('The picture could not be made. Take a screenshot instead.'); }
  };
  const canShare = typeof navigator.canShare === 'function' && navigator.canShare({ files: [new File([''], 'a.png', { type: 'image/png' })] });
  return (
    <div className="grid flex-1 content-start lg:grid-cols-2 lg:content-stretch">
      <div className="px-5 py-8 sm:p-10"><h1 className="display text-7xl sm:text-8xl">Make a code</h1><p className="mb-6 mt-3 text-ash">It works without PassVault, never expires and has no tracking, because everything is inside the code itself.</p>
        <div role="group" aria-label="What the code is for" className="mb-6 flex flex-wrap gap-2">{(Object.keys(KINDS) as MakeKind[]).map((k) => <button key={k} aria-pressed={k === kind} className={`btn btn-small ${k === kind ? 'bg-paper text-ink' : 'btn-line'}`} onClick={() => setKind(k)}>{KINDS[k]}</button>)}</div>
        <div className="grid max-w-lg gap-5">{kind === 'text' ? <Field label="Text"><TextArea maxLength={1500} rows={5} value={values.text ?? ''} onChange={(e) => set('text', e.target.value)} /></Field>
          : FORMS[kind].map(([k, label, input], i) => <Field key={kind + k} label={label} required={i === 0} maxLength={k === 'url' ? 1500 : 200} autoComplete="off" autoCapitalize={k === 'url' || k === 'id' ? 'none' : undefined} {...input} value={values[k] ?? ''} onChange={(e) => set(k, e.target.value)} />)}</div></div>
      <div className="ember-top grain grid place-items-center gap-6 p-8 sm:p-12">
        {code && !tooLong ? <><div id="made" className="w-full max-w-sm bg-paper p-6"><CodeImage code={code} className="h-auto w-full" /></div>
          <div className="flex flex-wrap justify-center gap-3"><button className="btn btn-paper" onClick={() => give(false)}><Glyph name="download" size={18} />Save picture</button>{canShare && <button className="btn btn-line" onClick={() => give(true)}>Send</button>}</div>
          {error && <p role="alert" className="font-semibold">{error}</p>}</>
          : <p className="lead max-w-xs text-center text-paper">{tooLong ? 'That is too much for one code. Shorten it a little.' : kind === 'upi' && values.id ? 'A UPI ID looks like name@bank.' : 'Fill in the first box and the code appears here as you type.'}</p>}
      </div>
    </div>
  );
}

/** Works without an account. Installed on a phone, it opens from a long press on the icon. */
export default function Scan() {
  const [mode, setMode] = useState<'scan' | 'make'>('scan'), session = hasSession();
  return (
    <div className="on-dark flex min-h-dvh flex-col">
      <header className="flex h-16 items-center justify-between gap-3 border-b border-rule px-4 sm:px-6">
        <Link to={session ? '/dashboard' : '/'} aria-label={session ? 'Back to your vault' : 'PassVault home'} className="flex items-center gap-1"><Glyph name="left" size={18} /><Logo className="[&>span]:hidden sm:[&>span]:inline" /></Link>
        <div role="group" aria-label="Scan or make" className="grid grid-cols-2 border-2 border-paper">{(['scan', 'make'] as const).map((m) => <button key={m} aria-pressed={mode === m} onClick={() => setMode(m)} className={`min-h-11 px-5 font-bold ${mode === m ? 'bg-paper text-ink' : 'hover:bg-rule'}`}>{m === 'scan' ? 'Scan' : 'Make'}</button>)}</div>
        <Link className="btn btn-red btn-small" to={session ? '/dashboard' : '/signup'}>{session ? 'Vault' : 'Sign up'}</Link>
      </header>
      <main id="content" className="flex flex-1 flex-col">{mode === 'scan' ? <><h1 className="sr-only lg:hidden">Scan any code</h1><Camera /></> : <Make />}</main>
      <p className="sr-only">Reads {Object.values(CODE_NAMES).join(', ')}.</p>
    </div>
  );
}
