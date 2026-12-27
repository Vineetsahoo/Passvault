import { useRef, type ReactNode } from 'react';
import { gsap, ScrollTrigger, useGSAP } from './Motion.tsx';

/** Rows that drift by themselves, hurry when you scroll and turn round when you scroll back. */
export default function Velocity({ rows, className = '' }: { rows: ReactNode[]; className?: string }) {
  const root = useRef<HTMLDivElement>(null);
  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const lines = gsap.utils.toArray<HTMLElement>(root.current!.children).map((el, i) => ({ el, set: gsap.quickSetter(el, 'x', 'px'), lean: gsap.quickSetter(el, 'skewX', 'deg'), at: 0, way: i % 2 ? 1 : -1 }));
      let push = 0, facing = 1, running = false;
      const tick = (_: number, ms: number) => {
        push *= Math.exp(-ms / 260);
        lines.forEach((l) => { const half = l.el.scrollWidth / 2; l.at = gsap.utils.wrap(-half, 0, l.at + (l.way * facing * (55 + Math.abs(push) * 0.35) * Math.min(ms, 50)) / 1000); l.set(l.at); l.lean(gsap.utils.clamp(-9, 9, -push / 320)); });
      };
      const trigger = ScrollTrigger.create({ trigger: root.current, start: 'top bottom', end: 'bottom top', onUpdate: (s) => { push = s.getVelocity(); if (push) facing = Math.sign(push); }, onToggle: (s) => { if (s.isActive === running) return; running = s.isActive; running ? gsap.ticker.add(tick) : gsap.ticker.remove(tick); } });
      if (trigger.isActive) { running = true; gsap.ticker.add(tick); }
      return () => gsap.ticker.remove(tick);
    });
    return () => mm.revert();
  }, { scope: root });
  return <div ref={root} aria-hidden="true" className={`overflow-x-clip ${className}`}>{rows.map((r, i) => <div key={i} className="flex w-max items-center will-change-transform">{r}{r}</div>)}</div>;
}
