import { useRef, type ReactNode } from 'react';
import { gsap, useGSAP } from './Motion.tsx';

/** Sheets that pile up under the menu. Each one sinks back a little as the next slides over it. */
export default function ScrollStack({ sheets }: { sheets: { key: string; className: string; content: ReactNode }[] }) {
  const root = useRef<HTMLOListElement>(null);
  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const items = gsap.utils.toArray<HTMLElement>(root.current!.children);
      items.slice(0, -1).forEach((li, i) => {
        const card = li.firstElementChild!;
        gsap.timeline({ scrollTrigger: { trigger: items[i + 1], start: 'top bottom', end: 'top 64px', scrub: true } })
          .fromTo(card, { scale: 1, rotation: 0 }, { scale: 0.9, rotation: i % 2 ? 1.6 : -1.6, ease: 'none' }, 0)
          .fromTo(card.lastElementChild, { opacity: 0 }, { opacity: 0.55, ease: 'none' }, 0);
      });
    });
    return () => mm.revert();
  }, { scope: root });
  return (
    <ol ref={root} className="bg-ink">{sheets.map((s) => (
      <li key={s.key} className="sticky top-16 overflow-clip"><div className={`grain origin-top will-change-transform ${s.className}`}>{s.content}<div className="pointer-events-none absolute inset-0 bg-ink opacity-0" /></div></li>))}</ol>
  );
}
