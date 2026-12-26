import { useEffect, useState, type ReactNode } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../lib/api.ts';
import { FAQ as QUESTIONS, FEATURES, LEGAL, POSTS, STEPS } from '../site/content.ts';
import { DEMOS } from '../site/Demos.tsx';
import { Field, Form, Select, TextArea } from '../ui.tsx';

const Head = ({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) => (
  <header className="page pb-12 pt-14 sm:pb-16 sm:pt-24"><h1 className="display max-w-5xl text-[clamp(2.6rem,9vw,6rem)]">{title}</h1>{children && <p className="mt-6 max-w-2xl text-lg text-ash sm:text-xl">{children}</p>}{action && <div className="mt-8 flex flex-wrap gap-3">{action}</div>}</header>
);
const Paper = ({ children, className = '' }: { children: ReactNode; className?: string }) => <section className="bg-paper py-14 text-ink sm:py-20"><div className={`page ${className}`}>{children}</div></section>;
const Start = ({ text = 'Create your vault' }) => <Link className="btn btn-red" to="/signup">{text}</Link>;
const Accordion = ({ list }: { list: [string, string][] }) => <div className="border-t-2 border-ink">{list.map(([q, a]) => <details key={q} className="group border-b border-ink"><summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-4 py-3 text-lg font-bold hover:text-red [&::-webkit-details-marker]:hidden">{q}<span className="title text-2xl transition-transform group-open:rotate-45" aria-hidden="true">+</span></summary><p className="max-w-2xl pb-6 text-lead">{a}</p></details>)}</div>;

export const Features = () => (
  <>
    <Head title="Everything it does" action={<Start />}>Six features, each with something you can try on its page.</Head>
    <Paper><ul className="border-t-2 border-ink">{FEATURES.map((f) => <li key={f.slug}><Link to={`/features/${f.slug}`} className="group grid gap-x-8 gap-y-1 border-b border-ink py-6 transition-colors hover:bg-ink hover:px-5 hover:text-paper sm:grid-cols-[1.2fr_1fr] sm:items-center sm:py-8"><span className="display text-3xl sm:text-5xl">{f.name}</span><span className="text-lg text-lead group-hover:text-paper">{f.short}</span></Link></li>)}</ul></Paper>
  </>
);
export function FeaturePage() {
  const { slug } = useParams(), i = FEATURES.findIndex((f) => f.slug === slug);
  if (i < 0) return <NotFound />;
  const f = FEATURES[i], next = FEATURES[(i + 1) % FEATURES.length], Demo = DEMOS[f.slug];
  return (
    <>
      <Head title={f.title} action={<><Start /><Link className="btn btn-line" to={f.app}>Open {f.appName}</Link></>}>{f.intro}</Head>
      <section className="page pb-16 sm:pb-24"><div key={f.slug} className={f.slug === 'secure-storage' ? '' : 'panel mx-auto max-w-3xl p-6 sm:p-10'}><Demo /></div></section>
      <Paper><dl className="grid gap-x-10 border-t-2 border-ink md:grid-cols-3">{f.points.map(([t, d]) => <div key={t} className="border-b border-card py-7 md:border-0"><dt className="title text-2xl">{t}</dt><dd className="mt-2 text-lead">{d}</dd></div>)}</dl></Paper>
      <Link to={`/features/${next.slug}`} className="block bg-card py-10 text-ink transition-colors hover:bg-ink hover:text-paper"><span className="page block"><span>Next</span><span className="display block text-3xl sm:text-5xl">{next.name}</span></span></Link>
    </>
  );
}
export const HowItWorks = () => (
  <>
    <Head title="Four steps, about ten minutes" action={<Start />}>You choose one password. Your browser does the locking.</Head>
    <Paper><ol className="border-t-2 border-ink">{STEPS.map(([t, d], i) => <li key={t} className="grid gap-x-8 gap-y-2 border-b border-ink py-8 sm:grid-cols-[8rem_1fr_1fr] sm:items-baseline"><span className="display text-6xl text-red">{i + 1}</span><h2 className="title text-2xl sm:text-3xl">{t}</h2><p className="text-lead">{d}</p></li>)}</ol></Paper>
    <section className="page grid gap-8 py-16 sm:py-24 lg:grid-cols-2"><h2 className="display text-4xl sm:text-5xl">What happens to your data</h2><div className="grid gap-5 text-lg text-ash"><p>Your master password never leaves your device. It is turned into two separate keys: one proves who you are, the other unlocks your vault.</p><p>Each item is encrypted by itself, then sent. When you open the vault somewhere else, the scrambled copies come back and are unlocked there.</p><p><Link className="link font-semibold text-paper" to="/security">Read the full security page</Link></p></div></section>
  </>
);

const PLANS = [
  { name: 'Personal', month: '₹0', year: '₹0', text: 'Everything PassVault does today.', list: ['Passwords, passes and transactions, up to 2,000 items', 'About 18 MB of encrypted documents', 'Unlimited devices', 'Share links that close', 'Backups and security check'], ready: true },
  { name: 'Pro', month: '₹299', year: '₹2,990', text: 'For people who store a lot.', list: ['More document storage', 'Family sharing', 'Email reminders', 'Priority support'], ready: false },
  { name: 'Team', month: '₹999', year: '₹9,990', text: 'For small companies.', list: ['Everything in Pro', 'Shared vaults', 'Roles and access rules', 'Team activity log'], ready: false },
];
export function Pricing() {
  const [yearly, setYearly] = useState(false);
  return (
    <>
      <Head title="Free today">Personal is the whole product and costs nothing. Pro and Team are planned and not on sale yet, so their prices may change.</Head>
      <Paper>
        <div role="group" aria-label="Billing period" className="mb-8 inline-flex border-2 border-ink">{[['Monthly', false], ['Yearly, two months free', true]].map(([t, y]) => <button key={String(t)} aria-pressed={yearly === y} onClick={() => setYearly(Boolean(y))} className={`min-h-11 px-4 font-semibold ${yearly === y ? 'bg-ink text-paper' : ''}`}>{t}</button>)}</div>
        <div className="grid gap-px border-2 border-ink bg-ink lg:grid-cols-[1.4fr_1fr_1fr]">{PLANS.map((p) => (
          <section key={p.name} className={`flex flex-col p-6 sm:p-8 ${p.ready ? 'bg-red text-paper' : 'bg-paper'}`}>
            <h2 className="title text-2xl">{p.name}</h2><p className={p.ready ? '' : 'text-lead'}>{p.text}</p>
            <p className="mt-6"><span className={`display ${p.ready ? 'text-7xl' : 'text-5xl'}`}>{yearly ? p.year : p.month}</span>{p.month !== '₹0' && <span className="text-lead"> a {yearly ? 'year' : 'month'}</span>}</p>
            <ul className="my-7 grow">{p.list.map((l) => <li key={l} className={`border-t py-2.5 ${p.ready ? 'border-paper/40' : 'border-card'}`}>{l}</li>)}</ul>
            {p.ready ? <Link className="btn btn-paper hover:!bg-ink" to="/signup">Create your vault</Link> : <Link className="btn btn-line-ink" to="/contact?topic=Plans">Tell me when it's ready</Link>}
          </section>))}</div>
      </Paper>
      <Paper className="!pt-0"><h2 className="title mb-5 text-3xl">Questions about plans</h2><Accordion list={QUESTIONS[2][1]} /></Paper>
    </>
  );
}
export const FAQ = () => (
  <><Head title="Questions">Can't find yours? <Link className="link text-paper" to="/contact">Ask us</Link>.</Head>
    <Paper className="grid gap-14">{QUESTIONS.map(([group, list]) => <section key={group} className="grid gap-4 lg:grid-cols-[1fr_2fr]"><h2 className="title text-3xl">{group}</h2><Accordion list={list} /></section>)}</Paper></>
);
export function Blog() {
  const [category, setCategory] = useState('All');
  const shown = POSTS.filter((p) => category === 'All' || p.category === category);
  return (
    <><Head title="Blog">Short guides on keeping your accounts and documents safe.</Head>
      <Paper><div role="group" aria-label="Category" className="mb-8 flex flex-wrap gap-2">{['All', 'Security', 'Guides', 'Updates'].map((c) => <button key={c} aria-pressed={category === c} onClick={() => setCategory(c)} className={`btn btn-small border-2 border-ink ${category === c ? 'bg-ink text-paper' : ''}`}>{c}</button>)}</div>
        <ul className="grid border-l-2 border-t-2 border-ink md:grid-cols-2">{shown.map((p) => <li key={p.slug} className="border-b-2 border-r-2 border-ink"><Link to={`/blog/${p.slug}`} className="group flex h-full min-h-56 flex-col p-6 transition-colors hover:bg-ink hover:text-paper sm:p-8"><span>{p.category}</span><span className="title mt-auto pt-10 text-2xl sm:text-3xl">{p.title}</span><span className="mt-2 text-lead group-hover:text-paper">{p.excerpt}</span></Link></li>)}</ul></Paper></>
  );
}
export function BlogPost() {
  const { slug } = useParams(), i = POSTS.findIndex((p) => p.slug === slug);
  if (i < 0) return <NotFound />;
  const post = POSTS[i], next = POSTS[(i + 1) % POSTS.length];
  return (
    <><Head title={post.title}>{post.excerpt}</Head>
      <Paper><article className="mx-auto grid max-w-2xl gap-9 text-lg">{post.body.map(([h, t]) => <section key={h}><h2 className="title mb-2 text-2xl">{h}</h2><p>{t}</p></section>)}<p className="border-t-2 border-ink pt-6">Next: <Link className="link font-semibold" to={`/blog/${next.slug}`}>{next.title}</Link></p></article></Paper></>
  );
}
export const About = () => (
  <><Head title="Your wallet, minus the wallet" action={<Link className="btn btn-line" to="/contact">Get in touch</Link>}>PassVault keeps the things you carry and the things you log in with in one locked place.</Head>
    <Paper className="grid gap-12 lg:grid-cols-[1.3fr_1fr]"><div className="grid gap-5 text-xl leading-relaxed"><p>Tickets live in email. Membership cards live in a drawer. Passwords live in a browser, a notes app and someone's memory. PassVault started as a way to put them together without handing them to anyone.</p><p>That second part shaped the design. The vault is encrypted in your browser, so running the service doesn't mean being able to read it.</p><p>It is an independent project with public source code. You can read it, question it and suggest changes.</p></div>
      <dl className="border-t-2 border-ink">{[['Security first', 'If a feature needs us to see your data, we don\'t build it that way.'], ['Private by default', 'No ads, no tracking, nothing sold.'], ['Simple to use', 'Good security you don\'t use is no security.'], ['Honest about limits', 'When something is missing, the page says so.']].map(([t, d]) => <div key={t} className="border-b border-ink py-5"><dt className="title text-xl">{t}</dt><dd className="mt-1 text-lead">{d}</dd></div>)}</dl></Paper></>
);
export function Contact() {
  const topics = ['General', 'Help', 'Security', 'Plans', 'Privacy'];
  const [form, setForm] = useState({ name: '', email: '', topic: topics.includes(new URLSearchParams(location.search).get('topic') ?? '') ? new URLSearchParams(location.search).get('topic')! : 'General', message: '' }), [sent, setSent] = useState(false);
  const set = (k: string) => (e: { target: { value: string } }) => setForm({ ...form, [k]: e.target.value });
  return (
    <><Head title="Contact">Questions, problems and ideas all go to the same place. We will never ask for your master password, so please don't include it.</Head>
      <Paper><div className="mx-auto max-w-2xl">{sent ? <div role="status"><h2 className="display text-4xl">Message sent</h2><p className="mt-4 text-lg text-lead">Thanks, {form.name.split(' ')[0]}. If it needs an answer, it will come to {form.email}.</p></div> : (
        <Form paper action="Send message" busyText="Sending…" submit={async () => { await api('POST', '/public/contact', form); setSent(true); }}>
          <div className="grid gap-5 sm:grid-cols-2"><Field paper label="Name" required maxLength={100} autoComplete="name" value={form.name} onChange={set('name')} /><Field paper label="Email" type="email" required autoComplete="email" value={form.email} onChange={set('email')} /></div>
          <Field paper label="Topic"><Select paper value={form.topic} onChange={set('topic')}>{topics.map((t) => <option key={t}>{t}</option>)}</Select></Field>
          <Field paper label="Message"><TextArea paper required rows={6} maxLength={4000} value={form.message} onChange={set('message')} /></Field>
        </Form>)}</div></Paper></>
  );
}
type InstallEvent = Event & { prompt: () => Promise<void> };
let installEvent: InstallEvent | null = null;
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installEvent = e as InstallEvent; });
export function DownloadNow() {
  const [ready, setReady] = useState(Boolean(installEvent));
  useEffect(() => { const on = () => setReady(true); addEventListener('beforeinstallprompt', on); return () => removeEventListener('beforeinstallprompt', on); }, []);
  return (
    <><Head title="Get the app" action={ready ? <button className="btn btn-red" onClick={async () => { await installEvent?.prompt(); installEvent = null; setReady(false); }}>Install PassVault</button> : <Start />}>PassVault installs from your browser and opens in its own window. There is no App Store or Play Store version yet.</Head>
      <Paper><ul className="grid border-l-2 border-t-2 border-ink sm:grid-cols-2">{[['iPhone and iPad', 'Open this site in Safari, tap Share, then Add to Home Screen.'], ['Android', 'Open this site in Chrome, open the menu, then tap Add to Home screen or Install app.'], ['Windows', 'In Chrome or Edge, click the install icon at the end of the address bar.'], ['Mac', 'In Chrome, click the install icon in the address bar. In Safari, choose File, then Add to Dock.']].map(([t, d]) => <li key={t} className="border-b-2 border-r-2 border-ink p-6 sm:p-9"><h2 className="title text-2xl sm:text-3xl">{t}</h2><p className="mt-3 text-lead">{d}</p></li>)}</ul></Paper></>
  );
}
export const LegalPage = ({ page }: { page: keyof typeof LEGAL }) => {
  const doc = LEGAL[page], id = (t: string) => t.toLowerCase().replace(/[^a-z]+/g, '-');
  return (
    <><Head title={doc.title}>{doc.intro}</Head>
      <Paper className="grid gap-12 lg:grid-cols-[16rem_1fr]">
        <nav aria-label="On this page" className="lg:sticky lg:top-24 lg:self-start"><p className="font-bold">On this page</p><ul className="mt-2">{doc.sections.map(([t]) => <li key={t}><a className="inline-flex min-h-9 items-center text-lead hover:text-red hover:underline" href={`#${id(t)}`}>{t}</a></li>)}</ul></nav>
        <div className="max-w-2xl"><p className="mb-8 text-lead">Last updated 26 December 2026</p>{doc.sections.map(([t, ps]) => <section key={t} id={id(t)} className="mb-10 scroll-mt-24"><h2 className="title mb-3 text-2xl">{t}</h2>{ps.map((p) => <p key={p} className="mb-3">{p}</p>)}</section>)}</div>
      </Paper></>
  );
};
export function NotFound() {
  const navigate = useNavigate();
  return <Head title="No such page" action={<><button className="btn btn-red" onClick={() => navigate(-1)}>Go back</button><Link className="btn btn-line" to="/">Home</Link></>}>The link may be old, or the address may have a typo.</Head>;
}
