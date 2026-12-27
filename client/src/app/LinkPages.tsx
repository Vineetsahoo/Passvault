import { QRCodeSVG } from 'qrcode.react';
import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { api, message } from '../lib/api.ts';
import { canPush, install, isApple, isInstalled, turnOffPush, turnOnPush, useCanInstall, type Alerts } from '../lib/device.ts';
import { keepsCopy, useVault } from '../lib/store.tsx';
import { Field, Form, Modal, Switch } from '../ui.tsx';
import { Shell } from './AuthPages.tsx';
const Scanner = lazy(() => import('./Scanner.tsx'));

type State = { state: 'waiting' | 'claimed' | 'approved' | 'gone'; device?: string; number?: number };
/** On a device where the vault is open: shows a code, then asks before letting the other device in. */
export function LinkDialog({ onClose, onLinked }: { onClose: () => void; onLinked: () => void }) {
  const vault = useVault();
  const [password, setPassword] = useState(''), [link, setLink] = useState<{ id: string; url: string; ends: number } | null>(null), [at, setAt] = useState<State>({ state: 'waiting' }), [left, setLeft] = useState(0), [approved, setApproved] = useState(false);
  const open = useRef(''), yes = useRef(false);
  useEffect(() => {
    if (!link) return;
    open.current = link.id;
    let going = true;
    const timer = setInterval(() => setLeft(Math.max(0, Math.ceil((link.ends - Date.now()) / 1000))), 500);
    (async () => {
      while (going) {
        const next = await api<State>('GET', `/account/pair/${link.id}`).catch(() => null);
        if (!going) return;
        if (next) { setAt(next); if (next.state === 'gone') { open.current = ''; if (yes.current) onLinked(); return; } }
        await new Promise((r) => setTimeout(r, 1200));
      }
    })();
    return () => { going = false; clearInterval(timer); };
  }, [link]);
  // Closing the window cancels the code, so it can't be used later.
  useEffect(() => () => { if (open.current && !yes.current) api('DELETE', `/account/pair/${open.current}`).catch(() => {}); }, []);
  const again = () => { setLink(null); setAt({ state: 'waiting' }); setApproved(false); yes.current = false; };
  return (
    <Modal title="Link a phone or computer" onClose={onClose}>
      {!link ? (
        <Form action="Show the code" busyText="Making a code…" submit={async () => { const made = await vault.startLink(password); setPassword(''); setLeft(180); setLink({ ...made, ends: Date.now() + 180_000 }); }}>
          <p className="text-ash">Scan one code on the other device and your vault opens there. No typing.</p>
          <Field label="Master password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} hint="Asked so nobody can link their phone while you're away from the screen." />
        </Form>
      ) : at.state === 'claimed' && !approved ? (
        <div className="grid gap-5"><p className="font-semibold">{at.device} wants to open your vault.</p>
          <div className="grain bg-red p-5 text-center text-paper"><p>Does it show this number?</p><p className="display text-8xl tabular-nums">{at.number}</p></div>
          <p className="text-ash">If it isn't your device, or the numbers differ, say no.</p>
          <Form action="Yes, link it" busyText="Linking…" submit={async () => { await api('POST', `/account/pair/${link.id}/approve`); yes.current = true; setApproved(true); }} footer={<button type="button" className="btn btn-line" onClick={onClose}>No</button>}>{null}</Form></div>
      ) : at.state === 'gone' && approved ? <div className="grid gap-5"><p role="status" className="font-semibold">Linked. Your vault is open on {at.device ?? 'the other device'}.</p><button className="btn btn-red" onClick={onClose}>Done</button></div>
        : at.state === 'gone' ? <div className="grid gap-5"><p role="alert" className="font-semibold">That code ran out.</p><button className="btn btn-red" onClick={again}>Make a new one</button></div>
          : approved ? <p role="status" className="font-semibold">Sending the locked key to the other device…</p> : (
            <div className="grid gap-5">
              <div className="mx-auto w-full max-w-[19rem] bg-paper p-5"><QRCodeSVG value={link.url} size={512} level="L" className="h-auto w-full" bgColor="#F1EADF" fgColor="#100E0D" title="Device link code" /></div>
              <ol className="grid list-decimal gap-1 pl-5"><li>Open the camera on the other device.</li><li>Point it at this code and tap the link.</li><li>Come back here and compare the number.</li></ol>
              <p role="timer" className="text-ash">Works once, for {Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')} more. Don't send a photo of it to anyone.</p>
            </div>)}
    </Modal>
  );
}

const parse = (text: string) => text.match(/#?([0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})\.([\w-]{43})$/i);
/** On the new device: opened from the code, or scans it here. */
export function LinkDevice() {
  const vault = useVault(), [step, setStep] = useState<{ number: number; email: string } | null>(null), [error, setError] = useState(''), [done, setDone] = useState(false), going = useRef(true), started = useRef(false);
  const [code] = useState(() => parse(location.hash));
  const join = async (id: string, secret: string) => {
    setError('');
    try { const j = await vault.joinLink(id, secret); setStep(j); await j.wait(() => going.current); if (going.current) setDone(true); } catch (e) { if (going.current) { setStep(null); setError(message(e)); } }
  };
  useEffect(() => {
    going.current = true;
    // The secret leaves the address bar and the history at once.
    if (code) history.replaceState(history.state, '', '/link');
    return () => { going.current = false; };
  }, []);
  if (done) return <Navigate to="/dashboard?linked=1" replace />;
  if (step) return (
    <Shell title="Compare the number" intro={<>This opens the vault of <strong className="text-paper">{step.email}</strong> on this device.</>}>
      <div className="grain bg-red p-6 text-center text-paper"><p className="display text-[9rem] tabular-nums">{step.number}</p></div>
      <p role="status" className="mt-6 font-semibold">Waiting for you to approve on the other device…</p>
    </Shell>
  );
  return (
    <Shell title="Link this device" intro={code && !error ? 'Your other device has shared a one-time code with this one.' : 'On a device where your vault is open, go to Backup, then Devices and sync, and choose Link a device.'} foot={<Link className="link text-paper" to="/signin">Sign in with a password instead</Link>}>
      {error && <p role="alert" className="mb-5 border-l-4 border-red pl-3 font-semibold text-signal">{error}</p>}
      {code && !error ? <Form action="Link this device" busyText="Connecting…" submit={async () => { if (started.current) return; started.current = true; await join(code[1], code[2]); }}>{null}</Form>
        : <Suspense fallback={<p>Loading the scanner…</p>}><Scanner key={error} onHit={(hit) => { const m = hit.text.startsWith(`${location.origin}/link#`) && parse(hit.text); if (m) join(m[1], m[2]); else setError('That is not a PassVault link code. Scan the one shown under Devices and sync.'); }} /></Suspense>}
    </Shell>
  );
}

/** Alerts outside the app, the offline copy and installing: everything that belongs to this one device. */
export function ThisDevice() {
  const vault = useVault(), canInstall = useCanInstall();
  const [alerts, setAlerts] = useState<Alerts | null>(null), [here, setHere] = useState(false), [error, setError] = useState(''), [busy, setBusy] = useState(false), [copy, setCopy] = useState(keepsCopy), [sent, setSent] = useState(false);
  const load = async () => {
    try {
      const a = await api<Alerts>('GET', '/account/alerts');
      const mine = canPush() ? await (await navigator.serviceWorker.getRegistration())?.pushManager.getSubscription() : null;
      setAlerts(a); setHere(Boolean(a.push && mine?.endpoint === a.push && Notification.permission === 'granted'));
    } catch (e) { setError(message(e)); }
  };
  useEffect(() => { load(); }, []);
  const run = async (job: () => Promise<unknown>) => { setBusy(true); setError(''); try { await job(); } catch (e) { setError(message(e)); } setBusy(false); };
  const push = (on: boolean) => run(async () => {
    if (on) { await turnOnPush(alerts!.pushKey); await api('POST', '/account/push/test').catch(() => {}); vault.setReminders(true); } else { await turnOffPush(); vault.setReminders((await api<{ reminders: boolean }>('GET', '/account/me')).reminders); }
    await load();
  });
  const email = (on: boolean) => run(async () => { const r = await api<{ sent: boolean }>('PUT', '/account/email-alerts', { on }); setSent(r.sent); if (!on) vault.setReminders((await api<{ reminders: boolean }>('GET', '/account/me')).reminders); await load(); });
  const appleFirst = isApple() && !isInstalled();
  return (
    <>
      <h2 className="display mt-12 text-4xl">This device</h2>
      <div className="mt-2 max-w-2xl border-t border-rule [&>*]:border-b [&>*]:border-rule [&>*]:py-3">
        {canPush() && alerts ? <div><Switch on={here} onChange={(on) => !busy && push(on)} label="Notifications" hint={busy ? 'Working…' : 'Before something expires, and when someone signs in, links a device or opens a shared link. They arrive even when PassVault is closed.'} />
          {here && <button className="link min-h-11 text-sm" disabled={busy} onClick={() => run(async () => { await api('POST', '/account/push/test'); vault.toast('Test sent. It should appear in a few seconds'); })}>Send a test</button>}</div>
          : !canPush() && <div><p className="font-semibold">Notifications</p><p className="text-sm text-ash">{appleFirst ? 'On iPhone and iPad, first add PassVault to your Home Screen: tap Share, then Add to Home Screen. Open it from there and this switch appears.' : 'This browser can\'t show notifications from websites.'}</p></div>}
        {alerts?.emailAvailable && <div><Switch on={alerts.email} onChange={(on) => !busy && email(on)} label="Email alerts" hint={sent && !alerts.email ? `We sent a link to ${vault.me!.email}. Open it to finish.` : 'Expiry reminders and new sign-ins, sent to your email address.'} /></div>}
        <Switch on={copy} onChange={(on) => { setCopy(on); vault.setKeepsCopy(on); }} label="Open without internet" hint="Keeps your encrypted vault on this device so passes open with no signal. Your master password still unlocks it. Turn this off on a shared computer." />
        {canInstall && <div className="flex flex-wrap items-center justify-between gap-4"><div><p className="font-semibold">Install PassVault</p><p className="text-sm text-ash">Opens in its own window, with its own icon.</p></div><button className="btn btn-line btn-small" onClick={() => install()}>Install</button></div>}
        {isInstalled() && <p className="font-semibold">Installed on this device</p>}
      </div>
      <p className="mt-3 max-w-2xl text-sm text-ash">Alerts never name an item. To send reminders, our server learns the dates to send them and the type of item, but not what it is. With alerts off, it learns neither.</p>
      {error && <p role="alert" className="mt-3 max-w-2xl border-l-4 border-red pl-3 font-semibold text-signal">{error}</p>}
    </>
  );
}

/** Opened from the links inside our emails. A tap is needed, because mail scanners open links by themselves. */
export function EmailAlerts() {
  const [link] = useState(() => location.hash.match(/^#(confirm|stop)\.([\w-]+)\.([\w-]+)$/)), [done, setDone] = useState<boolean | null>(null);
  const on = link?.[1] === 'confirm';
  return (
    <Shell title={done === null ? (on ? 'Turn on email alerts' : 'Stop email alerts') : done ? 'Alerts are on' : 'Alerts are off'} intro={!link ? 'This link is incomplete. Open it again from the email.' : done === null ? (on ? 'We will email you before something expires and when someone signs in.' : 'You will get no more emails from us.') : done ? 'Open PassVault once so it can plan your reminders.' : 'You can turn them on again under Settings.'} foot={<Link className="link text-paper" to="/dashboard/settings">Open PassVault</Link>}>
      {link && done === null && <Form action={on ? 'Turn on' : 'Stop emails'} busyText="Saving…" submit={async () => setDone((await api<{ on: boolean }>('POST', '/public/email-alerts', { action: link[1], id: link[2], token: link[3] })).on)}>{null}</Form>}
    </Shell>
  );
}
