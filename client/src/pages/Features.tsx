import { Link, useParams } from 'react-router-dom';
import { Tile, type TileName } from '../icons.tsx';
import { PassCard } from '../PassCard.tsx';
import { FEATURES } from '../site/content.ts';
import Masonry, { type Brick } from '../site/Masonry.tsx';
import { DEMOS } from '../site/Demos.tsx';
import { Art, Layer, Pen, Scene, Torn } from '../site/Motion.tsx';
import { LOOKS, Poster } from '../site/Posters.tsx';
import { NotFound } from './Pages.tsx';

const paper = (title: string, sub: string, ground: string, icon: TileName, extra?: React.ReactNode) => <div className={`grain flex h-full flex-col p-4 sm:p-5 ${ground}`}><Tile name={icon} className="h-11 w-11 sm:h-14 sm:w-14" />{extra}<div className="mt-auto"><p className="title text-xl sm:text-2xl">{title}</p><p className="font-serif sm:text-lg">{sub}</p></div></div>;
const picture = (name: Parameters<typeof Art>[0]['name'], ground: string, className: string) => <div className={`grain relative h-full overflow-hidden ${ground}`}><Art name={name} className={`absolute ${className}`} /></div>;
const pass = (id: string, type: string, title: string, tone: 'paper' | 'card' | 'red' | 'ink', rows: [string, string][], code: string, format?: string): Brick => ({ id, group: 'Passes', ratio: 1.4, content: <PassCard pass={{ type, title, tone, rows, code, format }} /> });
const BRICKS: Brick[] = [
  pass('b1', 'Boarding pass', 'Delhi to Goa', 'red', [['Seat', '14C'], ['Gate', '32']], 'DEL-GOI-14C'),
  { id: 'b2', group: 'Passwords', ratio: 0.92, content: paper('Home Wi-Fi', 'Copied in one tap', 'bg-ink text-paper', 'password') },
  { id: 'b3', group: 'Documents', ratio: 1.25, content: paper('Passport', 'Warns you 90 days before', 'bg-card text-ink', 'document') },
  pass('b4', 'Membership', 'City Library', 'ink', [['Number', '20481']], 'LIB-20481', 'Code128'),
  { id: 'b5', group: '', ratio: 0.8, content: picture('key', 'bg-red', 'left-[-20%] top-[14%] w-[140%] rotate-[24deg]') },
  { id: 'b6', group: 'Passwords', ratio: 1.15, content: paper('Bank login', 'With its two-step code', 'bg-red text-paper', 'monitoring', <p className="display mt-4 text-5xl tabular-nums sm:text-6xl" aria-hidden="true">482 913</p>) },
  { id: 'b7', group: 'Documents', ratio: 0.85, content: paper('Lamp warranty', 'Until March 2028', 'bg-ink text-paper', 'document') },
  pass('b8', 'Admit one', 'Night Cinema', 'card', [['Row', 'F'], ['Seat', '9']], 'CINEMA-F9'),
  { id: 'b9', group: '', ratio: 1.1, content: picture('moon', 'bg-ink', 'left-[12%] top-[14%] w-[110%]') },
  pass('b10', 'Loyalty card', 'Corner Coffee', 'red', [['Stamps', '7 of 10']], '8901030865278', 'EAN13'),
  { id: 'b11', group: 'Documents', ratio: 1, content: paper('Driving licence', 'Photo of both sides', 'bg-card text-ink', 'document') },
  { id: 'b12', group: 'Passwords', ratio: 0.9, content: paper('Software key', 'So you find it next time', 'bg-ink text-paper', 'password') },
];

/** The index is a wall of fly-posters, edge to edge. */
export const Features = () => (
  <>
    <header className="page flex flex-wrap items-end justify-between gap-6 pb-10 pt-14 sm:pt-20"><h1 className="display text-[27vw] sm:text-[min(17vw,16rem)]">The works</h1><p className="lead max-w-sm pb-2 text-ash">Six features. Every one has something to play with on its page.</p></header>
    <ul className="grid sm:grid-cols-2 lg:grid-cols-3">{FEATURES.map((f) => <li key={f.slug} className="group overflow-hidden"><Link to={`/features/${f.slug}`} className="block focus-visible:-outline-offset-8 [&_.poster-art]:transition-transform [&_.poster-art]:duration-500 [&_.poster-art]:ease-[cubic-bezier(.23,1,.32,1)] [&_.poster-back]:transition-transform [&_.poster-back]:duration-700 [&_.poster-back]:ease-[cubic-bezier(.23,1,.32,1)] md:hover:[&_.poster-art]:-translate-y-[3%] md:hover:[&_.poster-art]:scale-[1.04] md:hover:[&_.poster-back]:translate-y-[4%]"><Poster feature={f} /></Link></li>)}</ul>
    <section className="grain on-paper bg-paper py-20 text-ink sm:py-28"><div className="page"><div className="mb-8 grid gap-5 lg:grid-cols-[1.6fr_1fr] lg:items-end"><h2 className="display text-[19vw] sm:text-[min(12vw,11rem)]">What fits inside</h2><p className="lead max-w-md">These are examples. Yours will look like this once you scan or type them in.</p></div><Masonry bricks={BRICKS} groups={['Passes', 'Passwords', 'Documents']} /></div></section>
  </>
);

/* Each feature gets its own stage. */
type Stage = { ground: string; dark: boolean; edge: string; layers: React.ReactNode; text: string; min: string };
const STAGES: Record<string, Stage> = {
  'secure-storage': { ground: 'bg-red text-paper', dark: true, edge: 'text-red', min: 'min-h-[66rem] lg:min-h-[50rem]', text: 'lg:max-w-[56%]', layers: <>
    <Layer className="inset-x-0 bottom-0 h-1/2"><div className="halftone h-[30rem] text-ink opacity-30" /></Layer>
    <Layer y={-12} depth={30} className="-bottom-[4%] right-[-8%] w-[86vw] sm:w-[68vw] lg:right-[3%] lg:w-[min(43vw,42rem)]"><Art name="safe" eager className="shade w-full" /></Layer></> },
  'qr-scan': { ground: 'on-paper bg-paper text-ink', dark: false, edge: 'text-paper', min: 'min-h-[58rem] sm:min-h-[64rem] lg:min-h-[max(66rem,76vw)]', text: '', layers: <>
    <Layer y={26} depth={12} className="right-[8%] top-[46%] w-[62vw] sm:w-[46vw] lg:right-[12%] lg:top-[36%] lg:w-[34vw]"><div className="aspect-square rounded-full bg-red" /></Layer>
    <Layer y={-6} depth={24} className="-bottom-[3%] left-[-34%] w-[170vw] sm:left-[-8%] sm:w-[118vw] lg:-bottom-[14%] lg:left-[4%] lg:w-[98vw]"><Art name="qrcity" eager className="w-full" /></Layer></> },
  'multi-device': { ground: 'bg-ink text-paper', dark: true, edge: 'text-ink', min: 'min-h-[62rem] lg:min-h-[52rem]', text: 'lg:max-w-[58%]', layers: <>
    <Layer y={36} depth={16} className="right-[-24%] top-[61%] w-[76vw] lg:right-[-6%] lg:top-[-8%] lg:w-[44vw]"><Art name="moon" eager className="w-full" /></Layer>
    <Layer y={-8} depth={34} className="-bottom-[3%] left-[4%] w-[92vw] lg:left-auto lg:right-[7%] lg:w-[min(46vw,46rem)]"><Art name="phone" eager className="w-full" /></Layer></> },
  alerts: { ground: 'on-paper bg-card text-ink', dark: false, edge: 'text-card', min: 'min-h-[62rem] lg:min-h-[52rem]', text: 'lg:max-w-[52%]', layers: <>
    <Layer y={6} className="-top-[10%] bottom-[-20%] right-0 w-[42%]"><div className="absolute inset-0 bg-red" /></Layer>
    <Layer y={-14} depth={40} className="-bottom-[6%] left-[30%] w-[62vw] lg:left-auto lg:right-[25%] lg:w-[min(30vw,28rem)]"><Art name="hourglass" eager className="shade w-full" /></Layer></> },
  sync: { ground: 'bg-ink text-paper', dark: true, edge: 'text-ink', min: 'min-h-[58rem] lg:min-h-[50rem]', text: 'lg:max-w-[52%]', layers: <>
    <Layer y={14} className="bottom-[4%] right-[-10%] h-[42%] w-[120%] lg:bottom-[20%] lg:w-[64%]"><div className="absolute inset-0 -rotate-6 bg-red" /></Layer>
    <Layer y={-12} depth={36} className="bottom-[1%] left-[6%] w-[88vw] lg:left-auto lg:right-[4%] lg:w-[min(46vw,46rem)]"><Art name="cube" eager className="w-full" /></Layer></> },
  sharing: { ground: 'on-paper bg-paper text-ink', dark: false, edge: 'text-paper', min: 'min-h-[62rem] lg:min-h-[50rem]', text: 'lg:max-w-[50%]', layers: <>
    <Layer className="-left-[10%] bottom-[-10%] w-[180%] sm:bottom-[-32%] sm:w-[120%]"><Art name="mountain" eager className="w-full" /></Layer>
    <Layer y={-16} depth={30} className="bottom-[-4%] left-[10%] w-[86vw] lg:left-auto lg:right-[4%] lg:w-[min(47vw,46rem)]"><Art name="flag" eager className="shade w-full" /></Layer></> },
};
export function FeaturePage() {
  const { slug } = useParams(), i = FEATURES.findIndex((f) => f.slug === slug);
  if (i < 0) return <NotFound />;
  const f = FEATURES[i], next = FEATURES[(i + 1) % FEATURES.length], Demo = DEMOS[f.slug], s = STAGES[f.slug];
  return (
    <div key={f.slug}>
      <Scene top as="header" className={`${s.ground} ${s.min}`}>
        {s.layers}
        <div className={`page relative pt-12 sm:pt-16`}><div className={s.text}>
          <Tile name={LOOKS[f.slug].icon} className="h-16 w-16 sm:h-20 sm:w-20" />
          <h1 data-split className="display mt-5 text-[20vw] sm:text-[min(10.500vw,9.500rem)]">{f.title}</h1>
          <p className={`lead mt-6 max-w-md ${s.dark ? '' : 'w-fit bg-paper p-4 -ml-4'}`}>{f.intro}</p>
          <div className="mt-6 flex flex-wrap gap-3"><Link className={`btn ${s.ground.includes('bg-red') ? 'btn-paper' : 'btn-red'}`} to="/signup">Create your vault</Link><Link className={`btn ${s.dark ? 'btn-line' : 'btn-line-ink bg-paper'}`} to={f.app}>Open {f.appName}</Link></div>
        </div></div>
      </Scene>
      {f.slug !== 'multi-device' && f.slug !== 'sync' && <Torn className={s.edge} />}
      <section className="page py-20 sm:py-32"><div className="relative mb-10 w-fit"><h2 className="display text-[17vw] sm:text-8xl">Try it</h2><Pen name="zig" className="absolute -right-24 top-0 hidden h-full w-20 text-red sm:block" /></div><div className={f.slug === 'secure-storage' ? '' : 'panel max-w-4xl p-6 sm:p-12'}><Demo /></div></section>
      <section className="grain on-paper bg-paper py-20 text-ink sm:py-28"><dl className="page grid gap-y-12 lg:grid-cols-3 lg:gap-x-14">{f.points.map(([t, d]) => <div key={t} className="border-t-4 border-ink pt-5"><dt className="display text-5xl sm:text-6xl">{t}</dt><dd className="mt-4 font-serif text-xl leading-snug text-lead">{d}</dd></div>)}</dl></section>
      <Link to={`/features/${next.slug}`} className="grain group block overflow-hidden bg-red py-14 text-paper focus-visible:-outline-offset-8"><span className="page flex items-center justify-between gap-6"><span><span className="font-serif text-xl">Next</span><span className="display block text-[17vw] sm:text-[11vw]">{next.name}</span></span><Tile name={LOOKS[next.slug].icon} className="h-20 w-20 sm:h-40 sm:w-40" /></span></Link>
    </div>
  );
}
