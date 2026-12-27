import type { ReactNode } from 'react';
import { Tile, type TileName } from '../icons.tsx';
import type { Feature } from './content.ts';
import { Art } from './Motion.tsx';

/** One composition per feature: a ground, an object, and how the two meet. */
type Look = { ground: 'red' | 'paper' | 'ink' | 'card'; icon: TileName; line: string; at?: string; back?: ReactNode; art: ReactNode };
export const LOOKS: Record<string, Look> = {
  'secure-storage': { ground: 'red', icon: 'document', line: 'Locked before it leaves your hands.', back: <span className="halftone absolute inset-x-0 bottom-0 h-1/2 text-ink opacity-30" />, art: <Art name="safe" className="shade absolute -bottom-[9%] left-[16%] w-[78%]" /> },
  'qr-scan': { ground: 'paper', icon: 'scan', line: 'Scan it once. Leave the card at home.', at: 'top-[26cqw] w-[46cqw]', back: <span className="absolute left-[18%] top-[37%] aspect-square w-[62%] rounded-full bg-red" />, art: <Art name="qrcity" className="absolute -bottom-[12%] left-[-24%] w-[150%]" /> },
  'multi-device': { ground: 'ink', icon: 'devices', line: 'The same vault on every screen.', at: 'top-[42cqw] w-[30cqw]', back: <Art name="moon" className="absolute right-[-22%] top-[24%] w-[72%] opacity-90" />, art: <Art name="phone" className="absolute -bottom-[2%] left-[4%] w-[92%]" /> },
  alerts: { ground: 'card', icon: 'notifications', line: 'Know before it runs out.', back: <span className="absolute inset-y-0 right-0 w-[46%] bg-red" />, art: <Art name="hourglass" className="shade absolute -bottom-[3%] left-[25%] w-[52%]" /> },
  sync: { ground: 'ink', icon: 'backup', line: 'Changed your mind? Go back.', back: <span className="absolute bottom-[8%] left-1/2 h-[46%] w-[120%] -translate-x-1/2 -rotate-6 bg-red" />, art: <Art name="cube" className="absolute bottom-[-1%] left-[12%] w-[76%]" /> },
  sharing: { ground: 'paper', icon: 'sharing', line: 'Share it, then it closes.', back: <span className="halftone absolute -left-[20%] bottom-[4%] h-[34%] w-[140%] -rotate-6 text-ink opacity-20" />, art: <Art name="flag" className="shade absolute -bottom-[16%] left-[22%] w-[80%]" /> },
};
export const GROUND = { red: 'bg-red text-paper', paper: 'bg-paper text-ink', ink: 'bg-ink text-paper', card: 'bg-card text-ink' };

export const Poster = ({ feature, className = '' }: { feature: Feature; className?: string }) => {
  const look = LOOKS[feature.slug];
  return (
    <div className={`grain relative aspect-[4/5] w-full overflow-hidden ${GROUND[look.ground]} ${className}`} style={{ containerType: 'inline-size' }}>
      <div className="poster-back absolute inset-0">{look.back}</div>
      <div className="poster-art absolute inset-0">{look.art}</div>
      <div className="absolute inset-x-[7cqw] top-[7cqw] flex items-start justify-between gap-4"><p className="display text-[17cqw]">{feature.name}</p><Tile name={look.icon} className="h-[14cqw] w-[14cqw]" /></div>
      <p className={`absolute left-[7cqw] font-serif text-[5.200cqw] leading-tight ${look.at ?? 'top-[42cqw] w-[46cqw]'}`}>{look.line}</p>
    </div>
  );
};
