import { useRef, type ReactNode } from 'react';

/**
 * A grid lit by the pointer. Every cell gets the light's position, so edges glow across
 * neighbours, and a press sends out a ring.
 */
export default function Bento({ children, className = '' }: { children: ReactNode; className?: string }) {
  const root = useRef<HTMLDivElement>(null);
  const each = (run: (cell: HTMLElement) => void) => root.current!.querySelectorAll<HTMLElement>('.lit').forEach(run);
  return (
    <div ref={root} className={className}
      onPointerMove={(e) => { if (e.pointerType === 'mouse') each((c) => { const r = c.getBoundingClientRect(); c.style.setProperty('--lx', `${e.clientX - r.left}px`); c.style.setProperty('--ly', `${e.clientY - r.top}px`); c.style.setProperty('--on', '1'); }); }}
      onPointerLeave={() => each((c) => c.style.setProperty('--on', '0'))}
      onPointerDown={(e) => {
        const cell = (e.target as Element).closest<HTMLElement>('.lit');
        if (!cell || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        const r = cell.getBoundingClientRect(), ring = document.createElement('span'), size = Math.hypot(r.width, r.height) * 2;
        ring.className = 'ring-out'; ring.style.cssText = `left:${e.clientX - r.left}px;top:${e.clientY - r.top}px;width:${size}px;height:${size}px`;
        ring.onanimationend = () => ring.remove(); cell.append(ring);
      }}>{children}</div>
  );
}
