import { Glyph, Tile, type TileName } from '../icons.tsx';
import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import StaggeredMenu, { type MenuLink } from './StaggeredMenu.tsx';
import { hasSession } from '../lib/store.tsx';
import { Logo } from '../ui.tsx';
import { FEATURES } from './content.ts';
import { LOOKS } from './Posters.tsx';
import { ScrollTrigger } from './Motion.tsx';

const PAGES: MenuLink[] = [{ to: '/features', name: 'Features' }, { to: '/how-it-works', name: 'How it works' }, { to: '/scan', name: 'Scan a code' }, { to: '/faq', name: 'Questions' }, { to: '/about', name: 'About' }, { to: '/download', name: 'Get the app' }, { to: '/contact', name: 'Contact' }];
const PRODUCT = FEATURES.map((f): [string, string, string] => [`/features/${f.slug}`, f.name, f.short]);
const ICON: Record<string, TileName> = { ...Object.fromEntries(FEATURES.map((f) => [`/features/${f.slug}`, LOOKS[f.slug].icon])) };

function Dropdown({ name, links, more }: { name: string; links: [string, string, string][]; more: [string, string][] }) {
  const [open, setOpen] = useState(false), ref = useRef<HTMLDivElement>(null), { pathname } = useLocation();
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const shut = (e: Event) => { if (e instanceof KeyboardEvent ? e.key === 'Escape' : !ref.current?.contains(e.target as Node)) setOpen(false); };
    addEventListener('pointerdown', shut); addEventListener('keydown', shut);
    return () => { removeEventListener('pointerdown', shut); removeEventListener('keydown', shut); };
  }, [open]);
  return (
    <div ref={ref} onBlur={(e) => { if (e.relatedTarget && !ref.current?.contains(e.relatedTarget)) setOpen(false); }}>
      <button className="flex min-h-11 items-center gap-1.5 px-3 font-semibold hover:text-signal" aria-expanded={open} onClick={() => setOpen(!open)}>{name}<Glyph name="down" size={14} className={`transition-transform ${open ? 'rotate-180' : ''}`} /></button>
      {open && <div className="drop grain on-paper !absolute left-0 right-0 top-full border-b-4 border-red bg-paper text-ink"><div className="page py-6"><ul className="grid grid-cols-3 gap-x-6">{links.map(([to, title, text]) => <li key={to}><Link to={to} className="group flex items-center gap-4 py-3"><Tile name={ICON[to]} className="h-14 w-14" /><span><span className="display block text-3xl group-hover:text-red">{title}</span><span className="font-serif text-lg leading-tight text-lead">{text}</span></span></Link></li>)}</ul><ul className="mt-5 flex flex-wrap gap-x-8 border-t-2 border-ink pt-3">{more.map(([to, title]) => <li key={to}><Link to={to} className="link flex min-h-11 items-center font-semibold">{title}</Link></li>)}</ul></div></div>}
    </div>
  );
}

function Navbar() {
  const session = hasSession(), line = useRef<HTMLSpanElement>(null), { pathname } = useLocation();
  /* A thin line under the bar shows how far down the page you are. */
  useEffect(() => {
    const draw = () => { const max = document.documentElement.scrollHeight - innerHeight; if (line.current) line.current.style.transform = `scaleX(${max > 0 ? Math.min(1, scrollY / max) : 0})`; };
    draw(); addEventListener('scroll', draw, { passive: true }); addEventListener('resize', draw);
    return () => { removeEventListener('scroll', draw); removeEventListener('resize', draw); };
  }, [pathname]);
  const flat = ({ isActive }: { isActive: boolean }) => `under flex min-h-11 items-center px-3 font-semibold ${isActive ? 'here' : ''}`;
  return (
    <header className="sticky top-0 z-40 border-b border-rule bg-ink">
      <div className="page flex h-16 items-center justify-between gap-4">
        <Link to="/" aria-label="PassVault home"><Logo /></Link>
        <nav aria-label="Main" className="hidden flex-1 items-center gap-5 pl-10 lg:flex xl:pl-14">
          <Dropdown name="Product" links={PRODUCT} more={[['/features', 'All features'], ['/faq', 'Questions'], ['/download', 'Get the app'], ['/about', 'About'], ['/contact', 'Contact']]} />
          <NavLink className={flat} to="/how-it-works">How it works</NavLink>
          <NavLink className={flat} to="/scan">Scan a code</NavLink>
        </nav>
        <div className="flex items-center gap-2 lg:gap-6">
          {session ? <Link className="btn btn-red btn-small" to="/dashboard">Open vault</Link> : <><Link className="under hidden min-h-11 items-center px-3 font-semibold lg:flex" to="/signin">Sign in</Link><Link className="btn btn-red btn-small whitespace-nowrap max-[359px]:hidden" to="/signup">Create vault</Link></>}
          <StaggeredMenu links={PAGES} session={session} tiles={PRODUCT.map(([to, name]) => ({ to, name, icon: ICON[to] }))} />
        </div>
      </div>
      <span ref={line} aria-hidden="true" className="absolute inset-x-0 -bottom-px h-0.5 origin-left scale-x-0 bg-red" />
    </header>
  );
}

const FOOT: [string, [string, string][]][] = [
  ['Product', [['/features', 'All features'], ...PRODUCT.map(([to, n]): [string, string] => [to, n])]],
  ['Learn', [['/how-it-works', 'How it works'], ['/faq', 'Questions'], ['/scan', 'Scan any code'], ['/download', 'Get the app']]],
  ['Company', [['/about', 'About'], ['/contact', 'Contact'], ['https://github.com/Vineetsahoo/Passvault', 'GitHub']]],
  ['Legal', [['/terms', 'Terms'], ['/privacy', 'Privacy'], ['/cookies', 'Cookies'], ['/security', 'Security']]],
];
const Footer = () => (
  <footer className="grain overflow-hidden bg-red text-paper">
    <div className="page grid grid-cols-2 gap-x-6 gap-y-10 pb-12 pt-14 md:grid-cols-4">
      {FOOT.map(([title, links]) => <div key={title}><h2 className="display mb-3 text-4xl">{title}</h2><ul>{links.map(([to, name]) => <li key={to}>{to.startsWith('http') ? <a className="inline-flex min-h-10 items-center hover:underline" href={to} target="_blank" rel="noreferrer">{name}</a> : <Link className="inline-flex min-h-10 items-center hover:underline" to={to}>{name}</Link>}</li>)}</ul></div>)}
    </div>
    <p className="display select-none whitespace-nowrap text-center text-[23.800vw] leading-[0.74]" aria-hidden="true">PassVault</p>
    <div className="relative bg-ink py-5"><p className="page text-sm text-ash">© {new Date().getFullYear()} PassVault. Encrypted on your device.</p></div>
  </footer>
);

function CookieNotice() {
  const [open, setOpen] = useState(() => { try { return !localStorage.getItem('pv_cookie_notice'); } catch { return false; } });
  if (!open) return null;
  return (
    <aside aria-label="Cookies" className="fixed inset-x-0 bottom-0 z-40 border-t-2 border-ink bg-paper text-ink sm:inset-x-auto sm:bottom-5 sm:right-5 sm:max-w-sm sm:border-2">
      <div className="flex items-center gap-4 p-4 sm:block sm:p-5"><p className="flex-1 text-sm sm:text-base">We use one cookie, to keep you signed in. No ads, no tracking. <Link className="link font-semibold" to="/cookies">Cookie policy</Link></p>
        <button className="btn btn-ink btn-small sm:mt-4" onClick={() => { try { localStorage.setItem('pv_cookie_notice', '1'); } catch { /* shown again next time */ } setOpen(false); }}>Got it</button></div>
    </aside>
  );
}

export default function SiteLayout() {
  const { pathname } = useLocation(), first = useRef(pathname), moved = useRef(false);
  if (pathname !== first.current) moved.current = true;
  useEffect(() => { scrollTo(0, 0); const t = setTimeout(() => ScrollTrigger.refresh(), 400); return () => clearTimeout(t); }, [pathname]);
  return (
    <>
      <a href="#content" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-paper focus:p-3 focus:text-ink">Skip to content</a>
      <Navbar /><main id="content" className="overflow-x-clip"><Outlet /></main><Footer /><CookieNotice />
      {/* Two sheets lift off the new page. Never on the first load, where it would only be in the way. */}
      {moved.current && <div key={pathname} aria-hidden="true" className="curtain"><span /><span /></div>}
    </>
  );
}
