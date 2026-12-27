import { Glyph } from '../icons.tsx';
import { useEffect, useRef, useState } from 'react';
import { importShareKey, newShareKey, seal } from '../lib/crypto.ts';
import { PassCard } from '../PassCard.tsx';

/** Real AES-256-GCM on whatever the visitor types. Nothing is sent. */
export function SealDemo() {
  const [text, setText] = useState('Gym locker 4821'), [sealed, setSealed] = useState('');
  const key = useRef<Promise<CryptoKey>>();
  useEffect(() => {
    let stale = false;
    key.current ??= importShareKey(newShareKey());
    key.current.then((k) => seal(k, text, 'demo')).then(({ iv, ct }) => { if (!stale) setSealed(iv + ct); });
    return () => { stale = true; };
  }, [text]);
  return (
    <div className="grid border-2 border-ink text-ink md:grid-cols-2">
      <label className="block bg-paper p-5 sm:p-7"><span className="font-semibold">You type</span>
        <textarea value={text} maxLength={120} rows={3} spellCheck={false} onChange={(e) => setText(e.target.value)} className="title mt-3 block w-full resize-none border-0 border-b-2 border-ink bg-transparent p-0 text-2xl focus:border-red focus:outline-none sm:text-3xl" /></label>
      <div className="min-h-44 bg-ink p-5 text-paper sm:p-7"><p className="font-semibold">We store</p><p className="mt-3 break-all text-lg leading-snug text-ash" aria-label="Encrypted text">{sealed}</p></div>
    </div>
  );
}

export function QrDemo() {
  const [code, setCode] = useState('MEMBER-20481');
  return (
    <div className="grid items-center gap-6 xs:grid-cols-[minmax(0,1fr)_10rem] sm:grid-cols-[minmax(0,1fr)_13rem]">
      <label className="block"><span className="font-semibold">Type a member number</span><input value={code} maxLength={40} onChange={(e) => setCode(e.target.value)} className="field mt-2" /><span className="mt-2 block text-sm text-ash">The code on the card changes as you type. Try scanning it.</span><a href="/scan" className="link mt-3 inline-flex min-h-11 items-center font-semibold">Scan a real code with your camera</a></label>
      <PassCard className="mx-auto w-44 xs:w-full" pass={{ type: 'Membership', title: 'City Library', rows: [['Number', code || 'None']], code: code || ' ' }} />
    </div>
  );
}

export function ExpiryDemo() {
  const [days, setDays] = useState(21);
  const soon = days <= 30;
  return (
    <div>
      <div className="flex items-end justify-between gap-4"><p className="display text-6xl tabular-nums sm:text-7xl">{days}</p><p className={`pb-1 text-right font-bold ${soon ? 'text-signal' : 'text-ash'}`}>{days === 0 ? 'Expires today' : days <= 7 ? 'Renew it now' : soon ? 'Reminder shown' : 'Nothing to do yet'}</p></div>
      <label className="mt-4 block text-sm">Days until your travel card expires<input type="range" min={0} max={60} value={days} onChange={(e) => setDays(Number(e.target.value))} className="mt-3 block w-full accent-red" /></label>
    </div>
  );
}

export function ShareDemo() {
  const [views, setViews] = useState(0), max = 3, closed = views >= max;
  return (
    <div>
      <p className="flex items-center gap-2 overflow-hidden border-2 border-current px-3 py-2.5 font-semibold"><span className={`truncate ${closed ? 'line-through opacity-60' : ''}`}>passvault/s/wifi-password</span></p>
      <div className="my-4 flex gap-2" aria-hidden="true">{Array.from({ length: max }, (_, i) => <span key={i} className={`h-3 flex-1 border-2 border-current ${i < views ? 'bg-current' : ''}`} />)}</div>
      <div className="flex items-center justify-between gap-3"><p role="status">{closed ? 'Closed for good' : `Opened ${views} of ${max} times`}</p><button className="btn btn-paper btn-small" onClick={() => setViews(closed ? 0 : views + 1)}>{closed ? 'Start again' : 'Open link'}</button></div>
    </div>
  );
}

export function DeviceDemo() {
  const [note, setNote] = useState('Seat 14C, window'), [there, setThere] = useState(note), [moving, setMoving] = useState(false);
  useEffect(() => { if (note === there) return; setMoving(true); const t = setTimeout(() => { setThere(note); setMoving(false); }, 700); return () => clearTimeout(t); }, [note, there]);
  return (
    <div className="grid items-center gap-4 sm:grid-cols-[1.4fr_1fr]">
      <label className="block border-2 border-paper p-4"><span className="flex items-center gap-2 text-sm font-semibold"><Glyph name="laptop" size={18} />Your laptop</span><input value={note} maxLength={40} onChange={(e) => setNote(e.target.value)} className="title mt-4 w-full border-b-2 border-rule bg-transparent py-2 text-xl focus:border-red focus:outline-none" /></label>
      <div className="border-2 border-paper p-4"><p className="flex items-center gap-2 text-sm font-semibold"><Glyph name="phone" size={18} />Your phone</p><p className="title mt-4 min-h-[3rem] break-words py-2 text-xl" aria-live="polite">{moving ? <span className="halftone block h-6 w-full text-ash" aria-label="Syncing" /> : there || '…'}</p></div>
    </div>
  );
}

export function RestoreDemo() {
  const start = ['Passport', 'Gym pass', 'Home Wi-Fi'];
  const [items, setItems] = useState(start);
  return (
    <div>
      <ul className="min-h-[9.25rem] border-t border-rule">{items.map((i) => <li key={i} className="flex items-center justify-between border-b border-rule"><span className="font-semibold">{i}</span><button className="icon-btn" aria-label={`Delete ${i}`} onClick={() => setItems(items.filter((x) => x !== i))}><Glyph name="close" size={18} /></button></li>)}{!items.length && <li className="py-3 text-ash">Everything is gone. Or is it?</li>}</ul>
      <button className="btn btn-paper btn-small mt-4" onClick={() => setItems(start)} disabled={items.length === 3}>{items.length === 3 ? <><Glyph name="check" size={18} />Backed up</> : <><Glyph name="undo" size={18} />Restore yesterday's backup</>}</button>
    </div>
  );
}
export const DEMOS: Record<string, () => import("react").JSX.Element> = { 'secure-storage': SealDemo, 'qr-scan': QrDemo, 'multi-device': DeviceDemo, alerts: ExpiryDemo, sync: RestoreDemo, sharing: ShareDemo };
