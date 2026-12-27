import { QRCodeSVG } from 'qrcode.react';
import { useState } from 'react';
import { message } from '../lib/api.ts';
import { formatDate } from '../lib/dates.ts';
import { useVault } from '../lib/store.tsx';
import { Field, Form, Modal, Select } from '../ui.tsx';
import { NewPassword, RecoveryCode } from './AuthPages.tsx';
import { CopyButton } from './ItemDialog.tsx';
import { ThisDevice } from './LinkPages.tsx';

const GROUPS: [string, [string, string, string?][]][] = [
  ['Personal', [['phone', 'Phone', 'tel'], ['birth', 'Date of birth', 'date'], ['nationality', 'Nationality'], ['gender', 'Gender'], ['marital', 'Marital status']]],
  ['Address', [['street', 'Street'], ['city', 'City'], ['state', 'State'], ['postal', 'PIN or postal code'], ['country', 'Country']]],
  ['Work', [['occupation', 'Occupation'], ['company', 'Company'], ['department', 'Department'], ['employeeId', 'Employee ID'], ['experience', 'Experience']]],
  ['Links', [['linkedin', 'LinkedIn'], ['github', 'GitHub'], ['twitter', 'X (Twitter)'], ['website', 'Website']]],
];
export function UserProfile() {
  const { me, prefs, savePrefs, toast, items } = useVault();
  const [name, setName] = useState(prefs.name), [profile, setProfile] = useState(prefs.profile);
  return (
    <>
      <h1 className="display mb-2 text-6xl sm:text-7xl">Profile</h1>
      <p className="mb-6 max-w-2xl text-ash">Handy when you fill in forms. Everything here except your email is encrypted, so only you can read it.</p>
      <dl className="mb-8 grid border border-rule sm:grid-cols-3">{[['Email', me!.email], ['Member since', formatDate(me!.createdAt)], ['Items in your vault', items.length]].map(([k, v]) => <div key={k} className="min-w-0 border-t border-rule p-4 first:border-0 sm:border-l sm:border-t-0"><dt className="text-sm text-ash">{k}</dt><dd className="break-words font-bold">{v}</dd></div>)}</dl>
      <Form action="Save profile" busyText="Saving…" className="max-w-3xl" submit={async () => { await savePrefs({ name: name.trim(), profile }); toast('Profile saved'); }}>
        <Field label="Name" required maxLength={100} value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
        {GROUPS.map(([title, fields], i) => (
          <details key={title} open={i === 0} className="border border-rule"><summary className="title flex min-h-12 cursor-pointer items-center px-4 text-lg hover:bg-coal">{title}</summary>
            <div className="grid gap-5 p-4 sm:grid-cols-2">{fields.map(([k, label, type]) => <Field key={k} label={label} type={type ?? 'text'} maxLength={200} value={profile[k] ?? ''} onChange={(e) => setProfile({ ...profile, [k]: e.target.value })} />)}</div></details>
        ))}
      </Form>
    </>
  );
}

type Dialog = 'password' | 'recovery' | 'twostep-on' | 'twostep-off' | 'delete' | null;
export function Settings() {
  const vault = useVault();
  const [dialog, setDialog] = useState<Dialog>(null);
  const [current, setCurrent] = useState(''), [next, setNext] = useState(''), [code, setCode] = useState(''), [secret, setSecret] = useState(''), [sure, setSure] = useState('');
  const close = () => { setDialog(null); setCurrent(''); setNext(''); setCode(''); setSecret(''); setSure(''); };
  const save = (change: Parameters<typeof vault.savePrefs>[0]) => vault.savePrefs(change).then(() => vault.toast('Saved'), (e) => vault.toast(message(e), true));
  const master = <Field label="Master password" type="password" autoComplete="current-password" required value={current} onChange={(e) => setCurrent(e.target.value)} />;
  const row = (title: string, text: string, action: string, open: Dialog) => (
    <div className="flex flex-wrap items-center justify-between gap-4 border-b border-rule py-5"><div className="max-w-xl"><h3 className="font-bold">{title}</h3><p className="text-ash">{text}</p></div><button className="btn btn-line btn-small" onClick={() => setDialog(open)}>{action}</button></div>
  );
  return (
    <>
      <h1 className="display mb-6 text-6xl sm:text-7xl">Settings</h1>
      <div className="grid max-w-2xl gap-5 sm:grid-cols-2">
        <Field label="Lock the vault after"><Select value={vault.prefs.autoLockMinutes} onChange={(e) => save({ autoLockMinutes: Number(e.target.value) })}>{[1, 5, 15, 30, 60, 240].map((m) => <option key={m} value={m}>{m < 60 ? `${m} minute${m > 1 ? 's' : ''}` : `${m / 60} hour${m > 60 ? 's' : ''}`} without use</option>)}</Select></Field>
        <Field label="Remind me before something expires"><Select value={vault.prefs.remindDays} onChange={(e) => save({ remindDays: Number(e.target.value) })}>{[7, 14, 30, 60, 90].map((d) => <option key={d} value={d}>{d} days before</option>)}</Select></Field>
      </div>
      <ThisDevice />
      <h2 className="display mt-12 text-4xl">Security</h2>
      <div className="mt-2 border-t border-rule">
        {row('Master password', 'Changing it signs you out on every other device.', 'Change', 'password')}
        {row('Two-step sign-in', vault.me!.twoStep ? 'On. Signing in also asks for a code from your authenticator app.' : 'Off. Turn it on to ask for a code from an authenticator app when you sign in.', vault.me!.twoStep ? 'Turn off' : 'Turn on', vault.me!.twoStep ? 'twostep-off' : 'twostep-on')}
        {row('Recovery code', 'The only way back in if you forget your master password. Making a new one cancels the old one.', 'Make a new code', 'recovery')}
      </div>
      <h2 className="display mt-12 text-4xl">Delete account</h2>
      <div className="mt-2 border-t border-rule">{row('Delete everything', 'Removes your account, vault, documents, backups and links straight away. It cannot be undone.', 'Delete account', 'delete')}</div>

      {dialog === 'password' && <Modal title="Change master password" onClose={close}><Form action="Change password" busyText="Re-locking your vault…" submit={async () => { await vault.changePassword(current, next); vault.toast('Master password changed'); close(); }}>{master}<NewPassword value={next} onChange={setNext} label="New master password" /></Form></Modal>}
      {dialog === 'recovery' && <Modal title="New recovery code" onClose={close}>{code ? <RecoveryCode code={code} onDone={close} /> : <Form action="Make a new code" busyText="Working…" submit={async () => setCode(await vault.renewRecovery(current))}>{master}</Form>}</Modal>}
      {dialog === 'twostep-on' && <Modal title="Turn on two-step sign-in" onClose={close}>{!secret ? <Form action="Continue" busyText="Working…" submit={async () => setSecret(await vault.startTwoStep(current))}>{master}</Form> : (
        <Form action="Turn on" busyText="Checking…" submit={async () => { await vault.enableTwoStep(code.replace(/\s/g, '')); vault.toast('Two-step sign-in is on'); close(); }}>
          <p>Scan this with an authenticator app such as Google Authenticator, or type in the key.</p>
          <div className="mx-auto w-48 bg-paper p-3"><QRCodeSVG className="h-auto w-full" bgColor="#F1EADF" fgColor="#100E0D" value={`otpauth://totp/PassVault:${encodeURIComponent(vault.me!.email)}?secret=${secret}&issuer=PassVault`} title="Two-step setup code" /></div>
          <div className="flex items-center gap-2"><code className="min-w-0 flex-1 break-all font-sans text-sm">{secret}</code><CopyButton value={secret} what="key" /></div>
          <Field label="6-digit code from the app" inputMode="numeric" autoComplete="one-time-code" maxLength={7} required value={code} onChange={(e) => setCode(e.target.value)} />
        </Form>)}</Modal>}
      {dialog === 'twostep-off' && <Modal title="Turn off two-step sign-in" onClose={close}><Form action="Turn off" busyText="Working…" submit={async () => { await vault.disableTwoStep(current); vault.toast('Two-step sign-in is off'); close(); }}>{master}</Form></Modal>}
      {dialog === 'delete' && <Modal title="Delete your account" onClose={close}><Form action="Delete everything" busyText="Deleting…" submit={async () => { if (sure !== 'DELETE') throw new Error('Type DELETE in capital letters to confirm.'); await vault.deleteAccount(current); }}><p>Export anything you want to keep first. We can't bring it back.</p>{master}<Field label="Type DELETE to confirm" required value={sure} onChange={(e) => setSure(e.target.value)} /></Form></Modal>}
    </>
  );
}
