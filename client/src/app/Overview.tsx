import Keeper from '../site/Keeper.tsx';
import { Tile } from '../icons.tsx';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { LINK, passwordHealth } from '../lib/alerts.ts';
import { daysUntil, expiryText, formatTime } from '../lib/dates.ts';
import { useVault } from '../lib/store.tsx';
import type { Kind } from '../lib/types.ts';
import { PassCard } from '../PassCard.tsx';
import { eventText } from './ActivityPages.tsx';
import { toPass } from './fields.ts';

const KINDS: [Kind, string][] = [['password', 'Passwords'], ['pass', 'Passes'], ['document', 'Documents']];
const Head = ({ title, to, link }: { title: string; to: string; link: string }) => <div className="mb-3 flex items-baseline justify-between gap-4"><h2 className="display text-3xl">{title}</h2><Link className="link shrink-0 text-sm" to={to}>{link}</Link></div>;

/** Counts up once when the page opens. */
function CountUp({ value }: { value: number }) {
  const [shown, setShown] = useState(0), from = useRef(0);
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return setShown(value);
    const start = performance.now(), a = from.current; let raf = 0;
    const step = (t: number) => { const k = Math.min(1, (t - start) / 700), v = Math.round(a + (value - a) * (1 - (1 - k) ** 3)); from.current = v; setShown(v); if (k < 1) raf = requestAnimationFrame(step); };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value]);
  return <span className="display text-6xl tabular-nums sm:text-7xl"><span aria-hidden="true">{shown}</span><span className="sr-only">{value}</span></span>;
}

export default function Overview() {
  const { items, prefs, events, me, unread } = useVault(), urgent = unread.filter((a) => a.urgent);
  const { score, weak, reused } = passwordHealth(items);
  const next = items.filter((i) => i.data.expiresOn && daysUntil(i.data.expiresOn) >= -30).sort((a, b) => a.data.expiresOn!.localeCompare(b.data.expiresOn!)).slice(0, 4);
  const passes = items.filter((i) => i.kind === 'pass').slice(0, 4);
  return (
    <div className="grid gap-10">
      <header className="grain ember-top relative flex min-h-60 items-end overflow-hidden p-5 text-paper sm:min-h-72 sm:p-8">
        <div className="relative z-10 max-w-[62%] sm:max-w-[60%]"><h1 className="display text-6xl sm:text-8xl">Hello{prefs.name && `, ${prefs.name.split(' ')[0]}`}</h1>
          <p className="lead mt-3">{!items.length ? 'Your vault is empty and waiting. Add the first thing you would hate to lose.' : urgent.length ? <>{urgent.length === 1 ? 'One thing needs' : `${urgent.length} things need`} a look. <Link className="link font-semibold" to="/dashboard/notifications">Show me</Link></> : 'All quiet. Nothing needs you today.'}</p></div>
        <Keeper className="absolute -bottom-[34%] right-[-9%] h-[128%] sm:-bottom-[52%] sm:right-[1%] sm:h-[158%]" />
      </header>
      <ul className="stagger grid grid-cols-3 border-l border-t border-rule">
        {KINDS.map(([kind, name]) => { const n = items.filter((i) => i.kind === kind).length; return (
          <li key={kind} className="flex flex-col border-b border-r border-rule">
            <Link to={LINK[kind]} className="flex-1 p-3 hover:bg-coal sm:p-5"><span className="flex items-start justify-between gap-2"><CountUp value={n} /><Tile name={kind} className="h-9 w-9 sm:h-16 sm:w-16" /></span><span className="mt-3 block font-semibold">{name}</span></Link>
            <Link to={`${LINK[kind]}?new=1`} className="border-t border-rule px-4 py-3 text-sm font-semibold hover:bg-red sm:px-5" aria-label={`Add to ${name.toLowerCase()}`}>Add</Link>
          </li>); })}
      </ul>
      {(events.filter((e) => e.type === 'device.linked').length === 0 || items.length < 3) && <ul className="grid gap-4 sm:grid-cols-2">{([['/dashboard/devices', 'devices', 'Put it on your phone', 'Scan one code to open this vault there.'], ['/scan', 'scan', 'Scan a card or ticket', 'Any QR code or barcode, saved in seconds.']] as const).map(([to, icon, title, text]) => <li key={to}><Link to={to} className="flex h-full items-center gap-4 border-2 border-rule p-4 hover:border-paper sm:p-5"><Tile name={icon} className="h-16 w-16" /><span><span className="display block text-3xl">{title}</span><span className="text-ash">{text}</span></span></Link></li>)}</ul>}
      {passes.length > 0 && <section><Head title="Your passes" to="/dashboard/passes" link="See all" /><ul className="stagger grid grid-cols-2 gap-4 md:grid-cols-4">{passes.map((i) => <li key={i.id}><Link to={`/dashboard/passes?open=${i.id}`} className="block transition-transform hover:-translate-y-1.5"><PassCard pass={toPass(i)} className="[&_dl>div:nth-child(n+2)]:hidden" /></Link></li>)}</ul></section>}
      <div className="grid gap-10 md:grid-cols-2">
        <section><Head title="Expiring next" to="/dashboard/notifications" link="Notifications" />
          {next.length ? <ul className="border-t border-rule">{next.map((i) => <li key={i.id} className="border-b border-rule"><Link to={`${LINK[i.kind]}?open=${i.id}`} className="flex min-h-12 items-center justify-between gap-4 px-1 hover:bg-coal"><span className="truncate font-semibold">{i.data.title}</span><span className={`shrink-0 text-sm ${daysUntil(i.data.expiresOn!) <= 7 ? 'text-signal' : 'text-ash'}`}>{expiryText(i.data.expiresOn!)}</span></Link></li>)}</ul> : <p className="border-t border-rule pt-3 text-ash">Nothing with an expiry date yet. Add a date to a pass or document and it shows up here.</p>}</section>
        <section><Head title="Security" to="/dashboard/monitoring" link="Full check" />
          <div className="border-t border-rule pt-3">{score === null ? <p className="text-ash">Add a password to see how strong your vault is.</p> : <p><span className="display mr-3 text-4xl">{score}%</span>{weak.length + reused.length ? `${weak.length} weak, ${reused.length} reused` : 'No weak or reused passwords'}</p>}
            {!me!.twoStep && <p className="mt-3 text-ash">Two-step sign-in is off. <Link className="link text-paper" to="/dashboard/settings">Turn it on</Link></p>}</div></section>
      </div>
      <section><Head title="Recent activity" to="/dashboard/notifications" link="Notifications" /><ul className="border-t border-rule">{events.slice(0, 5).map((e) => <li key={e.id} className="flex flex-wrap justify-between gap-x-4 border-b border-rule px-1 py-2.5"><span className="font-semibold">{eventText(e)}</span><span className="text-sm leading-7 text-ash">{e.device}, {formatTime(e.at)}</span></li>)}</ul></section>
    </div>
  );
}
