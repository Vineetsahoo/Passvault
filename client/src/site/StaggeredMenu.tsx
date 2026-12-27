import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Glyph, Tile, type TileName } from '../icons.tsx';
import { gsap } from './Motion.tsx';

export type MenuLink = { to: string; name: string };
/** Three sheets slide in one after another, then the links climb into place. A real dialog, so focus stays inside and Escape closes it. */
export default function StaggeredMenu({ links, tiles, session }: { links: MenuLink[]; tiles: { to: string; name: string; icon: TileName }[]; session: boolean }) {
  const box = useRef<HTMLDialogElement>(null), moves = useRef<gsap.core.Timeline>(), [open, setOpen] = useState(false), { pathname } = useLocation();
  const show = () => {
    const el = box.current!, q = gsap.utils.selector(el);
    moves.current?.kill();
    el.showModal(); setOpen(true); document.documentElement.style.overflow = 'hidden';
    const speed = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 1;
    gsap.set(q('.sheet'), { xPercent: 100 });
    moves.current = gsap.timeline()
      .to(q('.sheet'), { xPercent: 0, duration: 0.55 * speed, ease: 'power4.out', stagger: 0.075 * speed })
      .fromTo(q('.climb'), { yPercent: 135, rotation: 7 }, { yPercent: 0, rotation: 0, duration: 0.75 * speed, ease: 'power4.out', stagger: 0.055 * speed }, 0.22 * speed)
      .fromTo(q('.pop'), { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 0.4 * speed, stagger: 0.035 * speed }, 0.5 * speed);
  };
  const hide = () => {
    const el = box.current!;
    if (!el.open) return;
    moves.current?.kill(); setOpen(false); document.documentElement.style.overflow = '';
    moves.current = gsap.timeline({ onComplete: () => el.close() }).to(el.querySelectorAll('.sheet'), { xPercent: 100, duration: matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 0.32, ease: 'power3.in', stagger: { each: 0.04, from: 'end' } });
  };
  useEffect(hide, [pathname]);
  /* Desktop has its own links, so a menu left open closes when the window grows. */
  useEffect(() => { const wide = matchMedia('(min-width: 1024px)'), shut = () => { if (wide.matches) hide(); }; wide.addEventListener('change', shut); return () => wide.removeEventListener('change', shut); }, []);
  useEffect(() => () => { moves.current?.kill(); document.documentElement.style.overflow = ''; }, []);
  const button = 'flex min-h-11 items-center gap-2 px-2 font-semibold hover:text-signal';
  return (
    <>
      <button className={`${button} -mr-2 lg:hidden`} aria-haspopup="dialog" aria-expanded={open} aria-label="Open menu" onClick={show}><span className="hidden sm:inline">Menu</span><Glyph name="menu" /></button>
      <dialog ref={box} aria-label="Menu" onCancel={(e) => { e.preventDefault(); hide(); }} onClick={(e) => { if (e.target === e.currentTarget) hide(); }} className="m-0 h-dvh max-h-none w-screen max-w-none overflow-hidden bg-transparent p-0 text-paper backdrop:bg-ink/60">
        <span className="sheet absolute inset-y-0 right-0 w-full bg-red sm:w-[38rem]" /><span className="sheet absolute inset-y-0 right-0 w-full bg-card sm:w-[36.500rem]" />
        <div className="sheet absolute inset-y-0 right-0 w-full overflow-y-auto bg-ink sm:w-[35rem]"><div className="flex min-h-full flex-col px-5 pb-8 sm:px-10">
          <div className="flex h-16 items-center justify-end"><button className={`${button} -mr-2`} aria-label="Close menu" onClick={hide}><span className="hidden sm:inline">Close</span><Glyph name="close" /></button></div>
          <nav aria-label="All pages" className="my-auto py-4"><ul>{links.map((l) => <li key={l.to} className="overflow-hidden py-[0.06em] text-[clamp(2.6rem,min(12.500vw,8.200svh),4.6rem)]"><Link to={l.to} aria-current={pathname === l.to ? 'page' : undefined} className={`climb display block origin-left transition-colors hover:text-signal ${pathname === l.to ? 'text-signal' : ''}`}>{l.name}</Link></li>)}</ul></nav>
          <ul className="grid grid-cols-6 gap-2 border-t border-rule pt-5">{tiles.map((t) => <li key={t.to} className="pop"><Link to={t.to} aria-label={t.name} title={t.name} className="block"><Tile name={t.icon} className="h-auto w-full" /></Link></li>)}</ul>
          <div className="pop mt-5 grid grid-cols-2 gap-3"><Link className="btn btn-red" to={session ? '/dashboard' : '/signup'}>{session ? 'Open vault' : 'Create vault'}</Link>{session ? <Link className="btn btn-line" to="/scan">Scan</Link> : <Link className="btn btn-line" to="/signin">Sign in</Link>}</div>
        </div></div>
      </dialog>
    </>
  );
}
