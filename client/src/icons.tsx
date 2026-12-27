import type { ReactNode } from 'react';

/**
 * PassVault's own icons. Two sets, one hand:
 * Tile  - the glossy family. Every object has keyhole eyes, because each one keeps something.
 * Glyph - small square-cut marks for controls, drawn on a 24 grid with a 2.5 stroke.
 */
const INK = '#100E0D', PAPER = '#F1EADF';

/** Shared paint. Rendered once at the root so every tile can point to it. */
export const IconPaint = () => (
  <svg width="0" height="0" aria-hidden="true" style={{ position: 'absolute' }}>
    <defs>
      {([['red', '#EC3A3A', '#C4121A', '#82080E'], ['ink', '#4A433F', '#1E1A19', '#0B0908'], ['paper', '#FFFDF8', '#F1EADF', '#C9BCA8'], ['steel', '#F4EFE8', '#A79E93', '#625A53']] as const).map(([id, a, b, c]) => (
        <linearGradient key={id} id={`pv-${id}`} x1="0.2" y1="0" x2="0.8" y2="1"><stop offset="0" stopColor={a} /><stop offset="0.5" stopColor={b} /><stop offset="1" stopColor={c} /></linearGradient>
      ))}
      <linearGradient id="pv-gloss" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity="0.55" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></linearGradient>
      <radialGradient id="pv-drop"><stop offset="0" stopColor="#000" stopOpacity="0.5" /><stop offset="1" stopColor="#000" stopOpacity="0" /></radialGradient>
    </defs>
  </svg>
);

const Eyes = ({ x = 32, y = 34, gap = 6, s = 1, fill = INK }: { x?: number; y?: number; gap?: number; s?: number; fill?: string }) => (
  <g className="pv-eyes" fill={fill}>{[-gap, gap].map((d) => <path key={d} transform={`translate(${x + d} ${y}) scale(${s})`} d="M0-4.2A2.9 2.9 0 0 1 1.5 1.2L2.5 5H-2.5L-1.5 1.2A2.9 2.9 0 0 1 0-4.2z" />)}</g>
);
const red = 'url(#pv-red)', ink = 'url(#pv-ink)', paper = 'url(#pv-paper)', steel = 'url(#pv-steel)', gloss = 'url(#pv-gloss)';

const TILES = {
  home: ['paper', <><path fill={ink} d="M13 31 32 14l19 17v20H13z" /><path fill={gloss} d="M13 31 32 14l19 17-3 1-16-14-16 14z" /><path fill={red} d="M24 34h16v17H24z" /><Eyes y={42} gap={4} s={0.8} fill={PAPER} /></>],
  password: ['red', <><path fill="none" stroke={steel} strokeWidth="5.5" d="M22 30v-8a10 10 0 0 1 20 0v8" /><rect x="14" y="27" width="36" height="26" rx="6" fill={paper} /><path fill={gloss} d="M17 30h30a4 4 0 0 1 1 5H16a4 4 0 0 1 1-5z" /><Eyes y={41} gap={7} s={1.1} /></>],
  pass: ['paper', <g transform="rotate(-12 32 32)"><path fill={red} d="M10 20h44v8a4.5 4.5 0 0 0 0 9v8H10v-8a4.5 4.5 0 0 0 0-9z" /><path fill={gloss} d="M10 20h44v6H10z" /><path stroke={PAPER} strokeOpacity="0.8" strokeWidth="2" strokeDasharray="3 3" d="M42 21v23" /><Eyes x={26} y={33} gap={6} s={1.05} fill={PAPER} /></g>],
  document: ['ink', <><path fill={paper} d="M17 11h21l10 10v32H17z" /><path fill="#B9AC98" d="M38 11l10 10H38z" /><Eyes y={30} gap={6} /><path fill={red} d="M41 41a6.5 6.5 0 1 1-3 11l-2 6-3-3-4 1 5-9a6.5 6.5 0 0 1 7-6z" /><path stroke="#8d8171" strokeWidth="2.4" d="M22 42h8M22 47h5" /></>],
  transaction: ['paper', <><path fill={ink} d="M18 10h28v42l-4.7-4-4.6 4-4.7-4-4.7 4-4.6-4-4.7 4z" /><path fill={gloss} d="M18 10h28v5H18z" /><Eyes y={24} gap={6} fill={PAPER} /><circle cx="44" cy="42" r="11" fill={red} /><path fill="none" stroke={PAPER} strokeWidth="2.4" d="M39.500 37h9M39.500 40.500h9M41 37c7 0 7 6.500 0 6.500h-1l6 5" /></>],
  sharing: ['ink', <><path fill={paper} d="M9 33 55 12 43 52 30 41z" /><path fill="#B9AC98" d="M30 41 55 12 27 38z" /><path fill={red} d="M27 38 30 41l-1 11z" /><path fill={red} d="M27 38l3 3 5.500 4.600L29 52z" /><Eyes x={39} y={33} gap={4.6} s={0.8} /></>],
  notifications: ['ink', <><path fill={steel} d="M29 9h6v6h-6z" /><path fill={red} d="M32 13c10 0 14 7 14 16v10l5 7H13l5-7V29c0-9 4-16 14-16z" /><path fill={gloss} d="M32 14.500c8 0 11.500 5 12 11-7 3-17 3-24 0 .5-6 4-11 12-11z" /><path fill={paper} d="M25 48h14a7 7 0 0 1-14 0z" /><Eyes y={33} gap={6} fill={PAPER} /></>],
  monitoring: ['red', <><path fill={paper} d="M32 9 51 16v15c0 12-8 20-19 25-11-5-19-13-19-25V16z" /><path fill={ink} d="M32 9 51 16v15c0 12-8 20-19 25z" /><path fill={gloss} d="M32 9 51 16v5l-19-6-19 6v-5z" /><g className="pv-eyes"><path fill={INK} transform="translate(25 32) scale(1.15)" d="M0-4.2A2.900 2.900 0 0 1 1.500 1.200L2.500 5H-2.500L-1.500 1.200A2.900 2.900 0 0 1 0-4.200z" /><path fill={PAPER} transform="translate(39 32) scale(1.150)" d="M0-4.200A2.900 2.900 0 0 1 1.500 1.200L2.500 5H-2.500L-1.500 1.200A2.900 2.900 0 0 1 0-4.200z" /></g></>],
  history: ['paper', <><circle cx="32" cy="32" r="21" fill={ink} /><circle cx="32" cy="32" r="16.500" fill={paper} /><Eyes y={29} gap={6} s={0.95} /><path fill="none" stroke={red} strokeWidth="3.600" strokeLinecap="round" d="M32 32v9l6 3" /><path fill={gloss} d="M13 26a20 20 0 0 1 38 0c-8-7-30-7-38 0z" /></>],
  backup: ['red', <><rect x="12" y="13" width="40" height="36" rx="5" fill={ink} /><path fill={gloss} d="M15 15h34a2 2 0 0 1 1 4H14a2 2 0 0 1 1-4z" /><rect x="17" y="20" width="30" height="24" rx="2" fill="none" stroke="#6b625c" strokeWidth="1.600" /><path fill={ink} d="M17 48h7v5h-7zM40 48h7v5h-7z" /><Eyes x={26.500} y={32} gap={4.600} s={0.95} fill={PAPER} /><circle cx="40" cy="32" r="5" fill={steel} /><path stroke={INK} strokeWidth="1.800" d="M40 28.500V32" /></>],
  devices: ['paper', <><rect x="9" y="17" width="38" height="25" rx="3" fill={ink} /><rect x="12.500" y="20.500" width="31" height="18" fill="#6b625c" /><path fill={steel} d="M5 42h46v4H5z" /><rect x="35" y="22" width="19" height="32" rx="4" fill={ink} /><rect x="37.500" y="26" width="14" height="23" fill={red} /><Eyes x={44.500} y={37} gap={3.300} s={0.75} fill={PAPER} /></>],
  profile: ['red', <><path fill={ink} d="M32 14c11 0 14 7 14 14s-2 10-2 10c8 3 12 8 12 18H8c0-10 4-15 12-18 0 0-2-3-2-10s3-14 14-14z" /><path fill={ink} d="M15 17c-2-7 6-11 17-11s19 4 17 11l-3 5H18z" /><path fill={gloss} d="M17 13c2-4 8-6 15-6s13 2 15 6c-9-3-21-3-30 0z" /><path fill={PAPER} d="M17.500 18c9 2.400 20 2.400 29 0l-1 4.400c-8 2-19 2-27 0z" /><path fill={INK} d="M18 22.500c8 2.200 20 2.200 28 0l3 4c-10 3.800-24 3.800-34 0z" /><Eyes y={34} gap={5.500} s={1.050} fill={PAPER} /></>],
  settings: ['ink', <><g stroke={PAPER} strokeWidth="2.200">{Array.from({ length: 12 }, (_, i) => <path key={i} transform={`rotate(${i * 30} 32 32)`} d="M32 8.500v4" />)}</g><circle cx="32" cy="32" r="16.500" fill={red} /><path fill={gloss} d="M17 27a16 16 0 0 1 30 0c-7-4-23-4-30 0z" /><path fill={PAPER} d="M30.600 17h2.800v6h-2.800z" /><Eyes y={34} gap={6} s={1.050} fill={PAPER} /></>],
  scan: ['ink', <><path fill="none" stroke={PAPER} strokeWidth="4" d="M11 21V11h10M43 11h10v10M53 43v10H43M21 53H11V43" /><rect x="19" y="20" width="26" height="24" fill={red} /><path fill={gloss} d="M19 20h26v7H19z" /><Eyes y={33} gap={6} s={1.050} fill={PAPER} /></>],
} satisfies Record<string, [string, ReactNode]>;
export type TileName = keyof typeof TILES;
export const TILE_NAMES = Object.keys(TILES) as TileName[];

export const Tile = ({ name, className = 'h-11 w-11' }: { name: TileName; className?: string }) => {
  const [base, art] = TILES[name];
  return (
    <svg viewBox="0 0 64 64" className={`pv-tile shrink-0 ${className}`} aria-hidden="true">
      <path id={undefined} fill={`url(#pv-${base})`} d="M32 0c22 0 32 6 32 32S54 64 32 64 0 58 0 32 10 0 32 0z" />
      <path fill="none" stroke="#fff" strokeOpacity={base === 'paper' ? 0.9 : 0.28} strokeWidth="1.500" d="M32 1.200c21 0 30.800 5.600 30.800 30.800S53 62.800 32 62.800 1.200 57.200 1.200 32 11 1.200 32 1.200z" />
      <ellipse cx="32" cy="54" rx="21" ry="5" fill="url(#pv-drop)" />
      {art}
    </svg>
  );
};

const GLYPHS = {
  close: 'M5 5l14 14M19 5 5 19', menu: 'M3 7h18M3 17h12', down: 'M5 9l7 7 7-7', left: 'M15 4l-8 8 8 8', right: 'M9 4l8 8-8 8', plus: 'M12 4v16M4 12h16', check: 'M4 12l6 6L20 6',
  search: 'M10.500 4a6.500 6.500 0 1 1 0 13 6.500 6.500 0 0 1 0-13zM15.500 15.500 21 21', lock: 'M5 11h14v9H5zM8 11V8a4 4 0 0 1 8 0v3M12 14v3', out: 'M13 4H4v16h9M9 12h12M17 8l4 4-4 4',
  upload: 'M12 16V4M7 9l5-5 5 5M4 15v5h16v-5', download: 'M12 4v12M7 11l5 5 5-5M4 15v5h16v-5', copy: 'M8 8h12v12H8zM16 8V4H4v12h4', dice: 'M4 4h16v16H4zM8.500 8.500h.01M15.500 8.500h.01M12 12h.01M8.500 15.500h.01M15.500 15.500h.01',
  eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7zM12 10v4', eyeOff: 'M2 10s4 6 10 6 10-6 10-6M5 14l-2 3M12 16v4M19 14l2 3', scan: 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5M4 12h16', undo: 'M4 5v6h6M4 11a8 8 0 1 1 2 6',
  bulb: 'M9 17h6M9 21h6M8 14a6 6 0 1 1 8 0v1H8z', bulbOn: 'M9 17h6M9 21h6M8 14a6 6 0 1 1 8 0v1H8zM12 1v.01M3 4l1 1M21 4l-1 1M2 11h1M21 11h1', flip: 'M4 9a8 8 0 0 1 14-3l2 2M20 3v5h-5M20 15a8 8 0 0 1-14 3l-2-2M4 21v-5h5',
  laptop: 'M5 5h14v10H5zM2 19h20', phone: 'M7 2h10v20H7zM11 18h2',
} as const;
export type GlyphName = keyof typeof GLYPHS;
export const Glyph = ({ name, size = 20, className = '' }: { name: GlyphName; size?: number; className?: string }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={name === 'dice' ? 2.4 : 2.5} strokeLinecap="square" strokeLinejoin="miter" className={`shrink-0 ${className}`} aria-hidden="true"><path d={GLYPHS[name]} /></svg>
);
