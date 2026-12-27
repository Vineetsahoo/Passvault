import { Glyph, Tile } from '../icons.tsx';
import { useEffect, useState } from 'react';
import { Link, Navigate, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { LINK } from '../lib/alerts.ts';
import { ago } from '../lib/dates.ts';
import { useVault } from '../lib/store.tsx';
import { Logo, Modal, Tabs } from '../ui.tsx';
import { Locked } from './AuthPages.tsx';
import { matches } from './fields.ts';

/** Thirteen pages sit under five places. Each place shows its pages as tabs. */
const PLACES = [
  { name: 'Home', icon: 'home', pages: [['/dashboard', 'Overview']] },
  { name: 'Vault', icon: 'pass', pages: [['/dashboard/passwords', 'Passwords'], ['/dashboard/passes', 'Passes'], ['/dashboard/documents', 'Documents'], ['/dashboard/transactions', 'Transactions'], ['/dashboard/sharing', 'Sharing']] },
  { name: 'Activity', icon: 'notifications', pages: [['/dashboard/notifications', 'Notifications'], ['/dashboard/monitoring', 'Security check'], ['/dashboard/history', 'History']] },
  { name: 'Backup', icon: 'backup', pages: [['/dashboard/backup', 'Backups'], ['/dashboard/devices', 'Devices and sync']] },
  { name: 'Account', icon: 'profile', pages: [['/dashboard/user-profile', 'Profile'], ['/dashboard/settings', 'Settings']] },
] as const;

function Finder({ onClose }: { onClose: () => void }) {
  const { items } = useVault(), navigate = useNavigate();
  const [query, setQuery] = useState('');
  const pages = PLACES.flatMap((p) => p.pages.map(([to, name]) => ({ to: to as string, name: name as string, where: p.name as string })));
  const results = [
    ...(query ? items.filter((i) => matches(i, query)).slice(0, 6).map((i) => ({ to: `${LINK[i.kind]}?open=${i.id}`, name: i.data.title, where: i.kind })) : []),
    ...pages.filter((p) => p.name.toLowerCase().includes(query.toLowerCase())),
  ];
  const go = (to: string) => { onClose(); navigate(to); };
  return (
    <Modal title="Find anything" onClose={onClose}>
      <form onSubmit={(e) => { e.preventDefault(); if (results[0]) go(results[0].to); }}><input autoFocus type="search" className="field" placeholder="A pass, a password, a page" aria-label="Search your vault and pages" value={query} onChange={(e) => setQuery(e.target.value)} /></form>
      <ul className="mt-3">{results.map((r) => <li key={r.to}><button className="flex min-h-11 w-full items-center justify-between gap-4 px-2 text-left hover:bg-rule" onClick={() => go(r.to)}><span className="truncate font-semibold">{r.name}</span><span className="text-sm text-ash">{r.where}</span></button></li>)}{!results.length && <li className="py-4 text-ash">Nothing found. Try another word.</li>}</ul>
    </Modal>
  );
}

export default function AppLayout() {
  const vault = useVault(), { pathname, search } = useLocation(), navigate = useNavigate();
  const [finding, setFinding] = useState(false);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && e.key === 'k') { e.preventDefault(); setFinding(true); } };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, []);
  useEffect(() => { scrollTo(0, 0); }, [pathname]);
  /* A tapped notification moves this window instead of reloading it, so the vault stays open. */
  useEffect(() => {
    const go = (e: MessageEvent) => { if (typeof e.data?.go === 'string' && e.data.go.startsWith('/dashboard')) navigate(e.data.go); };
    navigator.serviceWorker?.addEventListener('message', go);
    return () => navigator.serviceWorker?.removeEventListener('message', go);
  }, [navigate]);
  if (vault.status === 'signed-out') return <Navigate to="/signin" replace state={{ from: pathname + search }} />;
  if (vault.status === 'locked') return <Locked />;
  if (vault.status === 'offline') return <main className="grid min-h-dvh place-items-center p-6 text-center"><div><h1 className="title text-2xl">Can't reach PassVault</h1><p className="mb-6 mt-2 text-ash">Check your connection. Your vault is safe.</p><button className="btn btn-red" onClick={vault.retry}>Try again</button></div></main>;
  if (vault.status === 'loading') return <main className="grid min-h-dvh place-items-center"><p role="status" className="flex items-center gap-3"><Glyph name="lock" size={20} />Opening your vault…</p></main>;

  const place = PLACES.find((p) => p.pages.some(([to]) => to === pathname)) ?? PLACES[0];
  const item = 'flex min-h-14 items-center gap-3 px-4 font-semibold transition-colors';
  return (
    <div className="on-dark min-h-dvh lg:grid lg:grid-cols-[15rem_1fr]">
      <a href="#content" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-paper focus:p-3 focus:text-ink">Skip to content</a>
      <aside className="sticky top-0 hidden h-dvh flex-col border-r border-rule lg:flex">
        <Link to="/" className="p-5" aria-label="PassVault home"><Logo /></Link>
        <button className="mx-4 mb-4 flex min-h-11 items-center gap-2 border border-rule px-3 text-ash hover:border-paper hover:text-paper" onClick={() => setFinding(true)}><Glyph name="search" size={18} />Find</button>
        <Link to="/scan" className="mx-4 mb-4 flex min-h-11 items-center gap-2 bg-red px-3 font-semibold hover:bg-paper hover:text-ink"><Glyph name="scan" size={18} />Scan a code</Link>
        <nav aria-label="Main" className="flex-1">{PLACES.map((p) => <NavLink key={p.name} to={p.pages[0][0]} aria-current={p === place ? 'page' : undefined} className={`${item} ${p === place ? 'bg-paper text-ink' : 'hover:bg-coal'}`}><Tile name={p.icon} className="h-9 w-9" />{p.name}{p.name === 'Activity' && vault.unread.length > 0 && <span className="ml-auto bg-red px-1.5 text-xs font-bold leading-5 text-paper">{vault.unread.length}</span>}</NavLink>)}</nav>
        <button className={`${item} hover:bg-coal`} onClick={vault.lock}><Glyph name="lock" size={20} />Lock</button>
        <button className={`${item} mb-3 hover:bg-coal`} onClick={() => vault.signOut().catch(() => vault.toast('Signed out on this device only. We could not reach the server.', true))}><Glyph name="out" size={20} />Sign out</button>
      </aside>
      <header className="flex items-center justify-between border-b border-rule px-5 py-2 lg:hidden">
        <Link to="/" aria-label="PassVault home"><Logo /></Link>
        <div className="-mr-3 flex"><Link to="/scan" className="icon-btn bg-red" aria-label="Scan a code"><Glyph name="scan" size={20} /></Link><button className="icon-btn" aria-label="Find" onClick={() => setFinding(true)}><Glyph name="search" size={20} /></button><button className="icon-btn" aria-label="Lock vault" onClick={vault.lock}><Glyph name="lock" size={20} /></button><button className="icon-btn" aria-label="Sign out" onClick={() => vault.signOut().catch(() => {})}><Glyph name="out" size={20} /></button></div>
      </header>
      <main id="content" className="min-w-0 px-5 pb-28 pt-2 sm:px-8 lg:pb-12">
        <div className="mx-auto max-w-5xl">
          {place.pages.length > 1 && <Tabs label={place.name} tabs={place.pages.map(([to, text]) => ({ to, text, count: text === 'Notifications' ? vault.unread.length : 0 }))} />}
          {vault.offlineSince && <p role="status" className="mt-4 border-l-4 border-paper pl-3"><strong>No connection.</strong> Your passes still open from the copy saved {ago(vault.offlineSince)}. Changes need internet.</p>}
          {vault.syncError && <p role="alert" className="mt-4 border-l-4 border-red pl-3 font-semibold">{vault.syncError} You may be looking at older data.</p>}
          {vault.unreadable > 0 && <p role="alert" className="mt-4 border-l-4 border-red pl-3 font-semibold">{vault.unreadable} item(s) could not be decrypted and are hidden.</p>}
          <div className="pt-8"><Outlet /></div>
        </div>
      </main>
      <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t-2 border-paper bg-ink pb-[env(safe-area-inset-bottom)] lg:hidden">
        {PLACES.map((p) => <NavLink key={p.name} to={p.pages[0][0]} aria-current={p === place ? 'page' : undefined} className={`relative flex min-h-16 flex-col items-center justify-center gap-1 text-xs font-semibold ${p === place ? 'bg-paper text-ink' : ''}`}><Tile name={p.icon} className="h-9 w-9" />{p.name}{p.name === 'Activity' && vault.unread.length > 0 && <span className="absolute right-[22%] top-2 h-2.5 w-2.5 bg-red" aria-label={`${vault.unread.length} unread`} />}</NavLink>)}
      </nav>
      <div aria-live="polite" className="pointer-events-none fixed inset-x-5 bottom-20 z-50 grid justify-items-center gap-2 lg:bottom-6">{vault.toasts.map((t) => <div key={t.id} className={`rise pointer-events-auto flex max-w-md items-center gap-4 px-4 py-3 font-semibold ${t.bad ? 'bg-red text-paper' : 'bg-paper text-ink'}`}><p>{t.text}</p>{t.action && <button className="min-h-8 shrink-0 underline decoration-2 underline-offset-4 hover:text-red" onClick={() => { vault.dismiss(t.id); t.action!.run(); }}>{t.action.label}</button>}</div>)}</div>
      {finding && <Finder onClose={() => setFinding(false)} />}
    </div>
  );
}
