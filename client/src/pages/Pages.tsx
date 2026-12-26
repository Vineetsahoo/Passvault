import { useEffect, useState, type ReactNode } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Tile, type TileName } from '../icons.tsx';
import { api } from '../lib/api.ts';
import { FAQ as QUESTIONS, LEGAL, POSTS, STEPS } from '../site/content.ts';
import Keeper from '../site/Keeper.tsx';
import { Art, Layer, Pen, Scene, Torn } from '../site/Motion.tsx';
import { Field, Form, Select, TextArea } from '../ui.tsx';

const Start = ({ className = 'btn-red' }) => <Link className={`btn ${className}`} to="/signup">Create your vault</Link>;
const Accordion = ({ list }: { list: [string, string][] }) => <div className="border-t-4 border-ink">{list.map(([q, a]) => <details key={q} className="group border-b-2 border-ink"><summary className="flex min-h-20 cursor-pointer list-none items-center justify-between gap-4 py-4 hover:text-red [&::-webkit-details-marker]:hidden"><span className="title text-2xl">{q}</span><span className="display text-5xl leading-none transition-transform duration-200 group-open:rotate-45" aria-hidden="true">+</span></summary><p className="max-w-2xl pb-7 font-serif text-xl leading-snug text-lead">{a}</p></details>)}</div>;

/* ── How it works: a flight of stairs, then four sheets that stack as you climb. ── */
const SHEETS: [string, TileName][] = [['bg-paper text-ink', 'password'], ['bg-red text-paper', 'document'], ['bg-card text-ink', 'scan'], ['bg-ink text-paper', 'devices']];
export const HowItWorks = () => (
  <>
    <Scene top as="header" className="min-h-[46rem] bg-ink lg:h-[calc(100svh-4rem)] lg:min-h-[44rem]">
      <Layer y={16} depth={14} className="-inset-x-[2%] -top-[4%] bottom-[-14%] lg:left-auto lg:right-[-2%] lg:w-[68vw] lg:[mask-image:linear-gradient(90deg,#0000,#000_26%)]"><img src="/art/door.webp" alt="" className="absolute inset-0 h-full w-full object-cover object-[50%_62%] lg:object-[50%_40%]" /></Layer>
      <div className="page relative flex min-h-[inherit] flex-col justify-end pb-12 pt-10 lg:h-full lg:justify-between lg:pt-16"><h1 data-split className="display text-[24vw] max-lg:mix-blend-difference lg:max-w-[42%] lg:text-[min(10.500vw,10rem)]">Up the stairs, through the lock</h1>
        <div className="mt-6 max-w-sm bg-ink p-5 lg:mt-0"><p className="lead">Four steps, about ten minutes. You choose one password. Your browser does the locking.</p><div className="mt-5"><Start /></div></div></div>
    </Scene>
    <ol>{STEPS.map(([t, d], i) => (
      <li key={t} className="sticky top-16"><div className={`grain min-h-[30rem] border-t-2 border-ink sm:min-h-[calc(100svh-4rem)] ${SHEETS[i][0]}`}><div className="page flex min-h-[inherit] flex-col justify-between gap-10 py-10 sm:py-16"><div className="flex items-start justify-between gap-6"><span className="display text-[40vw] sm:text-[min(30vw,27rem)]">{i + 1}</span><Tile name={SHEETS[i][1]} className="h-24 w-24 sm:h-56 sm:w-56" /></div><div className="grid gap-4 lg:grid-cols-[1.4fr_1fr] lg:items-end"><h2 className="display text-6xl sm:text-8xl">{t}</h2><p className="lead max-w-md">{d}</p></div></div></div></li>))}</ol>
    <section className="relative bg-ink py-24 sm:py-32"><div className="page grid gap-8 lg:grid-cols-2"><h2 className="display text-[17vw] lg:text-[8rem]">What happens to your data</h2><div className="lead grid content-end gap-5 text-ash"><p>Your master password never leaves your device. It is turned into two separate keys: one proves who you are, the other unlocks your vault.</p><p>Each item is encrypted by itself, then sent. When you open the vault somewhere else, the scrambled copies come back and are unlocked there.</p><p><Link className="link font-semibold text-paper" to="/security">Read the full security page</Link></p></div></div></section>
  </>
);

/* ── Pricing: one real ticket, two that haven't been printed yet. ── */
const PLANS = [
  { name: 'Personal', month: '₹0', year: '₹0', text: 'Everything PassVault does today.', list: ['Passwords, passes and transactions, up to 2,000 items', 'About 18 MB of encrypted documents', 'Unlimited devices', 'Share links that close', 'Backups and security check'], ready: true },
  { name: 'Pro', month: '₹299', year: '₹2,990', text: 'For people who store a lot.', list: ['More document storage', 'Family sharing', 'Email reminders', 'Priority support'], ready: false },
  { name: 'Team', month: '₹999', year: '₹9,990', text: 'For small companies.', list: ['Everything in Pro', 'Shared vaults', 'Roles and access rules', 'Team activity log'], ready: false },
];
export function Pricing() {
  const [yearly, setYearly] = useState(false);
  return (
    <>
      <Scene top as="header" className="bg-ink pb-72 pt-14 sm:pb-80 sm:pt-20">
        <Layer y={24} depth={26} className="-left-[14%] top-[16%] w-[150vw] sm:left-[24%] sm:top-[-4%] sm:w-[84vw]"><Art name="ribbon" eager className="w-full" /></Layer>
        <div className="page relative"><h1 data-split className="display text-[36vw] sm:text-[min(25vw,23rem)]">Free today</h1><p className="lead mt-6 max-w-lg bg-ink/80">Personal is the whole product and costs nothing. Pro and Team are planned and not on sale yet, so their prices may change.</p></div>
      </Scene>
      <section className="grain on-paper bg-paper pb-20 text-ink sm:pb-28"><div className="page">
        <div className="-mt-60 grid gap-5 lg:grid-cols-[1.35fr_1fr_1fr] lg:items-end">{PLANS.map((p) => (
          <div key={p.name} className="shade"><section className={`ticket grain flex flex-col p-7 pb-0 sm:p-9 sm:pb-0 ${p.ready ? 'min-h-[40rem] bg-red text-paper' : 'min-h-[34rem] bg-card'}`} style={{ '--tear': 'calc(100% - 7rem)', '--bite': '1.100rem' } as React.CSSProperties}>
            <h2 className="display text-6xl sm:text-7xl">{p.name}</h2><p className="mt-1 font-serif text-lg">{p.text}</p>
            <p className="mt-5"><span className={`display ${p.ready ? 'text-[9rem]' : 'text-7xl'}`}>{yearly ? p.year : p.month}</span>{p.month !== '₹0' && <span className="font-serif text-lg"> a {yearly ? 'year' : 'month'}</span>}</p>
            <ul className="mt-6 grow">{p.list.map((l) => <li key={l} className={`border-t py-2.5 ${p.ready ? 'border-paper/40' : 'border-ink/25'}`}>{l}</li>)}</ul><span className="tear" />
            <div className="grid h-28 place-items-center">{p.ready ? <Start className="btn-paper w-full" /> : <Link className="btn btn-line-ink w-full" to="/contact?topic=Plans">Tell me when it's ready</Link>}</div>
          </section></div>))}</div>
        <div role="group" aria-label="Billing period" className="mt-8 inline-flex border-2 border-ink">{[['Monthly', false], ['Yearly, two months free', true]].map(([t, y]) => <button key={String(t)} aria-pressed={yearly === y} onClick={() => setYearly(Boolean(y))} className={`min-h-11 px-4 font-semibold ${yearly === y ? 'bg-ink text-paper' : ''}`}>{t}</button>)}</div>
        <div className="mt-20 grid gap-6 lg:grid-cols-[1fr_1.6fr]"><h2 className="display text-6xl sm:text-7xl">Fine print, in large print</h2><Accordion list={QUESTIONS[2][1]} /></div>
      </div></section>
    </>
  );
}

/* ── Questions: the key to everything. ── */
export const FAQ = () => (
  <>
    <Scene top as="header" className="min-h-[34rem] bg-red pb-56 pt-12 sm:min-h-[50rem] sm:pb-24 sm:pt-16">
      <div className="halftone absolute inset-x-0 bottom-0 h-1/2 text-ink opacity-25" />
      <div className="page relative"><h1 data-split className="display text-[25vw] sm:text-[min(22vw,21rem)]">Ask the<br />keeper</h1><p className="lead mt-5">Can't find yours? <Link className="link" to="/contact">Write to us</Link>.</p></div>
      <Layer y={-22} depth={44} className="-bottom-[4%] right-[-26%] w-[112vw] sm:-bottom-[24%] sm:right-[-9%] sm:w-[62vw]"><Art name="key" eager className="shade w-full" /></Layer>
    </Scene>
    <Torn className="text-red" />
    <section className="grain on-paper bg-paper py-24 text-ink sm:py-32"><div className="page grid gap-20">{QUESTIONS.map(([group, list]) => <section key={group} className="grid gap-6 lg:grid-cols-[1fr_2fr]"><h2 className="display text-6xl sm:text-7xl">{group}</h2><Accordion list={list} /></section>)}</div></section>
  </>
);

/* ── Blog: a rack of magazine covers. ── */
const COVERS: Record<string, { ground: string; art: ReactNode }> = {
  'getting-started': { ground: 'bg-red text-paper', art: <Art name="padlock" className="shade absolute -bottom-[14%] right-[-6%] w-[66%] rotate-6" /> },
  'password-habits': { ground: 'bg-paper text-ink', art: <Art name="key" className="shade absolute bottom-[4%] left-[-16%] w-[132%] -rotate-[28deg]" /> },
  'two-step-sign-in': { ground: 'bg-ink text-paper', art: <Art name="phone" className="absolute -bottom-[4%] left-[8%] w-[92%]" /> },
  'whats-new': { ground: 'bg-card text-ink', art: <><span className="absolute bottom-[14%] left-[20%] aspect-square w-[62%] rounded-full bg-red" /><Art name="mountain" className="absolute -bottom-[2%] left-[-60%] w-[230%]" /></> },
  'digital-identity': { ground: 'bg-red text-paper', art: <Keeper className="absolute -bottom-[34%] left-[6%] w-[90%]" /> },
  teams: { ground: 'bg-ink text-paper', art: <Art name="cube" className="absolute bottom-[-2%] left-[8%] w-[84%]" /> },
};
export function Blog() {
  const [category, setCategory] = useState('All');
  const shown = POSTS.filter((p) => category === 'All' || p.category === category);
  return (
    <section className="grain on-paper bg-paper pb-24 pt-10 text-ink sm:pt-14"><div className="page">
      <div className="flex flex-wrap items-end justify-between gap-6 border-b-8 border-ink pb-5"><h1 className="display text-[30vw] sm:text-[min(21vw,20rem)]">The key</h1><div className="max-w-xs"><p className="lead">Short reads on keeping your accounts and documents safe.</p><div role="group" aria-label="Category" className="mt-4 flex flex-wrap gap-2">{['All', 'Security', 'Guides', 'Updates'].map((c) => <button key={c} aria-pressed={category === c} onClick={() => setCategory(c)} className={`btn btn-small border-2 border-ink ${category === c ? 'bg-ink text-paper' : ''}`}>{c}</button>)}</div></div></div>
      <ul className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{shown.map((p) => <li key={p.slug}><Link to={`/blog/${p.slug}`} className="group block"><div className={`grain relative aspect-[3/4] overflow-hidden ${COVERS[p.slug].ground} ${COVERS[p.slug].ground.includes('bg-paper') ? 'border-2 border-ink' : ''}`} style={{ containerType: 'inline-size' }}><div className="absolute inset-0 transition-transform duration-500 ease-[cubic-bezier(.23,1,.32,1)] md:group-hover:scale-[1.04]">{COVERS[p.slug].art}</div><div className="absolute inset-x-[6cqw] top-[6cqw]"><p className="font-serif text-[4.600cqw]">{p.category}</p><h2 className="display mt-1 text-[14.500cqw]">{p.title}</h2></div></div><p className="mt-3 font-serif text-lg leading-snug group-hover:text-red">{p.excerpt}</p></Link></li>)}</ul>
    </div></section>
  );
}
export function BlogPost() {
  const { slug } = useParams(), i = POSTS.findIndex((p) => p.slug === slug);
  if (i < 0) return <NotFound />;
  const post = POSTS[i], next = POSTS[(i + 1) % POSTS.length], cover = COVERS[post.slug];
  return (
    <article className="grain on-paper bg-paper text-ink">
      <header className="grid lg:grid-cols-[1.25fr_1fr]"><div className="flex flex-col justify-end px-5 py-12 sm:px-10 lg:min-h-[40rem] lg:py-14 lg:pl-[max(2rem,calc((100vw-80rem)/2+2rem))]"><p className="font-serif text-xl">{post.category}</p><h1 className="display mt-3 text-[17vw] lg:text-[min(8.500vw,8rem)]">{post.title}</h1><p className="lead mt-6 max-w-md">{post.excerpt}</p></div><div className={`grain relative min-h-[24rem] overflow-hidden lg:min-h-0 ${cover.ground} ${cover.ground.includes('bg-paper') ? '!bg-card' : ''}`}><div className="absolute inset-0 mx-auto max-w-[34rem]">{cover.art}</div></div></header>
      <div className="mx-auto grid max-w-[38rem] gap-11 px-5 py-16 sm:py-24">{post.body.map(([h, t], k) => <section key={h}><h2 className="display text-5xl">{h}</h2><p className={`mt-4 font-serif text-[1.350rem] leading-[1.500] ${k === 0 ? 'first-letter:float-left first-letter:mr-2 first-letter:font-sans first-letter:text-[4.600rem] first-letter:font-black first-letter:leading-[0.78] first-letter:text-red' : ''}`}>{t}</p></section>)}</div>
      <Link to={`/blog/${next.slug}`} className="grain block bg-ink py-12 text-paper hover:bg-red focus-visible:-outline-offset-8"><span className="page block"><span className="font-serif text-xl">Next</span><span className="display block text-5xl sm:text-8xl">{next.title}</span></span></Link>
    </article>
  );
}

/* ── About: a long corridor and a short statement. ── */
export const About = () => (
  <>
    <Scene top as="header" className="min-h-[42rem] bg-card text-paper lg:h-[calc(100svh-4rem)] lg:min-h-[44rem]">
      <Layer y={16} depth={16} className="-inset-x-[2%] -top-[4%] bottom-[-14%]"><img src="/art/arches.webp" alt="" className="absolute inset-0 h-full w-full object-cover object-[70%_50%]" /><div className="absolute inset-0 bg-gradient-to-r from-ink/75 via-ink/45 to-transparent" /></Layer>
      <div className="page relative pt-10 sm:pt-16"><h1 data-split className="display text-[24vw] lg:text-[min(15.500vw,15rem)]">Your wallet, minus the wallet</h1></div>
    </Scene>
    <section className="grain on-paper bg-paper py-20 text-ink sm:py-32"><div className="page"><div className="max-w-5xl font-serif text-[1.700rem] leading-[1.250] sm:text-[2.900rem] sm:leading-[1.150]"><p>Tickets live in email. Membership cards live in a drawer. Passwords live in a browser, a notes app and someone's memory.</p><p className="mt-8">PassVault started as a way to put them together <span className="relative whitespace-nowrap">without handing them<Pen name="strike" className="absolute -bottom-3 left-0 h-5 w-full text-red" /></span> to anyone. The vault is encrypted in your browser, so running the service doesn't mean being able to read it.</p></div>
      <dl className="mt-20 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{([['Security first', "If a feature needs us to see your data, we don't build it that way.", 'monitoring', 'bg-red text-paper'], ['Private by default', 'No ads, no tracking, nothing sold.', 'profile', 'bg-ink text-paper'], ['Simple to use', "Good security you don't use is no security.", 'pass', 'bg-card'], ['Honest about limits', 'When something is missing, the page says so.', 'document', 'bg-ink text-paper']] as [string, string, TileName, string][]).map(([t, d, icon, c]) => <div key={t} className={`grain flex min-h-80 flex-col p-6 ${c}`}><Tile name={icon} className="h-16 w-16" /><dt className="display mt-auto text-5xl">{t}</dt><dd className="mt-3 font-serif text-lg leading-snug">{d}</dd></div>)}</dl>
      <p className="lead mt-14 max-w-2xl">It is an independent project with public source code. You can read it, question it and suggest changes. <Link className="link" to="/contact">Say hello</Link>.</p></div></section>
  </>
);

/* ── Contact: a postcard. ── */
export function Contact() {
  const topics = ['General', 'Help', 'Security', 'Plans', 'Privacy'], asked = new URLSearchParams(location.search).get('topic') ?? '';
  const [form, setForm] = useState({ name: '', email: '', topic: topics.includes(asked) ? asked : 'General', message: '' }), [sent, setSent] = useState(false);
  const set = (k: string) => (e: { target: { value: string } }) => setForm({ ...form, [k]: e.target.value });
  return (
    <Scene top className="bg-red pb-24 pt-10 sm:pb-32 sm:pt-14">
      <div className="halftone absolute inset-x-0 bottom-0 h-2/3 text-ink opacity-25" />
      <div className="page relative"><h1 data-split className="display text-[30vw] sm:text-[min(22vw,21rem)]">Drop a line</h1>
        <div className="shade mt-8"><div className="grain on-paper relative grid gap-10 bg-paper p-6 text-ink sm:p-10 lg:grid-cols-[1fr_1.15fr] lg:gap-0">
          <div className="lg:border-r-2 lg:border-dashed lg:border-ink/40 lg:pr-10"><p className="lead">Questions, problems and ideas all go to the same place.</p><p className="mt-4 max-w-sm font-serif text-lg leading-snug text-lead">We will never ask for your master password, so please don't write it here.</p><Keeper className="mt-6 hidden h-80 lg:block" /></div>
          <div className="lg:pl-10"><div className="absolute right-6 top-6 hidden rotate-3 border-[6px] border-dotted border-paper bg-ink p-1.5 lg:block"><div className="grid h-24 w-20 place-items-center bg-red"><Tile name="password" className="h-14 w-14" /></div></div>
            {sent ? <div role="status" className="lg:pt-24"><h2 className="display text-7xl">Posted</h2><p className="lead mt-4">Thanks, {form.name.split(' ')[0]}. If it needs an answer, it will come to {form.email}.</p></div> : (
              <Form paper action="Send message" busyText="Sending…" className="lg:pr-32" submit={async () => { await api('POST', '/public/contact', form); setSent(true); }}>
                <Field paper label="Name" required maxLength={100} autoComplete="name" value={form.name} onChange={set('name')} /><Field paper label="Email" type="email" required autoComplete="email" value={form.email} onChange={set('email')} />
                <Field paper label="Topic"><Select paper value={form.topic} onChange={set('topic')}>{topics.map((t) => <option key={t}>{t}</option>)}</Select></Field>
                <Field paper label="Message" className="lg:-mr-32"><TextArea paper required rows={6} maxLength={4000} value={form.message} onChange={set('message')} /></Field>
              </Form>)}</div>
        </div></div></div>
    </Scene>
  );
}

/* ── Get the app ── */
type InstallEvent = Event & { prompt: () => Promise<void> };
let installEvent: InstallEvent | null = null;
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installEvent = e as InstallEvent; });
const PLACES: [string, string][] = [['iPhone and iPad', 'Open this site in Safari, tap Share, then Add to Home Screen.'], ['Android', 'Open this site in Chrome, open the menu, then tap Add to Home screen or Install app.'], ['Windows', 'In Chrome or Edge, click the install icon at the end of the address bar.'], ['Mac', 'In Chrome, click the install icon in the address bar. In Safari, choose File, then Add to Dock.']];
export function DownloadNow() {
  const [ready, setReady] = useState(Boolean(installEvent));
  useEffect(() => { const on = () => setReady(true); addEventListener('beforeinstallprompt', on); return () => removeEventListener('beforeinstallprompt', on); }, []);
  return (
    <>
      <Scene top as="header" className="on-paper min-h-[54rem] bg-card text-ink lg:min-h-[50rem]">
        <Layer y={8} className="-top-[10%] bottom-[-20%] left-0 w-[46%] lg:left-auto lg:right-0 lg:w-[38%]"><div className="absolute inset-0 bg-ink" /></Layer>
        <Layer y={-12} depth={34} className="-bottom-[3%] left-[2%] w-[96vw] lg:left-auto lg:right-[3%] lg:w-[min(52vw,52rem)]"><Art name="phone" eager className="w-full" /></Layer>
        <div className="page relative pt-12 sm:pt-16"><h1 data-split className="display text-[26vw] max-lg:text-red lg:max-w-[60%] lg:text-[min(17vw,16rem)]">No app store</h1><div className="mt-6 max-w-sm bg-paper p-5"><p className="lead">PassVault installs straight from your browser and opens in its own window. There is no App Store or Play Store version yet.</p><div className="mt-5">{ready ? <button className="btn btn-red" onClick={async () => { await installEvent?.prompt(); installEvent = null; setReady(false); }}>Install PassVault</button> : <Start />}</div></div></div>
      </Scene>
      <ul className="grid sm:grid-cols-2">{PLACES.map(([t, d], i) => <li key={t} className={`grain min-h-72 p-7 sm:p-12 ${['bg-paper text-ink', 'bg-red text-paper', 'bg-ink text-paper', 'bg-card text-ink'][i]}`}><h2 className="display text-6xl sm:text-8xl">{t}</h2><p className="lead mt-5 max-w-md">{d}</p></li>)}</ul>
    </>
  );
}

/* ── The small print, each with its own object. ── */
const STILL: Record<keyof typeof LEGAL, { ground: string; art: ReactNode }> = {
  terms: { ground: 'bg-ink text-paper', art: <Art name="hourglass" eager className="shade absolute -bottom-[16%] right-[4%] w-[44vw] max-w-[22rem] lg:right-[12%]" /> },
  privacy: { ground: 'bg-red text-paper', art: <Keeper className="absolute -bottom-[34%] right-[-6%] w-[62vw] max-w-[34rem] lg:right-[5%]" /> },
  cookies: { ground: 'bg-card text-ink', art: <div className="absolute right-[-6%] top-[42%] w-[74vw] max-w-[32rem] lg:right-[8%] lg:top-[8%] [mask:radial-gradient(circle_at_86%_14%,#0000_24%,#000_24.500%)]"><Art name="moon" eager className="w-full" /></div> },
  security: { ground: 'bg-ink text-paper', art: <Art name="safe" eager className="absolute -bottom-[10%] right-[-8%] w-[66vw] max-w-[36rem] lg:right-[5%]" /> },
};
export const LegalPage = ({ page }: { page: keyof typeof LEGAL }) => {
  const doc = LEGAL[page], id = (t: string) => t.toLowerCase().replace(/[^a-z]+/g, '-');
  return (
    <>
      <Scene top as="header" className={`min-h-[40rem] pb-16 pt-12 sm:pt-16 ${STILL[page].ground}`}><div aria-hidden="true">{STILL[page].art}</div><div className="page relative"><h1 data-split className="display max-w-[80%] text-[21vw] sm:max-w-[62%] sm:text-[min(14vw,13rem)]">{doc.title}</h1><p className="lead mt-6 max-w-[15rem] sm:max-w-sm">{doc.intro}</p></div></Scene>
      <section className="grain on-paper bg-paper py-16 text-ink sm:py-24"><div className="page grid gap-12 lg:grid-cols-[16rem_1fr]">
        <nav aria-label="On this page" className="lg:sticky lg:top-24 lg:self-start"><p className="font-bold">On this page</p><ul className="mt-2">{doc.sections.map(([t]) => <li key={t}><a className="inline-flex min-h-9 items-center text-lead hover:text-red hover:underline" href={`#${id(t)}`}>{t}</a></li>)}</ul></nav>
        <div className="max-w-2xl"><p className="mb-8 text-lead">Last updated 27 December 2026</p>{doc.sections.map(([t, ps]) => <section key={t} id={id(t)} className="mb-12 scroll-mt-24"><h2 className="display mb-4 text-4xl sm:text-5xl">{t}</h2>{ps.map((p) => <p key={p} className="mb-3 font-serif text-xl leading-snug">{p}</p>)}</section>)}</div>
      </div></section>
    </>
  );
};

export function NotFound() {
  const navigate = useNavigate();
  return (
    <Scene top className="flex min-h-[calc(100svh-4rem)] items-center bg-ink py-16"><div className="page relative"><Layer depth={50} className="right-[-10%] top-[-10%] w-[70vw] sm:right-[-4%] sm:w-[40vw]"><Art name="moon" eager className="w-full" /></Layer><h1 className="filled display relative text-[34vw] sm:text-[min(27vw,26rem)]">Lost<br />ticket</h1>
      <Layer depth={150} className="right-[-6%] top-[52%] w-[60vw] sm:right-[2%] sm:w-[34vw]"><Art name="key" eager className="shade w-full rotate-[18deg]" /></Layer>
      <p className="lead relative mt-6 max-w-sm">The link may be old, or the address may have a typo.</p><div className="relative mt-5 flex gap-3"><button className="btn btn-red" onClick={() => navigate(-1)}>Go back</button><Link className="btn btn-line bg-ink" to="/">Home</Link></div></div></Scene>
  );
}
