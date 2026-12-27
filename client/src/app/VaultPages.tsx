import { Glyph } from '../icons.tsx';
import { useEffect, useState, type ReactNode } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api, message } from '../lib/api.ts';
import { download, parseCsv, toCsv } from '../lib/csv.ts';
import type { Sealed } from '../lib/crypto.ts';
import { ago, daysUntil, expiryText, formatDate, plural, today } from '../lib/dates.ts';
import { strength } from '../lib/passwords.ts';
import { useVault } from '../lib/store.tsx';
import type { Item, Kind } from '../lib/types.ts';
import { PassCard } from '../PassCard.tsx';
import { Confirm, Empty, Modal } from '../ui.tsx';
import { matches, NOUN, toPass } from './fields.ts';
import { CopyButton, ItemDialog, ItemForm } from './ItemDialog.tsx';

const EMPTY: Record<Kind, [string, string]> = {
  password: ['No passwords yet', 'Add one, or import a CSV file from Chrome, Edge or Firefox.'],
  pass: ['No passes yet', 'Add a ticket, membership or loyalty card. Scan its QR code or barcode with your camera.'],
  document: ['No documents yet', 'Keep your passport, licence and warranties here, with their expiry dates.'],
  transaction: ['No transactions yet', 'Note what you spend on tickets, renewals and memberships.'],
};
const Expiry = ({ date }: { date?: string }) => (date ? <span className={`text-sm font-semibold ${daysUntil(date) <= 7 ? 'text-signal' : 'text-ash'}`}>{expiryText(date)}</span> : null);

/** Search, filter, sort and add: shared by every kind of item. */
function Collection({ kind, title, groupBy, tools, summary, children }: { kind: Kind; title: string; groupBy: string; tools?: ReactNode; summary?: (items: Item[]) => ReactNode; children: (items: Item[], open: (item: Item) => void) => ReactNode }) {
  const { items } = useVault();
  const [params, setParams] = useSearchParams();
  const [query, setQuery] = useState(''), [group, setGroup] = useState(''), [sort, setSort] = useState('new');
  const all = items.filter((i) => i.kind === kind);
  const groups = [...new Set(all.map((i) => i.data[groupBy]).filter(Boolean))].sort() as string[];
  const shown = all.filter((i) => (!group || i.data[groupBy] === group) && (!query || matches(i, query)))
    .sort((a, b) => Number(b.data.pinned === '1') - Number(a.data.pinned === '1') || (sort === 'name' ? a.data.title.localeCompare(b.data.title) : sort === 'expiry' ? (a.data.expiresOn || '9999').localeCompare(b.data.expiresOn || '9999') : (b.data.date ?? b.createdAt).localeCompare(a.data.date ?? a.createdAt)));
  const active = items.find((i) => i.id === params.get('open')), adding = params.has('new');
  const close = () => setParams({}, { replace: true });
  const addButton = <button className="btn btn-red" onClick={() => setParams({ new: '1' })}><Glyph name="plus" size={20} />Add {NOUN[kind]}</button>;
  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4"><h1 className="display text-6xl sm:text-7xl">{title}</h1><div className="flex flex-wrap gap-3">{tools}{all.length > 0 && addButton}</div></div>
      {all.length === 0 ? <Empty icon={kind} title={EMPTY[kind][0]} action={addButton}>{EMPTY[kind][1]}</Empty> : (
        <>
          {summary?.(all)}
          <div className="mb-5 grid gap-3 sm:grid-cols-[1fr_auto_auto]">
            <input type="search" className="field" placeholder={`Search ${title.toLowerCase()}`} aria-label={`Search ${title.toLowerCase()}`} value={query} onChange={(e) => setQuery(e.target.value)} />
            <div className="grid grid-cols-2 gap-3 sm:contents">
              <select className="field" aria-label="Filter" value={group} onChange={(e) => setGroup(e.target.value)}><option value="">All types</option>{groups.map((g) => <option key={g}>{g}</option>)}</select>
              <select className="field" aria-label="Sort" value={sort} onChange={(e) => setSort(e.target.value)}><option value="new">Newest first</option><option value="name">By name</option>{kind !== 'transaction' && <option value="expiry">Expiring first</option>}</select>
            </div>
          </div>
          {shown.length ? children(shown, (i) => setParams({ open: i.id })) : <Empty title="Nothing matches">Try a different word, or clear the filter.</Empty>}
        </>
      )}
      {adding && <Modal title={`Add a ${NOUN[kind]}`} onClose={close}><ItemForm kind={kind} onDone={close} /></Modal>}
      {active && <ItemDialog key={active.id} item={active} onClose={close} />}
    </>
  );
}

const List = ({ items, open, right, sub, quick }: { items: Item[]; open: (i: Item) => void; right: (i: Item) => ReactNode; sub: (i: Item) => string; quick?: (i: Item) => ReactNode }) => (
  <ul className="border-t border-rule">
    {items.map((i) => (
      <li key={i.id} className="flex items-center border-b border-rule hover:bg-coal"><button onClick={() => open(i)} className="flex min-h-[4.5rem] min-w-0 flex-1 items-center gap-4 px-2 py-3 text-left">
        <span className={`display grid h-12 w-12 shrink-0 place-items-center text-3xl leading-none ${i.data.pinned === '1' ? 'bg-red text-paper' : 'bg-paper text-ink'}`} aria-hidden="true">{i.data.title[0].toUpperCase()}</span>
        <span className="min-w-0 flex-1"><span className="block truncate font-bold">{i.data.title}</span><span className="block truncate text-sm text-ash">{sub(i)}</span></span>
        {i.data.pinned === '1' && <span className="sr-only">Pinned</span>}
        <span className="shrink-0 text-right">{right(i)}</span>
      </button>{quick?.(i)}</li>
    ))}
  </ul>
);

function ImportExport() {
  const vault = useVault();
  const passwords = vault.items.filter((i) => i.kind === 'password');
  const read = async (file?: File) => {
    if (!file) return;
    try {
      const known = new Set(passwords.map((p) => `${p.data.url}|${p.data.username}|${p.data.password}`));
      const list = parseCsv(await file.text()).map((r) => {
        const url = r.url ?? r.login_uri ?? '';
        let host = ''; try { host = new URL(url).hostname.replace(/^www\./, ''); } catch { /* not a web address */ }
        return { title: (r.name || r.title || host || 'Imported').slice(0, 300), url, username: r.username ?? r.login_username ?? '', password: r.password ?? r.login_password ?? '', notes: r.note ?? r.notes ?? '', totp: r.totp ?? r.login_totp ?? r.otpauth ?? '', category: 'Account', changedAt: new Date().toISOString() };
      }).filter((d) => d.password && !known.has(`${d.url}|${d.username}|${d.password}`));
      if (!list.length) return vault.toast('No new passwords found in that file. It needs a column named "password".', true);
      for (let i = 0; i < list.length; i += 200) await vault.add(list.slice(i, i + 200).map((data) => ({ kind: 'password', data })));
      vault.toast(`${plural(list.length, 'password')} imported. Delete the CSV file now, because it is not encrypted.`);
    } catch (error) { vault.toast(message(error), true); }
  };
  return (
    <>
      <label className="btn btn-line cursor-pointer focus-within:outline focus-within:outline-2"><Glyph name="upload" size={18} />Import<input type="file" accept=".csv,text/csv" className="sr-only" onChange={(e) => { read(e.target.files?.[0]); e.target.value = ''; }} /></label>
      {passwords.length > 0 && <Confirm className="btn btn-line" question="Export passwords without encryption?" action="Download CSV" onConfirm={async () => download(`passvault-passwords-${today()}.csv`, toCsv(passwords.map((p) => ({ name: p.data.title, ...p.data })), ['name', 'url', 'username', 'password', 'totp', 'notes']), 'text/csv')}><Glyph name="download" size={18} />Export</Confirm>}
    </>
  );
}

export const Passwords = () => (
  <Collection kind="password" title="Passwords" groupBy="category" tools={<ImportExport />}>
    {(items, open) => <List items={items} open={open} quick={(i) => <span className="flex shrink-0">{i.data.username && <span className="hidden sm:block"><CopyButton value={i.data.username} what={`username for ${i.data.title}`} /></span>}{i.data.password && <CopyButton value={i.data.password} what={`password for ${i.data.title}`} secret />}</span>} sub={(i) => i.data.username || i.data.url?.replace(/^https?:\/\//, '') || i.data.category || ''} right={(i) => strength(i.data.password ?? '') <= 1 ? <span className="text-sm font-semibold text-signal">Weak</span> : <Expiry date={i.data.expiresOn} />} />}
  </Collection>
);
export const Passes = () => (
  <Collection kind="pass" title="Passes" groupBy="type">
    {(items, open) => <ul className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">{items.map((i) => <li key={i.id}><button onClick={() => open(i)} className="block w-full text-left transition-transform duration-200 hover:-translate-y-1.5" aria-label={`Open ${i.data.title}`}><PassCard pass={toPass(i)} className="[&_dl>div:nth-child(n+2)]:hidden sm:[&_dl>div:nth-child(2)]:block" /></button><div className="mt-2"><Expiry date={i.data.expiresOn} /></div></li>)}</ul>}
  </Collection>
);
export const Documents = () => (
  <Collection kind="document" title="Documents" groupBy="type">
    {(items, open) => <List items={items} open={open} sub={(i) => [i.data.type, i.fileSize ? 'file attached' : ''].filter(Boolean).join(', ')} right={(i) => <Expiry date={i.data.expiresOn} />} />}
  </Collection>
);

const money = (n: number) => n.toLocaleString('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2, minimumFractionDigits: Number.isInteger(n) ? 0 : 2 });
export function Transactions() {
  const { items } = useVault();
  const all = items.filter((i) => i.kind === 'transaction');
  return (
    <Collection kind="transaction" title="Transactions" groupBy="category"
      tools={all.length > 0 && <button className="btn btn-line" onClick={() => download(`passvault-transactions-${today()}.csv`, toCsv(all.map((i) => i.data), ['date', 'title', 'direction', 'amount', 'category', 'notes']), 'text/csv')}><Glyph name="download" size={18} />Export</button>}
      summary={(list) => {
        const sum = (d: string) => list.filter((i) => i.data.direction === d).reduce((n, i) => n + Number(i.data.amount), 0);
        const [spent, got] = [sum('Spent'), sum('Received')];
        return <dl className="mb-6 grid grid-cols-3 border border-rule">{[['Spent', spent], ['Received', got], ['Balance', got - spent]].map(([k, v]) => <div key={k} className="min-w-0 border-l border-rule p-3 first:border-0 sm:p-5"><dt className="text-sm text-ash">{k}</dt><dd className="title break-words text-[0.95rem] sm:text-2xl">{money(v as number)}</dd></div>)}</dl>;
      }}>
      {(list, open) => <List items={list} open={open} sub={(i) => `${i.data.category}, ${formatDate(i.data.date!)}`} right={(i) => <span className="font-bold tabular-nums">{i.data.direction === 'Spent' ? '−' : '+'}{money(Number(i.data.amount))}</span>} />}
    </Collection>
  );
}

type Share = { id: string; label: Sealed; views: number; maxViews: number; expiresAt: string; createdAt: string };
export function Sharing() {
  const vault = useVault();
  const [shares, setShares] = useState<(Share & { title: string })[] | null>(null), [error, setError] = useState('');
  const load = async () => { try { const r = await api<{ shares: Share[] }>('GET', '/vault/shares'); setShares(await Promise.all(r.shares.map(async (s) => ({ ...s, title: await vault.openLabel(s.label) })))); } catch (e) { setError(message(e)); } };
  useEffect(() => { load(); }, []);
  const state = (s: Share) => Date.parse(s.expiresAt) < Date.now() ? 'Expired' : s.views >= s.maxViews ? 'Used up' : 'Open';
  return (
    <>
      <h1 className="display mb-2 text-6xl sm:text-7xl">Sharing</h1>
      <p className="mb-6 max-w-2xl text-ash">Open any password, pass or document and choose Share to make a link that closes by itself. The key is part of the link, so we can't read what you share.</p>
      {error ? <p role="alert" className="text-signal">{error}</p> : !shares ? <p>Loading…</p> : !shares.length ? <Empty icon="sharing" title="No links yet" action={<Link className="btn btn-red" to="/dashboard/passes">Choose a pass to share</Link>}>Links you create are listed here, with how often each was opened.</Empty> : (
        <ul className="border-t border-rule">{shares.map((s) => (
          <li key={s.id} className="flex flex-wrap items-center justify-between gap-4 border-b border-rule py-4">
            <div><p className="font-bold">{s.title}</p><p className="text-sm text-ash">Opened {s.views} of {plural(s.maxViews, 'time')}. {state(s) === 'Open' ? `Closes ${formatDate(s.expiresAt)}` : `Made ${ago(s.createdAt)}`}.</p></div>
            <div className="flex items-center gap-4"><span className={`font-semibold ${state(s) === 'Open' ? '' : 'text-ash'}`}>{state(s)}</span><Confirm question={`Remove the link to ${s.title}?`} action="Remove link" onConfirm={async () => { await api('DELETE', `/vault/shares/${s.id}`); await load(); vault.toast('Link removed'); }}>Remove</Confirm></div>
          </li>))}</ul>
      )}
    </>
  );
}
