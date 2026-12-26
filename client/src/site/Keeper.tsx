import { useEffect, useRef } from 'react';

const EYE = 'M0-34a24 24 0 0 1 12.500 44.500L22 48h-44l9.500-37.500A24 24 0 0 1 0-34z';
const SCRAPS: [number, number, number, number][] = [[300, 120, -14, 1.25], [388, 78, 18, 0.95], [226, 60, -36, 0.8], [452, 150, 42, 0.8], [330, 14, 8, 0.7], [148, 134, -58, 0.7], [420, 6, -22, 0.55], [246, -14, 24, 0.5]];

/** The Keeper looks after your passes, watches your pointer, and shuts its eyes while you type a password. */
export default function Keeper({ shut = false, className = '' }: { shut?: boolean; className?: string }) {
  const svg = useRef<SVGSVGElement>(null), look = useRef<SVGGElement>(null);
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const move = (e: PointerEvent) => {
      const r = svg.current?.getBoundingClientRect();
      if (!r?.width || !look.current) return;
      const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height * 0.45), d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / 420);
      look.current.style.transform = `translate(${(dx / d) * 17 * k}px, ${(dy / d) * 13 * k}px)`;
    };
    addEventListener('pointermove', move, { passive: true });
    return () => removeEventListener('pointermove', move);
  }, []);
  return (
    <svg ref={svg} viewBox="0 -130 600 930" className={className} aria-hidden="true">
      <defs><filter id="ragged" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="3" seed="4" /><feDisplacementMap in="SourceGraphic" scale="9" /></filter></defs>
      <g filter="url(#ragged)">
        {SCRAPS.map(([x, y, r, s], i) => <path key={i} transform={`translate(${x} ${y - 78}) rotate(${r}) scale(${s})`} fill="#F1EADF" d="M-48-26h96v16a10 10 0 0 0 0 20v16h-96V10a10 10 0 0 0 0-20z" />)}
        <path fill="#100E0D" d="M300 176c98-6 146 74 142 168-2 48-14 82-30 104 82 22 132 74 150 176l22 190H16l22-190c18-102 68-154 150-176-16-22-28-56-30-104-4-94 44-174 142-168z" />
        <path fill="#100E0D" d="M158 196c-22-46 30-96 142-96s164 50 142 96l-22 44H180z" />
        <path fill="#F1EADF" d="M176 208c70 16 178 16 248 0l-5 34c-70 15-168 15-238 0z" />
        <path fill="#100E0D" d="M178 240c70 18 174 18 244 0l22 34c-84 30-204 30-288 0z" />
        <path fill="none" stroke="#F1EADF" strokeWidth="4" d="M176 268c74 22 174 22 248 0" />
        <path fill="#C4121A" stroke="#F1EADF" strokeWidth="5" d="M300 128l34 14v32c0 24-16 38-34 46-18-8-34-22-34-46v-32z" />
        <path fill="#F1EADF" d="M300 150a11 11 0 0 1 6 20l4 16h-20l4-16a11 11 0 0 1 6-20z" />
        <path fill="#F1EADF" d="M232 452l68 60 68-60 12 16-68 74h-24l-68-74z" /><path fill="#C4121A" d="M286 512h28l10 40h-48z" />
        <path fill="none" stroke="#C4121A" strokeWidth="5" strokeLinecap="round" d="M86 640c-8 50-12 100-14 160M514 640c8 50 12 100 14 160" />
      </g>
      <g ref={look} style={{ transition: 'transform 180ms cubic-bezier(.23,1,.32,1)' }}>
        <g fill="#F1EADF" style={{ transformBox: 'fill-box', transformOrigin: 'center', transform: `scaleY(${shut ? 0.07 : 1})`, transition: 'transform 200ms cubic-bezier(.77,0,.175,1)' }}><path transform="translate(248 352) scale(.92)" d={EYE} /><path transform="translate(352 352) scale(.92)" d={EYE} /></g>
      </g>
      <g filter="url(#ragged)">
        <path fill="#F1EADF" d="M160 566h280v56a22 22 0 0 0 0 44v56H160v-56a22 22 0 0 0 0-44z" />
        <path stroke="#100E0D" strokeWidth="4" strokeDasharray="10 9" d="M356 574v140" /><path fill="#C4121A" d="M196 600h120v18H196zM196 634h76v12h-76zM196 660h96v12h-96z" />
        <g fill="#DDD3C3" stroke="#100E0D" strokeWidth="5">{[590, 624, 658, 690].map((y, i) => <g key={y}><rect x={140 - (i % 2) * 5} y={y} width="58" height="29" rx="14" /><rect x={402 + (i % 2) * 5} y={y} width="58" height="29" rx="14" /></g>)}</g>
      </g>
    </svg>
  );
}
