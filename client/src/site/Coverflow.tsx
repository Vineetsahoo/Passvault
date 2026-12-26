import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Glyph } from '../icons.tsx';
import type { Feature } from './content.ts';
import { gsap, useGSAP } from './Motion.tsx';
import { Poster } from './Posters.tsx';

/** Drag, use the arrows, or pick a side poster. The one in front opens its page. */
export default function Coverflow({ features }: { features: Feature[] }) {
  const n = features.length, root = useRef<HTMLDivElement>(null), pos = useRef({ v: 0 }), drag = useRef<{ x: number; from: number; last: number; t: number; speed: number; moved: boolean } | null>(null);
  const [front, setFront] = useState(0), navigate = useNavigate();
  const wrap = (d: number) => ((((d + n / 2) % n) + n) % n) - n / 2;
  const { contextSafe } = useGSAP({ scope: root });
  const lay = () => {
    const cards = root.current?.querySelectorAll<HTMLElement>('.flow'); if (!cards) return;
    const w = cards[0].offsetWidth;
    cards.forEach((card, i) => {
      const d = wrap(i - pos.current.v), a = Math.abs(d), s = Math.sign(d);
      card.style.transform = `translateX(${s * (Math.min(a, 1) * w * 0.66 + Math.max(0, a - 1) * w * 0.4)}px) translateZ(${-Math.min(a, 3) * w * 0.34}px) rotateY(${-s * Math.min(a, 1) * 46}deg)`;
      card.style.zIndex = String(100 - Math.round(a * 10)); card.style.opacity = String(gsap.utils.clamp(0, 1, 3.05 - a));
      const art = card.querySelector<HTMLElement>('.poster-art'); if (art) art.style.transform = `translateX(${-d * 9}%)`;
    });
  };
  useGSAP(() => { lay(); addEventListener('resize', lay); return () => removeEventListener('resize', lay); }, { scope: root });
  const go = contextSafe((target: number) => {
    const to = Math.round(target); setFront(((to % n) + n) % n);
    gsap.to(pos.current, { v: to, duration: matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 0.7, ease: 'power3.out', overwrite: true, onUpdate: lay });
  });
  const open = (i: number) => { if (drag.current?.moved) return; const d = wrap(i - pos.current.v); Math.abs(d) < 0.5 ? navigate(`/features/${features[i].slug}`) : go(pos.current.v + d); };
  const f = features[front];
  return (
    <div role="group" aria-roledescription="carousel" aria-label="Features" onKeyDown={(e) => { if (e.key === 'ArrowRight') go(Math.round(pos.current.v) + 1); if (e.key === 'ArrowLeft') go(Math.round(pos.current.v) - 1); }}>
      <div ref={root} className="relative mx-auto h-[calc(min(74vw,25rem)*1.25)] cursor-grab touch-pan-y select-none active:cursor-grabbing [perspective:1500px]"
        onPointerDown={(e) => { if (!e.isPrimary) return; gsap.killTweensOf(pos.current); drag.current = { x: e.clientX, from: pos.current.v, last: e.clientX, t: performance.now(), speed: 0, moved: false }; }}
        onPointerMove={(e) => { const d = drag.current; if (!d || !e.isPrimary || !e.buttons) return; if (!d.moved && Math.abs(e.clientX - d.x) > 6) { d.moved = true; e.currentTarget.setPointerCapture(e.pointerId); } if (!d.moved) return; const now = performance.now(); d.speed = (e.clientX - d.last) / Math.max(1, now - d.t); d.last = e.clientX; d.t = now; pos.current.v = d.from - (e.clientX - d.x) / (Math.min(innerWidth * 0.74, 400) * 0.66); lay(); }}
        onPointerUp={() => { const d = drag.current; if (d?.moved) { go(pos.current.v - d.speed * 0.55); setTimeout(() => { drag.current = null; }, 0); } else drag.current = null; }}
        onPointerCancel={() => { if (drag.current?.moved) go(pos.current.v); drag.current = null; }}>
        <div className="absolute inset-0 [transform-style:preserve-3d]">
          {features.map((x, i) => <button key={x.slug} type="button" tabIndex={i === front ? 0 : -1} aria-hidden={i !== front} aria-label={`Open ${x.name}`} onClick={() => open(i)} className="flow absolute left-1/2 top-0 ml-[calc(min(74vw,25rem)/-2)] w-[min(74vw,25rem)] text-left will-change-transform"><Poster feature={x} /></button>)}
        </div>
      </div>
      <div className="mx-auto mt-8 flex max-w-xl items-center justify-between gap-4 px-5">
        <button type="button" className="icon-btn border-2 border-current hover:bg-ink hover:text-paper" aria-label="Previous feature" onClick={() => go(Math.round(pos.current.v) - 1)}><Glyph name="left" /></button>
        <p aria-live="polite" className="text-center"><span className="title block text-xl">{f.name}</span><span className="font-serif text-lg">{f.short}</span></p>
        <button type="button" className="icon-btn border-2 border-current hover:bg-ink hover:text-paper" aria-label="Next feature" onClick={() => go(Math.round(pos.current.v) + 1)}><Glyph name="right" /></button>
      </div>
    </div>
  );
}
