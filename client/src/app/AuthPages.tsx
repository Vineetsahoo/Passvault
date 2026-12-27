import { useState, type ReactNode } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { ApiError } from '../lib/api.ts';
import { download } from '../lib/csv.ts';
import { strength, STRENGTH } from '../lib/passwords.ts';
import { useVault } from '../lib/store.tsx';
import { Glyph } from '../icons.tsx';
import Keeper from '../site/Keeper.tsx';
import { Field, Form, Logo } from '../ui.tsx';

export const Shell = ({ title, intro, children, foot }: { title: string; intro: ReactNode; children: ReactNode; foot?: ReactNode }) => {
  const [shut, setShut] = useState(false);
  // The Keeper looks away while a password field has focus.
  const watch = (e: React.FocusEvent) => setShut((e.target as HTMLInputElement).type === 'password');
  return (
  <div className="on-dark grid min-h-dvh content-start lg:grid-cols-[1fr_1.1fr] lg:content-stretch" onFocus={watch} onBlur={() => setShut(false)}>
    <main className="flex flex-col px-5 py-6 sm:px-10">
      <Link to="/" aria-label="PassVault home" className="self-start"><Logo /></Link>
      <div className="mx-auto my-auto w-full max-w-md py-8 lg:py-12"><h1 className="display text-7xl sm:text-8xl">{title}</h1><p className="mb-8 mt-4 text-ash">{intro}</p>{children}{foot && <p className="mt-8 text-ash">{foot}</p>}</div>
    </main>
    <aside className="grain relative order-first h-52 overflow-hidden bg-red lg:order-none lg:h-auto" aria-hidden="true">
      <div className="halftone absolute inset-x-0 bottom-0 h-1/2 text-ink opacity-25" />
      <Keeper shut={shut} className="absolute left-1/2 -top-[5.500rem] w-72 -translate-x-1/2 lg:-bottom-[4%] lg:top-auto lg:h-[min(92%,56rem)] lg:w-auto" />
    </aside>
  </div>
  );
};

export function NewPassword({ value, onChange, label = 'Master password' }: { value: string; onChange: (v: string) => void; label?: string }) {
  const [again, setAgain] = useState(''), level = strength(value);
  return (
    <>
      <Field label={label} type="password" autoComplete="new-password" required minLength={12} value={value}
        onChange={(e) => { onChange(e.target.value); e.target.setCustomValidity(strength(e.target.value) < 2 ? 'That is too easy to guess. Try four unrelated words.' : ''); }}
        hint={value ? <span className={level < 2 ? 'text-signal' : ''}>{STRENGTH[level]}{value.length < 12 && `, ${12 - value.length} more characters needed`}</span> : 'At least 12 characters. Four unrelated words work well.'} />
      <Field label="Type it again" type="password" autoComplete="new-password" required value={again} onChange={(e) => setAgain(e.target.value)}
        hint={again && again !== value ? <span className="text-signal">The two don't match yet.</span> : undefined} pattern={value.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')} title="Both passwords must match" />
    </>
  );
}

export function RecoveryCode({ code, onDone }: { code: string; onDone: () => Promise<void> | void }) {
  const [saved, setSaved] = useState(false);
  return (
    <Form action="Open my vault" busyText="Opening…" submit={async () => { if (!saved) throw new Error('Save the code first, then tick the box.'); await onDone(); }}>
      <p>If you forget your master password, this code is the only way back in. We don't have a copy.</p>
      <p className="ticket title select-all bg-paper px-6 py-8 text-center text-xl tracking-wide text-ink sm:text-2xl" style={{ '--tear': '50%' } as React.CSSProperties}>{code}</p>
      <div className="flex flex-wrap gap-3"><button type="button" className="btn btn-line btn-small" onClick={() => navigator.clipboard.writeText(code).catch(() => {})}>Copy</button><button type="button" className="btn btn-line btn-small" onClick={() => download('passvault-recovery-code.txt', `PassVault recovery code\n\n${code}\n\nKeep this somewhere safe and offline. Anyone with this code and your email can open your vault.\n`)}>Download</button></div>
      <label className="flex min-h-11 items-center gap-3"><input type="checkbox" className="h-5 w-5 shrink-0 accent-red" checked={saved} onChange={(e) => setSaved(e.target.checked)} />I have saved this code somewhere safe</label>
    </Form>
  );
}

const useAfter = () => { const from = useLocation().state?.from; return typeof from === 'string' && from.startsWith('/dashboard') ? from : '/dashboard'; };

export function SignIn() {
  const vault = useVault(), after = useAfter();
  const [email, setEmail] = useState(''), [password, setPassword] = useState(''), [code, setCode] = useState(''), [askCode, setAskCode] = useState(false);
  if (vault.status === 'ready' || vault.status === 'locked') return <Navigate to={after} replace />;
  return (
    <Shell title="Sign in" intro="Your vault is unlocked on this device, never on our server." foot={<>New here? <Link className="link text-paper" to="/signup">Create a vault</Link></>}>
      <Form action={askCode ? 'Confirm code' : 'Sign in'} busyText="Unlocking…" submit={async () => {
        try { await vault.signIn(email, password, askCode ? code.replace(/\s/g, '') : undefined); }
        catch (error) { if (error instanceof ApiError && error.code === 'totp_required') { setAskCode(true); return; } throw error; }
      }}>
        <Field label="Email" type="email" autoComplete="username" required value={email} onChange={(e) => { setEmail(e.target.value); setAskCode(false); }} />
        <Field label="Master password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        {askCode && <Field label="6-digit code from your authenticator app" inputMode="numeric" autoComplete="one-time-code" autoFocus required maxLength={7} value={code} onChange={(e) => setCode(e.target.value)} />}
      </Form>
      <Link className="btn btn-line mt-5 w-full" to="/link"><Glyph name="scan" size={18} />Scan a code from another device</Link>
      <p className="mt-5"><Link className="link" to="/recover">I forgot my master password</Link></p>
    </Shell>
  );
}

export function SignUp() {
  const vault = useVault(), after = useAfter();
  const [name, setName] = useState(''), [email, setEmail] = useState(''), [password, setPassword] = useState('');
  const [made, setMade] = useState<{ code: string; finish: () => Promise<void> } | null>(null);
  if (!made && (vault.status === 'ready' || vault.status === 'locked')) return <Navigate to={after} replace />;
  if (made && vault.status === 'ready') return <Navigate to={after} replace />;
  if (made) return <Shell title="Save your recovery code" intro="Your vault is ready. One last thing before you open it."><RecoveryCode code={made.code} onDone={made.finish} /></Shell>;
  return (
    <Shell title="Create your vault" intro="Free to use. One master password opens everything." foot={<>Already have a vault? <Link className="link text-paper" to="/signin">Sign in</Link></>}>
      <Form action="Create vault" busyText="Making your keys…" submit={async () => setMade(await vault.signUp(name.trim(), email, password))}>
        <Field label="Name" autoComplete="name" required maxLength={100} value={name} onChange={(e) => setName(e.target.value)} />
        <Field label="Email" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} />
        <NewPassword value={password} onChange={setPassword} />
        <label className="flex items-start gap-3 text-sm"><input type="checkbox" required className="mt-0.5 h-5 w-5 shrink-0 accent-red" /><span>I agree to the <Link className="link" to="/terms" target="_blank">terms</Link> and have read the <Link className="link" to="/privacy" target="_blank">privacy policy</Link>.</span></label>
      </Form>
    </Shell>
  );
}

export function Recover() {
  const vault = useVault();
  const [email, setEmail] = useState(''), [code, setCode] = useState(''), [password, setPassword] = useState('');
  if (vault.status === 'ready') return <Navigate to="/dashboard/settings" replace />;
  return (
    <Shell title="Use your recovery code" intro="Set a new master password. This signs you out everywhere and turns two-step sign-in off." foot={<Link className="link text-paper" to="/signin">Back to sign in</Link>}>
      <Form action="Set new password" busyText="Opening your vault…" submit={() => vault.recover(email, code, password)}>
        <Field label="Email" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} />
        <Field label="Recovery code" required autoComplete="off" autoCapitalize="characters" placeholder="XXXX-XXXX-XXXX-XXXX-XXXX" value={code} onChange={(e) => setCode(e.target.value)} />
        <NewPassword value={password} onChange={setPassword} label="New master password" />
      </Form>
    </Shell>
  );
}

export function Locked() {
  const vault = useVault();
  const [password, setPassword] = useState('');
  return (
    <Shell title="Vault locked" intro={<>Signed in as <strong className="text-paper">{vault.me?.email}</strong>.</>} foot={<button className="link text-paper" onClick={() => vault.signOut().catch(() => {})}>Sign out</button>}>
      <Form action="Unlock" busyText="Unlocking…" submit={() => vault.unlock(password)}>
        <input type="hidden" autoComplete="username" value={vault.me?.email ?? ''} />
        <Field label="Master password" type="password" autoComplete="current-password" autoFocus required value={password} onChange={(e) => setPassword(e.target.value)} />
      </Form>
    </Shell>
  );
}
