import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { PassCard, type PassInfo } from '../PassCard.tsx';
import { FEATURES, STEPS } from '../site/content.ts';
import { DeviceDemo, ExpiryDemo, QrDemo, RestoreDemo, SealDemo, ShareDemo } from '../site/Demos.tsx';
gsap.registerPlugin(useGSAP, ScrollTrigger);

const HAND: PassInfo[] = [
  { type: 'Gym pass', title: 'Iron Yard', tone: 'ink', rows: [['Member', 'You']], code: 'GYM-0417' },
  { type: 'Boarding pass', title: 'Delhi to Goa', tone: 'card', rows: [['Seat', '14C'], ['Gate', '32']], code: 'DEL-GOI-14C' },
  { type: 'Admit one', title: 'Night Cinema', tone: 'paper', rows: [['Row', 'F'], ['Seat', '9']], code: 'CINEMA-F9' },
  { type: 'Membership', title: 'City Library', tone: 'red', rows: [['Number', '20481']], code: 'LIB-20481' },
  { type: 'Parking pass', title: 'Level 2, Bay 40', tone: 'card', rows: [['Until', '31 Mar']], code: 'PARK-240' },
];

/** A fan of passes in a pocket. They slide up once on load; choosing one pulls it out. */
function Pocket() {
  const root = useRef<HTMLDivElement>(null), [picked, setPicked] = useState(2), ready = useRef(false);
  const { contextSafe } = useGSAP({ scope: root });
  const place = contextSafe((first: boolean) => {
    const width = root.current!.clientWidth, still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    gsap.utils.toArray<HTMLElement>('.hand').forEach((el, i) => {
      const o = i - 2, up = i === picked;
      const to = { x: o * width * 0.12, rotation: up ? o * 2 : o * 7, y: up ? -width * 0.1 : Math.abs(o) ** 1.6 * width * 0.03 };
      gsap.set(el, { zIndex: up ? 10 : 5 - Math.abs(i - picked) });
      if (still) gsap.set(el, to);
      else if (first) gsap.fromTo(el, { x: 0, rotation: 0, y: width * 0.8 }, { ...to, duration: 1, delay: 0.1 + i * 0.07, ease: 'back.out(1.2)' });
      else gsap.to(el, { ...to, duration: 0.45, ease: 'power3.out', overwrite: true });
    });
  });
  useGSAP(() => {
    place(!ready.current); ready.current = true;
    const onResize = () => place(false);
    addEventListener('resize', onResize);
    return () => removeEventListener('resize', onResize);
  }, { dependencies: [picked], scope: root });
  return (
    <div ref={root} className="relative mx-auto aspect-[1/1.06] w-full max-w-[36rem] [overflow-x:visible] [overflow-y:clip]">
      {HAND.map((pass, i) => (
        <button key={pass.title} className="hand absolute left-[25%] top-[21%] w-[50%] text-left focus-visible:outline-offset-8" aria-label={`${pass.type}: ${pass.title}`} aria-pressed={i === picked} onClick={() => setPicked(i)}><PassCard pass={pass} /></button>
      ))}
      <div className="absolute inset-x-0 bottom-0 z-20 h-[27%] bg-red [mask:radial-gradient(circle_3.2rem_at_50%_0,#0000_98%,#000)]"><div className="halftone absolute inset-0 text-ink opacity-25" /><p className="title absolute inset-x-0 bottom-[18%] text-center text-lg sm:text-xl">Choose a pass</p></div>
    </div>
  );
}

const Cell = ({ slug, className, children }: { slug: string; className: string; children: ReactNode }) => {
  const f = FEATURES.find((x) => x.slug === slug)!;
  return <article className={`flex flex-col justify-between gap-8 p-6 sm:p-8 ${className}`}><div><h3 className="title text-2xl sm:text-3xl"><Link to={`/features/${slug}`} className="hover:underline hover:decoration-4 hover:underline-offset-8">{f.name}</Link></h3><p className="mt-2 max-w-md opacity-85">{f.short}.</p></div>{children}</article>;
};

/** Four tickets still joined at the perforation. On wide screens the roll feeds sideways as you scroll. */
function Roll() {
  const root = useRef<HTMLElement>(null);
  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add('(min-width: 1024px) and (prefers-reduced-motion: no-preference)', () => {
      const roll = root.current!.querySelector<HTMLElement>('.roll')!;
      const distance = () => roll.scrollWidth - innerWidth;
      gsap.to(roll, { x: () => -distance(), ease: 'none', scrollTrigger: { trigger: root.current, start: 'top 4rem', end: () => `+=${distance()}`, pin: true, scrub: 0.5, invalidateOnRefresh: true } });
    });
    return () => mm.revert();
  }, { scope: root });
  return (
    <section ref={root} className="overflow-hidden bg-ink py-20 lg:flex lg:h-[calc(100dvh-4rem)] lg:min-h-[38rem] lg:flex-col lg:justify-center lg:py-0">
      <div className="page mb-10 flex flex-wrap items-end justify-between gap-6"><h2 className="display max-w-3xl text-4xl sm:text-6xl">Set up in four steps</h2><Link className="link font-semibold" to="/how-it-works">How it works</Link></div>
      <ol className="roll flex flex-col px-5 sm:px-8 lg:w-max lg:flex-row lg:pr-[20vw]">
        {STEPS.map(([title, text], i) => (
          <li key={title} className={`relative p-7 sm:p-10 lg:h-[24rem] lg:w-[36rem] ${i % 2 ? 'bg-card' : 'bg-paper'} border-dashed border-ink text-ink max-lg:border-b-2 last:border-0 lg:border-r-4`}>
            <span className="display block text-7xl text-red lg:text-9xl">{i + 1}</span><h3 className="title mt-4 text-2xl sm:text-3xl">{title}</h3><p className="mt-3 max-w-md text-lead">{text}</p>
          </li>))}
      </ol>
    </section>
  );
}

export default function Home() {
  return (
    <>
      <section className="page grid items-center gap-x-10 gap-y-6 overflow-hidden pt-10 lg:min-h-[calc(100dvh-4rem)] lg:grid-cols-[1.15fr_1fr] lg:pt-0">
        <div>
          <h1 className="display text-[clamp(2.9rem,11.5vw,4.5rem)] lg:text-[clamp(3.5rem,6.3vw,6.25rem)]">Every pass you own. One lock.</h1>
          <p className="mt-6 max-w-lg text-lg text-ash sm:text-xl">Passwords, tickets, memberships and documents, encrypted on your device before they are saved.</p>
          <div className="mt-8 flex flex-wrap gap-3"><Link className="btn btn-red" to="/signup">Create your vault</Link><Link className="btn btn-line" to="/how-it-works">See how it works</Link></div>
        </div>
        <div className="self-end"><Pocket /></div>
      </section>

      <section className="bg-paper py-20 text-ink sm:py-28"><div className="page">
        <h2 className="display max-w-4xl text-4xl sm:text-6xl">We couldn't read your vault if we tried</h2>
        <p className="mb-10 mt-5 max-w-xl text-lg text-lead">Type something. Your browser encrypts it right here, and the version on the right is all our server would ever get.</p>
        <SealDemo />
        <p className="mt-6"><Link className="link font-semibold" to="/security">How the encryption works</Link></p>
      </div></section>

      <section className="page py-20 sm:py-28">
        <h2 className="display mb-10 max-w-3xl text-4xl sm:text-6xl">Try it before you sign up</h2>
        <div className="grid gap-3 lg:grid-cols-12">
          <Cell slug="qr-scan" className="bg-coal lg:col-span-7"><QrDemo /></Cell>
          <Cell slug="sharing" className="bg-red lg:col-span-5"><ShareDemo /></Cell>
          <Cell slug="alerts" className="border-2 border-rule lg:col-span-4"><ExpiryDemo /></Cell>
          <Cell slug="multi-device" className="bg-coal lg:col-span-8"><DeviceDemo /></Cell>
          <Cell slug="sync" className="border-2 border-rule lg:col-span-12 lg:grid lg:grid-cols-2 lg:items-center"><RestoreDemo /></Cell>
        </div>
      </section>

      <Roll />

      <section className="bg-paper py-20 text-ink sm:py-28"><div className="page grid items-end gap-8 lg:grid-cols-[1.6fr_1fr]">
        <h2 className="display text-5xl sm:text-7xl">Empty your wallet. Keep everything.</h2>
        <div><p className="text-lg text-lead">Free while we build. No card needed, and you can export and leave whenever you like.</p><Link className="btn btn-ink mt-6" to="/signup">Create your vault</Link></div>
      </div></section>
    </>
  );
}
