import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { useRef, type CSSProperties, type ReactNode } from 'react';
import DIMS from './art.json';
gsap.registerPlugin(useGSAP, ScrollTrigger, SplitText);
export { gsap, ScrollTrigger, useGSAP };
const MOVES = '(prefers-reduced-motion: no-preference)';

/** A picture from public/art with its real size, so nothing jumps while it loads. */
export const Art = ({ name, className = '', eager }: { name: keyof typeof DIMS; className?: string; eager?: boolean }) => (
  <img src={`/art/${name}.webp`} width={DIMS[name][0]} height={DIMS[name][1]} alt="" loading={eager ? 'eager' : 'lazy'} decoding="async" draggable={false} className={`h-auto select-none ${className}`} />
);

/**
 * A stage with depth. Layers inside drift by `y` percent of the stage while it scrolls past,
 * and by `depth` pixels with the pointer. Headings marked data-split rise line by line once.
 */
export function Scene({ children, className = '', top, as: Tag = 'section', style }: { children: ReactNode; className?: string; top?: boolean; as?: 'section' | 'header'; style?: CSSProperties }) {
  const root = useRef<HTMLElement>(null);
  useGSAP((_, contextSafe) => {
    const el = root.current!, mm = gsap.matchMedia();
    mm.add(MOVES, () => {
      el.querySelectorAll<HTMLElement>('[data-y]').forEach((layer) => {
        const far = () => (Number(layer.dataset.y) / 100) * el.offsetHeight;
        gsap.fromTo(layer, { y: () => (top ? 0 : -far()) }, { y: far, ease: 'none', scrollTrigger: { trigger: el, start: top ? 'top top' : 'top bottom', end: 'bottom top', scrub: true, invalidateOnRefresh: true } });
      });
      const layers = [...el.querySelectorAll<HTMLElement>('[data-depth]')].map((layer) => ({ k: Number(layer.dataset.depth), x: gsap.quickTo(layer, 'x', { duration: 0.9, ease: 'power3' }), y: gsap.quickTo(layer, 'y', { duration: 0.9, ease: 'power3' }) }));
      const move = (e: PointerEvent) => { if (e.pointerType !== 'mouse') return; const r = el.getBoundingClientRect(), u = (e.clientX - r.left) / r.width - 0.5, v = (e.clientY - r.top) / r.height - 0.5; layers.forEach((l) => { l.x(-u * l.k); l.y(-v * l.k); }); };
      if (layers.length) el.addEventListener('pointermove', move);
      let gone = false;
      document.fonts.ready.then(() => { if (!gone) contextSafe!(() => el.querySelectorAll<HTMLElement>('[data-split]').forEach((h) => {
        SplitText.create(h, { type: 'lines', mask: 'lines', linesClass: 'pt-[0.06em] -mt-[0.06em]', autoSplit: true, onSplit: (s) => gsap.from(s.lines, { yPercent: 105, duration: 0.9, stagger: 0.07, ease: 'power4.out', scrollTrigger: top ? undefined : { trigger: h, start: 'top 88%', once: true } }) });
      }))(); });
      return () => { gone = true; el.removeEventListener('pointermove', move); };
    });
    return () => mm.revert();
  }, { scope: root });
  return <Tag ref={root as never} className={`grain relative overflow-clip ${className}`} style={style}>{children}</Tag>;
}
export const Layer = ({ y, depth, className = '', children }: { y?: number; depth?: number; className?: string; children: ReactNode }) => (
  <div data-y={y} aria-hidden="true" className={`pointer-events-none absolute ${className}`}><div data-depth={depth}>{children}</div></div>
);

/** A torn strip of paper along the edge of a section, in the colour of its neighbour. */
const RIP = (() => {
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const line = (base: number, jag: number) => { let y = base, d = ''; for (let x = 0; x <= 1600; x += 7) { y += (rnd() - 0.5) * jag + (base - y) * 0.09; d += `L${x} ${y.toFixed(1)}`; } return d; };
  return [line(26, 11), line(38, 13)];
})();
export const Torn = ({ className = 'text-paper', flip }: { className?: string; flip?: boolean }) => (
  <svg viewBox="0 0 1600 60" preserveAspectRatio="none" aria-hidden="true" className={`relative z-10 block h-8 w-full sm:h-14 ${flip ? '-mt-8 -scale-y-100 sm:-mt-14' : '-mb-8 sm:-mb-14'} pointer-events-none ${className}`}>
    <path fill="#DDD3C3" d={`M0 0${RIP[1]}L1600 0z`} /><path fill="currentColor" d={`M0 0${RIP[0]}L1600 0z`} />
  </svg>
);

/** A fast pen mark that draws itself when it comes into view. */
const PENS = {
  strike: 'M4 38C90 20 210 12 396 16M392 18C250 24 120 36 30 56M26 58c120-14 230-20 340-18',
  ring: 'M210 14C96 4 14 40 12 92c-2 56 90 82 198 76s190-44 186-92C392 30 300 8 170 22',
  zig: 'M6 92 70 8 58 88 132 12 116 94 196 6 178 90 262 14 246 84 330 20 392 60',
};
export function Pen({ name, className = '' }: { name: keyof typeof PENS; className?: string }) {
  const ref = useRef<SVGPathElement>(null);
  useGSAP(() => { const mm = gsap.matchMedia(); mm.add(MOVES, () => { const l = ref.current!.getTotalLength(); gsap.fromTo(ref.current, { strokeDasharray: l, strokeDashoffset: l }, { strokeDashoffset: 0, duration: 0.9, ease: 'power2.inOut', scrollTrigger: { trigger: ref.current, start: 'top 82%', once: true } }); }); return () => mm.revert(); });
  return <svg viewBox="0 0 400 180" preserveAspectRatio="none" aria-hidden="true" className={`pointer-events-none overflow-visible ${className}`}><path ref={ref} d={PENS[name]} fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" /></svg>;
}
