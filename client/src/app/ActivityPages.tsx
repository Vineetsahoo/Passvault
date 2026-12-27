import { Glyph } from '../icons.tsx';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { LINK, passwordHealth } from '../lib/alerts.ts';
import { api, message } from '../lib/api.ts';
import { download, toCsv } from '../lib/csv.ts';
import { formatDate, formatTime, plural, today } from '../lib/dates.ts';
import { timesLeaked } from '../lib/passwords.ts';
import { useVault } from '../lib/store.tsx';
import type { HistoryEvent, Item } from '../lib/types.ts';
import { Empty } from '../ui.tsx';

export function Notifications() {
  const { alerts, unread, prefs, savePrefs, toast } = useVault();
  const [group, setGroup] = useState('all');
  const shown = alerts.filter((a) => group === 'all' || (group === 'unread' ? !prefs.read.includes(a.id) : a.group === group));
  const live = new Set(alerts.map((a) => a.id));
  // Only alerts that still exist are remembered, so the list never grows without end.
  const mark = (ids: string[]) => savePrefs({ read: [...new Set([...prefs.read.filter((id) => live.has(id)), ...ids])] }).catch((e) => toast(message(e), true));
  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4"><h1 className="display text-6xl sm:text-7xl">Notifications</h1>
        <div className="flex gap-3"><select aria-label="Filter" className="field w-auto" value={group} onChange={(e) => setGroup(e.target.value)}><option value="all">All</option><option value="unread">Unread</option><option value="expiry">Expiry dates</option><option value="security">Security</option><option value="sign-in">Sign-ins and links</option></select>
          {unread.length > 0 && <button className="btn btn-line" onClick={() => mark(unread.map((a) => a.id))}>Mark all read</button>}</div></div>
      {!shown.length ? <Empty icon="notifications" title="You're up to date">We'll tell you here when something is about to expire, a password needs changing, or someone signs in.</Empty> : (
        <ul className="border-t border-rule">{shown.map((a) => {
          const isUnread = !prefs.read.includes(a.id);
          return <li key={a.id} className="flex items-center gap-3 border-b border-rule py-1">
            <Link to={a.to} onClick={() => isUnread && mark([a.id])} className="flex min-h-16 min-w-0 flex-1 items-center gap-4 px-2 py-2 hover:bg-coal">
              <span className={`h-3 w-3 shrink-0 ${isUnread ? 'bg-red' : 'border border-rule'}`} aria-label={isUnread ? 'Unread' : 'Read'} role="img" />
              <span className="min-w-0"><span className={`block ${isUnread ? 'font-bold' : ''}`}>{a.title}</span><span className={`block text-sm ${a.urgent ? 'text-signal' : 'text-ash'}`}>{a.body}</span></span>
            </Link>
          </li>;
        })}</ul>
      )}
    </>
  );
}

const Problem = ({ title, why, items, note }: { title: string; why: string; items: Item[]; note?: (i: Item) => string }) => (
  <section className="border-t border-rule py-6"><h2 className="display text-3xl">{title}: {items.length}</h2><p className="mt-1 text-ash">{why}</p>
    {items.length > 0 && <ul className="mt-3">{items.map((i) => <li key={i.id}><Link to={`${LINK[i.kind]}?open=${i.id}`} className="flex min-h-11 items-center justify-between gap-4 px-2 hover:bg-coal"><span className="truncate font-semibold">{i.data.title}</span><span className="shrink-0 text-sm text-ash">{note?.(i) ?? 'Fix'}</span></Link></li>)}</ul>}
  </section>
);
export function Monitoring() {
  const { items } = useVault();
  const { passwords, weak, reused, old, score } = passwordHealth(items);
  const [leaks, setLeaks] = useState<Map<string, number> | null>(null), [progress, setProgress] = useState(''), [error, setError] = useState('');
  const check = async () => {
    setError('');
    const found = new Map<string, number>();
    try {
      for (const [n, item] of passwords.entries()) { setProgress(`Checking ${n + 1} of ${passwords.length}…`); const times = await timesLeaked(item.data.password!); if (times) found.set(item.id, times); }
      setLeaks(found);
    } catch (e) { setError(message(e)); }
    setProgress('');
  };
  return (
    <>
      <h1 className="display mb-6 text-6xl sm:text-7xl">Security check</h1>
      {score === null ? <Empty icon="monitoring" title="Nothing to check yet" action={<Link to="/dashboard/passwords?new=1" className="btn btn-red">Add a password</Link>}>Add a password and this page will look for weak, reused and leaked ones.</Empty> : (
        <>
          <div className="mb-8 grid gap-6 border-2 border-paper p-5 sm:grid-cols-[auto_1fr] sm:items-center sm:p-7">
            <p className="display text-6xl sm:text-7xl">{score}%</p>
            <div><p className="font-semibold">of your {plural(passwords.length, 'password')} {passwords.length === 1 ? 'is' : 'are'} strong enough and used only once.</p><div className="mt-3 h-3 bg-red" role="presentation"><div className="h-full bg-paper" style={{ width: `${score}%` }} /></div></div>
          </div>
          <Problem title="Weak" why="Short or easy to guess." items={weak} />
          <Problem title="Reused" why="If one site leaks, every account with the same password is at risk." items={reused} />
          <section className="border-t border-rule py-6"><h2 className="display text-3xl">Leaked{leaks ? `: ${leaks.size}` : ''}</h2>
            <p className="mt-1 max-w-2xl text-ash">Compares your passwords with Have I Been Pwned, a public list of leaked passwords. Only five characters of a scrambled version are sent, so your passwords stay private.</p>
            <button className="btn btn-red btn-small mt-4" disabled={Boolean(progress)} onClick={check}>{progress || (leaks ? 'Check again' : 'Check for leaks')}</button>
            {error && <p role="alert" className="mt-3 text-signal">{error}</p>}
            {leaks && (leaks.size === 0 ? <p className="mt-4 font-semibold">None of your passwords are on the list.</p> : <ul className="mt-3">{passwords.filter((p) => leaks.has(p.id)).map((i) => <li key={i.id}><Link to={`/dashboard/passwords?open=${i.id}`} className="flex min-h-11 items-center justify-between gap-4 px-2 hover:bg-coal"><span className="truncate font-semibold">{i.data.title}</span><span className="shrink-0 text-sm text-signal">Seen {leaks.get(i.id)!.toLocaleString()} times</span></Link></li>)}</ul>)}
          </section>
          <Problem title="Older than a year" why="Not a problem by itself. Change these first if the site has had a leak." items={old} note={(i) => `Set ${formatDate(i.data.changedAt ?? i.createdAt)}`} />
        </>
      )}
    </>
  );
}

const EVENT: Record<string, [string, string]> = {
  'account.created': ['Account created', 'account'], signin: ['Signed in', 'sign-in'], 'signin.failed': ['Failed sign-in', 'sign-in'], 'account.recovered': ['Account recovered', 'sign-in'], 'device.linked': ['Device linked by QR code', 'sign-in'], 'device.removed': ['Device signed out', 'sign-in'],
  'password.changed': ['Master password changed', 'account'], 'recovery.renewed': ['New recovery code made', 'account'], 'twostep.on': ['Two-step sign-in turned on', 'account'], 'twostep.off': ['Two-step sign-in turned off', 'account'],
  'item.added': ['Added a', 'vault'], 'item.changed': ['Changed a', 'vault'], 'item.deleted': ['Deleted a', 'vault'], 'items.imported': ['Imported', 'vault'],
  'backup.created': ['Backup saved', 'backup'], 'backup.restored': ['Backup restored', 'backup'], 'share.created': ['Share link created', 'share'], 'share.opened': ['Share link opened', 'share'], 'share.removed': ['Share link removed', 'share'],
};
export const eventText = (e: HistoryEvent) => { const name = EVENT[e.type]?.[0] ?? e.type; return e.type.startsWith('item') ? `${name} ${e.detail ?? 'item'}` : e.type === 'device.removed' || e.type === 'backup.restored' ? `${name}: ${e.detail}` : name; };
export function History() {
  const { events, toast } = useVault();
  const [older, setOlder] = useState<HistoryEvent[]>([]), [done, setDone] = useState(false), [group, setGroup] = useState('');
  const all = [...events, ...older.filter((o) => !events.some((e) => e.id === o.id))];
  const shown = all.filter((e) => !group || EVENT[e.type]?.[1] === group);
  const more = async () => { try { const r = await api<{ events: HistoryEvent[] }>('GET', `/account/history?before=${all.at(-1)!.id}`); setOlder([...older, ...r.events]); setDone(r.events.length < 100); } catch (e) { toast(message(e), true); } };
  const days = new Map<string, HistoryEvent[]>();
  for (const e of shown) days.set(formatDate(e.at), [...(days.get(formatDate(e.at)) ?? []), e]);
  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4"><h1 className="display text-6xl sm:text-7xl">History</h1>
        <div className="flex gap-3"><select aria-label="Filter" className="field w-auto" value={group} onChange={(e) => setGroup(e.target.value)}><option value="">Everything</option><option value="sign-in">Sign-ins</option><option value="vault">Vault changes</option><option value="share">Sharing</option><option value="backup">Backups</option><option value="account">Account</option></select>
          <button className="btn btn-line" onClick={() => download(`passvault-history-${today()}.csv`, toCsv(shown.map((e) => ({ time: e.at, event: eventText(e), device: e.device })), ['time', 'event', 'device']), 'text/csv')}><Glyph name="download" size={18} />Export</button></div></div>
      {!shown.length ? <Empty icon="history" title="Nothing here">No events of this type yet.</Empty> : [...days].map(([day, list]) => (
        <section key={day} className="mb-6"><h2 className="mb-1 font-bold">{day}</h2><ul className="border-t border-rule">{list.map((e) => <li key={e.id} className="flex flex-wrap justify-between gap-x-4 border-b border-rule px-2 py-3"><span className={['signin.failed', 'account.recovered'].includes(e.type) ? 'font-semibold text-signal' : 'font-semibold'}>{eventText(e)}</span><span className="text-sm leading-7 text-ash">{e.device}, {formatTime(e.at)}</span></li>)}</ul></section>
      ))}
      {!done && all.length >= 100 && <button className="btn btn-line" onClick={more}>Show older</button>}
    </>
  );
}
