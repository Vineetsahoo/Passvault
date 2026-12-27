import { CodeImage, isWide } from './CodeImage.tsx';
import type { ReactNode } from 'react';

export type Tone = 'paper' | 'card' | 'red' | 'ink';
export const TONES: Record<Tone, string> = { paper: 'bg-paper text-ink', card: 'bg-card text-ink', red: 'bg-red text-paper', ink: 'bg-rule text-paper' };
export type PassInfo = { type: string; title: string; tone?: Tone; rows: [string, string][]; code?: string; format?: string; stub?: ReactNode };

/** The ticket used in the hero, the vault and shared links alike. */
export const PassCard = ({ pass, className = '' }: { pass: PassInfo; className?: string }) => (
  <div className={`ticket relative flex aspect-[5/7] flex-col p-5 ${TONES[pass.tone ?? 'paper']} ${className}`} style={{ containerType: 'inline-size' }}>
    <p className="text-sm font-semibold">{pass.type}</p>
    <p className="title mt-1 line-clamp-3 break-words text-[clamp(1.25rem,11cqw,2.1rem)]">{pass.title}</p>
    <dl className={`absolute inset-x-5 bottom-[36%] grid gap-x-4 gap-y-2 ${pass.rows.length > 1 ? 'grid-cols-2' : ''}`}>
      {pass.rows.slice(0, 4).map(([k, v]) => <div key={k} className="min-w-0"><dt className="text-xs opacity-80">{k}</dt><dd className="truncate text-sm font-bold">{v}</dd></div>)}
    </dl>
    <span className="tear" />
    <div className="absolute inset-x-5 bottom-4 top-[73%] flex items-center justify-between gap-3">
      {pass.code && isWide(pass.format) ? <CodeImage code={pass.code} format={pass.format} className="h-full w-full bg-paper px-2 py-2.5" /> : <>{pass.stub ?? <span className="halftone h-full flex-1 opacity-60" />}
      {pass.code && <span className="aspect-square h-full bg-paper p-1"><CodeImage code={pass.code} format={pass.format} level="L" className="h-full w-full" /></span>}</>}
    </div>
  </div>
);
