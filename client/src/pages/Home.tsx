import { lazy, Suspense, useRef, useState, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Tile, type TileName } from '../icons.tsx';
import { PassCard, type PassInfo } from '../PassCard.tsx';
import { FEATURES } from '../site/content.ts';
import Ascii from '../site/Ascii.tsx';
import Bento from '../site/Bento.tsx';
import Coverflow from '../site/Coverflow.tsx';
import Velocity from '../site/Velocity.tsx';
import { DeviceDemo, ExpiryDemo, QrDemo, RestoreDemo, SealDemo, ShareDemo } from '../site/Demos.tsx';
import { Art, gsap, Layer, Pen, Scene, ScrollTrigger, useGSAP } from '../site/Motion.tsx';
import { LOOKS } from '../site/Posters.tsx';
import TextLoop from '../vendor/reactbits/TextLoop.jsx';

/**
 * Every piece is measured in units of the headline, so the art keeps its distance from the words
 * on any screen shape. The headline is drawn last and nothing covers it.
 */
const Hero = () => (
  <Scene top as="header" className="on-paper min-h-[70rem] bg-paper text-ink [--f:31vw] sm:min-h-[44rem] sm:[--f:min(16.500vw,17rem,28svh)] lg:h-[calc(100svh-4rem)] lg:max-h-[62rem] lg:min-h-[41rem]">
    <div className="sm:hidden">
      <Layer y={16} depth={14} className="bottom-[12%] left-[8%] w-[84vw]"><div className="aspect-square rounded-full bg-red" /></Layer>
      <Layer y={34} className="-left-[12%] top-[59%] w-[130vw]"><Art name="ribbon" eager className="w-full opacity-95" /></Layer>
      <Layer y={-10} className="bottom-[11%] left-[24%] w-[54vw]"><Art name="padlock" eager className="shade w-full" /></Layer>
      <Layer className="-bottom-[9%] -left-[5%] w-[210vw]"><Art name="mountain" eager className="w-full" /></Layer>
    </div>
    <Layer y={14} depth={-14} className="-right-[2%] top-[calc(2.5rem-var(--f)*0.25)] hidden w-[calc(var(--f)*5.9)] sm:block"><Art name="ribbon" eager className="w-full" /></Layer>
    <div className="page relative hidden pt-10 text-[length:var(--f)] sm:block"><div className="relative">
      <Layer y={10} depth={12} className="left-[3.3em] top-[0.42em] w-[2.35em]"><div className="aspect-square rounded-full bg-red" /></Layer>
      <Layer y={8} depth={20} className="left-[3.98em] top-[0.9em] w-[1.25em]"><Art name="padlock" eager className="shade w-full" /></Layer>
      <Layer y={4} depth={30} className="left-[2.35em] top-[1.92em] w-[1.05em]"><Art name="key" eager className="shade w-full -rotate-[10deg]" /></Layer>
    </div></div>
    <Layer y={3} depth={8} className="-left-[5%] top-[max(calc(2.5rem+var(--f)*1.84),calc(100%-36vw))] hidden w-[110vw] sm:block"><Art name="mountain" eager className="w-full" /></Layer>
    <div className="page pointer-events-none relative z-10 pt-9 sm:absolute sm:inset-x-0 sm:top-0 sm:pt-10"><h1 data-split aria-label="Every pass. One lock." className="display text-[length:var(--f)] sm:whitespace-nowrap">Every pass.<br />One lock.</h1></div>
    <div className="page relative z-10 mt-6 sm:absolute sm:inset-x-0 sm:bottom-[max(2.5rem,4vw)] sm:mt-0"><div className="hero-card max-w-[21rem] sm:max-w-sm sm:bg-paper sm:p-6">
      <p className="lead">Passwords, tickets, memberships and documents, encrypted on your device before they are saved.</p>
      <div className="mt-5 flex flex-wrap gap-3"><Link className="btn btn-red" to="/signup">Create your vault</Link><Link className="btn btn-line-ink bg-paper" to="/how-it-works">See how</Link></div>
    </div></div>
  </Scene>
);

/** Two printed bands cross over the edge between paper and dark. Drag them, or let scrolling push them. */
const Bands = () => (
  <div className="relative z-20 -mb-[34vw] -mt-[43vw] overflow-x-clip sm:-mb-[15vw] sm:-mt-[20.500vw]">
    <TextLoop className="!w-[210vw] -translate-x-[26%] sm:!w-full sm:translate-x-0" text="Every pass, one lock" separator="●" shape="wave" curviness={16} cross crossAngle={7} crossColor="#F1EADF" ribbonColor="#C4121A" color="#F1EADF" ribbonWidth={62} fontSize={40} fontWeight={900} letterSpacing={0} speed={70} scrollBoost={0.5} draggable />
  </div>
);

/** The headline is a window onto encrypted text. The key drifts across and never fits. */
const Unreadable = () => (
  <>
    <Scene className="bg-ink pb-8 pt-36 sm:pb-16 sm:pt-[15vw]">
      <div className="page relative">
        <Layer y={-22} depth={40} className="right-[-18%] top-[-24%] w-[70vw] sm:right-[-6%] sm:top-[-20%] sm:w-[36vw]"><Art name="moon" className="w-full" /></Layer>
        <h2 className="filled display relative text-[29vw] leading-[0.82] sm:text-[min(24vw,23rem)]">We can't<br />read it.</h2>
        <Layer y={-40} depth={110} className="right-[-24%] top-[100%] w-[60vw] sm:right-[-2%] sm:top-[92%] sm:w-[30vw]"><Art name="key" className="shade w-full rotate-[14deg]" /></Layer>
        <p className="lead relative mt-8 max-w-xl text-ash">Not won't. Can't. Your browser locks everything before sending it, and the only key stays with you.</p>
      </div>
    </Scene>
    <section className="grain bg-ink pb-24 sm:pb-32"><div className="page"><SealDemo /><p className="mt-5"><Link className="link font-semibold" to="/security">How the encryption works</Link></p></div></section>
  </>
);

/** The same padlock, as the server sees it. */
const Leak = () => (
  <section className="grain ember overflow-clip text-paper"><div className="page grid items-center gap-8 py-20 sm:py-28 lg:grid-cols-[1.250fr_1fr]">
    <Ascii src="/art/padlock.webp" className="h-[32rem] w-full touch-pan-y sm:h-[44rem]" />
    <div><h2 className="display text-[19vw] sm:text-[min(9.500vw,9rem)]">All a thief would get</h2><p className="lead mt-6 max-w-md">If someone stole our whole database tonight, this is what they'd take home. Stir it with your pointer or finger. It still won't open.</p></div>
  </div></section>
);

const Cell = ({ slug, className, children }: { slug: string; className: string; children: ReactNode }) => {
  const f = FEATURES.find((x) => x.slug === slug)!;
  return <article className={`lit grain flex flex-col justify-between gap-8 p-6 sm:p-8 ${className}`}><Link to={`/features/${slug}`} className="flex items-start gap-4"><Tile name={LOOKS[slug].icon} className="h-14 w-14 sm:h-16 sm:w-16" /><span><h3 className="display text-4xl sm:text-5xl">{f.name}</h3><span className="mt-1.5 block font-serif text-lg leading-snug">{f.short}</span></span></Link>{children}</article>;
};

const STRUNG: PassInfo[] = [
  { type: 'Boarding pass', title: 'Delhi to Goa', tone: 'paper', rows: [['Seat', '14C'], ['Gate', '32']], code: 'DEL-GOI-14C' },
  { type: 'Gym pass', title: 'Iron Yard', tone: 'red', rows: [['Member', '0417']], code: 'GYM-0417' },
  { type: 'Admit one', title: 'Night Cinema', tone: 'ink', rows: [['Row', 'F'], ['Seat', '9']], code: 'CINEMA-F9' },
  { type: 'Membership', title: 'City Library', tone: 'paper', rows: [['Number', '20481']], code: 'LIB-20481' },
  { type: 'Parking pass', title: 'Level 2, Bay 40', tone: 'red', rows: [['Until', '31 Mar']], code: 'PARK-240' },
  { type: 'Warranty', title: 'Desk lamp', tone: 'ink', rows: [['Until', '2028']], code: 'LAMP-2028' },
  { type: 'Loyalty card', title: 'Corner Coffee', tone: 'paper', rows: [['Stamps', '7 of 10']], code: 'COFFEE-7' },
];
/** Passes pegged to a wire. Scrolling pulls the wire, and the passes swing with the speed of the pull. */
function Line() {
  const root = useRef<HTMLElement>(null);
  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const rest = () => swing.forEach((q, i) => q(((i * 37) % 7) - 3));
      const line = root.current!.querySelector<HTMLElement>('.wire')!, cards = gsap.utils.toArray<HTMLElement>('.peg');
      const swing = cards.map((c, i) => gsap.quickTo(c, 'rotation', { duration: 1.1 + (i % 3) * 0.15, ease: 'elastic.out(1, 0.45)' }));
      gsap.fromTo(line, { x: () => innerWidth * 0.12 }, { x: () => -(line.scrollWidth - innerWidth * 0.86), ease: 'none', scrollTrigger: { trigger: root.current, start: 'top bottom', end: 'bottom top', scrub: 0.6, invalidateOnRefresh: true, onUpdate: (s: ScrollTrigger) => { const v = gsap.utils.clamp(-13, 13, -s.getVelocity() / 160); swing.forEach((q, i) => q(v + ((i * 37) % 7) - 3)); } } });
      rest(); ScrollTrigger.addEventListener('scrollEnd', rest);
      return () => ScrollTrigger.removeEventListener('scrollEnd', rest);
    });
    return () => mm.revert();
  }, { scope: root });
  return (
    <section ref={root} className="grain on-paper overflow-clip bg-card pb-24 pt-24 text-ink sm:pb-32 sm:pt-36">
      <div className="page grid gap-6 lg:grid-cols-[1.5fr_1fr] lg:items-end"><h2 className="display text-[19vw] sm:text-[min(12vw,11rem)]">Hang it all in one place</h2><p className="lead max-w-md">Tickets, memberships, warranties, the coffee card with seven stamps. If it has a code or a date, it belongs here.</p></div>
      <div className="relative mt-16" aria-hidden="true"><svg viewBox="0 0 100 6" preserveAspectRatio="none" className="absolute inset-x-0 top-0 h-6 w-full"><path d="M0 1Q50 6 100 1" fill="none" stroke="#100E0D" strokeWidth="2" vectorEffect="non-scaling-stroke" /></svg>
        <div className="wire flex w-max gap-7 px-5 pt-3 sm:gap-12">{STRUNG.map((p, i) => <div key={p.title} className="peg relative w-44 origin-top pt-4 sm:w-60" style={{ marginTop: `${Math.sin((i / 6) * Math.PI) * 12}px` }}><span className="absolute left-1/2 top-0 z-10 h-9 w-3 -translate-x-1/2 bg-ink" /><PassCard pass={p} /></div>)}</div>
      </div>
    </section>
  );
}

const LABEL: Partial<Record<TileName, string>> = { home: 'Home', password: 'Passwords', pass: 'Passes', document: 'Documents', sharing: 'Sharing', notifications: 'Alerts', monitoring: 'Security check', backup: 'Backups', devices: 'Devices', profile: 'Profile', settings: 'Settings', scan: 'Scanner' };
const NAMES = Object.keys(LABEL) as TileName[];
/** The heading is marked in red, one line after the other. The icons run below it without words, so nothing competes. */
function Family() {
  const root = useRef<HTMLElement>(null);
  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => { gsap.from('.marked', { clipPath: 'inset(0 100% 0 0)', duration: 0.7, stagger: 0.16, ease: 'power3.inOut', scrollTrigger: { trigger: root.current, start: 'top 65%', once: true } }); });
    return () => mm.revert();
  }, { scope: root });
  const row = (from: number) => [...NAMES.slice(from), ...NAMES.slice(0, from)].map((n) => <span key={n} className="pr-4 sm:pr-6"><Tile name={n} className="h-24 w-24 sm:h-36 sm:w-36" /></span>);
  return (
    <section ref={root} className="grain overflow-clip bg-ink py-24 sm:py-32">
      <div className="page"><h2 aria-label="Everyone here keeps secrets" className="display text-[14vw] sm:text-[min(11.500vw,10.500rem)]">{['Everyone here', 'keeps secrets'].map((line) => <span key={line} className="marked block w-fit whitespace-nowrap bg-red px-[0.1em] pb-[0.05em] pt-[0.1em]">{line}</span>)}</h2><p className="lead mt-8 max-w-lg text-paper">Twelve keepers, one for every part of your vault. Scroll faster and they run.</p></div>
      <div role="img" aria-label={`Icons for ${Object.values(LABEL).join(', ')}`}><Velocity className="mt-14 grid gap-4 sm:gap-6" rows={[row(0), row(4), row(8)]} /></div>
    </section>
  );
}

const FlexCarousel = lazy(() => import('../vendor/reactbits/FlexCarousel.jsx'));
const REEL = FEATURES.map((f) => ({ src: `/art/poster-${f.slug}.webp`, alt: `Poster: ${f.name}`, title: f.name, subtitle: f.short }));
/** The posters on a bending strip. Without WebGL 2, or with motion turned down, the plain cover flow does the same job. */
function Reel() {
  const navigate = useNavigate();
  const [bends] = useState(() => { try { return !matchMedia('(prefers-reduced-motion: reduce)').matches && Boolean(document.createElement('canvas').getContext('webgl2')); } catch { return false; } });
  const [small] = useState(() => innerWidth < 640);
  if (!bends) return <Coverflow features={FEATURES} />;
  return (
    <>
      <div className="-mt-10 h-[39rem] sm:-my-16 sm:h-[54rem]"><Suspense fallback={null}><FlexCarousel className="reel" items={REEL} preset="liquid" intro="deal" cardHeight={small ? 0.56 : 0.54} bend={small ? 0.24 : 0.27} gap={14} dispersion={0.35} squeeze={0.18} captureWheel={false} focusOnClick={false} onSelect={(i) => navigate(`/features/${FEATURES[i].slug}`)} /></Suspense></div>
      <p className="relative px-5 text-center font-serif text-lg">Drag the strip. Press the middle poster to open it. <Link className="link" to="/features">See them all</Link></p>
    </>
  );
}

export default function Home() {
  return (
    <>
      <Hero />
      <Bands />
      <Unreadable />
      <Leak />
      <section className="grain overflow-clip ember-top pb-24 pt-20 sm:pb-32 sm:pt-28"><div className="page mb-12 text-center sm:mb-16"><h2 className="display text-[21vw] sm:text-[min(13vw,12rem)]">Six good reasons</h2></div><Reel /></section>
      <section className="grain on-paper relative bg-paper py-24 text-ink sm:py-32">
        <div className="page">
          <div className="relative mb-12 w-fit"><h2 className="display text-[19vw] sm:text-[min(12vw,11rem)]">Go on, touch it</h2><Pen name="strike" className="absolute -bottom-6 left-0 h-10 w-full text-red" /></div>
          <Bento className="grid gap-3 text-paper lg:grid-cols-12">
            <Cell slug="qr-scan" className="bg-ink lg:col-span-7"><QrDemo /></Cell>
            <Cell slug="sharing" className="bg-red lg:col-span-5"><ShareDemo /></Cell>
            <Cell slug="alerts" className="bg-card text-ink lg:col-span-4"><ExpiryDemo /></Cell>
            <Cell slug="multi-device" className="bg-ink lg:col-span-8"><DeviceDemo /></Cell>
            <Cell slug="sync" className="bg-ink lg:col-span-12 lg:grid lg:grid-cols-2 lg:items-center"><RestoreDemo /></Cell>
          </Bento>
        </div>
      </section>
      <Line />
      <Family />
      <Scene className="on-paper min-h-[44rem] bg-paper text-ink lg:min-h-[52rem]">
        <Layer y={10} className="inset-x-0 -top-[14%] h-[128%]"><img src="/art/arches.webp" alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover object-[60%_50%]" /><div className="absolute inset-0 bg-gradient-to-r from-ink/75 via-ink/45 to-transparent" /></Layer>
        <div className="page relative flex min-h-[inherit] flex-col justify-between py-16 sm:py-24">
          <h2 data-split className="display max-w-5xl text-[25vw] text-paper sm:text-[min(15vw,14rem)]">Empty your wallet</h2>
          <div className="max-w-md bg-paper p-6 sm:p-8"><p className="lead">Free while we build. No card needed. Export everything and leave whenever you like.</p><Link className="btn btn-red mt-5" to="/signup">Create your vault</Link></div>
        </div>
      </Scene>
    </>
  );
}
