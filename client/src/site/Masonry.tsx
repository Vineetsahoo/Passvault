import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { gsap } from './Motion.tsx';

export type Brick = { id: string; group: string; ratio: number; content: ReactNode };
const columnsFor = (w: number) => (w >= 1000 ? 4 : w >= 640 ? 3 : 2);

/** Tiles of different heights, packed into columns. Choosing a group sends every tile to its new place. */
export default function Masonry({ bricks, groups }: { bricks: Brick[]; groups: string[] }) {
  const box = useRef<HTMLUListElement>(null), [group, setGroup] = useState(''), [width, setWidth] = useState(0), seen = useRef(false), placed = useRef(false);
  useLayoutEffect(() => {
    const watch = new ResizeObserver(([e]) => setWidth(e.contentRect.width)); watch.observe(box.current!);
    return () => watch.disconnect();
  }, []);
  useLayoutEffect(() => {
    if (!width) return;
    const el = box.current!, still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const n = columnsFor(width), gap = width < 640 ? 10 : 16, w = (width - gap * (n - 1)) / n, tops = Array<number>(n).fill(0);
    const spots = new Map(bricks.filter((b) => !group || b.group === group).map((b) => { const c = tops.indexOf(Math.min(...tops)), y = tops[c], h = w * b.ratio; tops[c] += h + gap; return [b.id, { x: c * (w + gap), y, width: w, height: h }]; }));
    el.style.height = `${Math.max(...tops) - gap}px`;
    const place = (first: boolean) => [...el.children].forEach((li, i) => {
      const at = spots.get((li as HTMLElement).dataset.id!);
      if (!at) return void gsap.to(li, { autoAlpha: 0, scale: 0.85, duration: still ? 0 : 0.25, overwrite: true });
      if (first && !still) gsap.fromTo(li, { ...at, y: at.y + 260, autoAlpha: 0, rotation: (i % 3) * 4 - 4 }, { y: at.y, autoAlpha: 1, rotation: 0, duration: 0.8, ease: 'power3.out', delay: (i % 8) * 0.05, overwrite: true });
      else gsap.to(li, { ...at, autoAlpha: 1, scale: 1, rotation: 0, duration: still || !placed.current ? 0 : 0.6, ease: 'power3.inOut', overwrite: true });
    });
    if (seen.current || still) { place(false); placed.current = true; return; }
    const io = new IntersectionObserver(([e]) => { if (!e.isIntersecting) return; io.disconnect(); seen.current = true; place(true); placed.current = true; }, { rootMargin: '0px 0px -12% 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, [width, group, bricks]);
  return (
    <>
      <div role="group" aria-label="Show" className="mb-6 flex flex-wrap gap-2">{['', ...groups].map((g) => <button key={g} aria-pressed={group === g} onClick={() => setGroup(g)} className={`btn btn-small border-2 border-current ${group === g ? 'bg-ink !border-ink text-paper' : ''}`}>{g || 'Everything'}</button>)}</div>
      <ul ref={box} className="relative">{bricks.map((b) => <li key={b.id} data-id={b.id} className="invisible absolute left-0 top-0 overflow-hidden">{b.content}</li>)}</ul>
    </>
  );
}
