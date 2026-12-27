import { useEffect, useState } from 'react';
import { api, message } from '../lib/api.ts';
import { ago, formatTime, plural } from '../lib/dates.ts';
import { useVault } from '../lib/store.tsx';
import type { Prefs } from '../lib/types.ts';
import { Glyph } from '../icons.tsx';
import { LinkDialog } from './LinkPages.tsx';
import { Confirm, Empty, Field, Select } from '../ui.tsx';

type Backup = { id: string; reason: string; itemCount: number; createdAt: string; size: number };
const REASON: Record<string, string> = { manual: 'Made by you', scheduled: 'Automatic', before_restore: 'Saved before a restore' };
export function BackUp() {
  const vault = useVault();
  const [backups, setBackups] = useState<Backup[] | null>(null), [error, setError] = useState(''), [busy, setBusy] = useState(false);
  const load = () => api<{ backups: Backup[] }>('GET', '/vault/backups').then((r) => setBackups(r.backups), (e) => setError(message(e)));
  useEffect(() => { load(); }, []);
  const create = async () => { setBusy(true); try { await api('POST', '/vault/backups'); await load(); vault.toast('Backup saved'); } catch (e) { vault.toast(message(e), true); } setBusy(false); };
  return (
    <>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-4"><h1 className="display text-6xl sm:text-7xl">Backups</h1><button className="btn btn-red" disabled={busy} onClick={create}>{busy ? 'Saving…' : 'Back up now'}</button></div>
      <p className="mb-6 max-w-2xl text-ash">A backup is an encrypted copy of your passwords, passes and document details. The last 10 are kept. Documents are not included, and a restore doesn't touch them.</p>
      <Field label="Automatic backup" className="mb-8 max-w-xs" hint="Runs when you open your vault and one is due."><Select value={vault.prefs.backupEvery} onChange={(e) => vault.savePrefs({ backupEvery: e.target.value as Prefs['backupEvery'] }).then(() => vault.toast('Schedule saved'), (x) => vault.toast(message(x), true))}><option value="off">Off</option><option value="daily">Every day</option><option value="weekly">Every week</option><option value="monthly">Every month</option></Select></Field>
      {error ? <p role="alert" className="text-signal">{error}</p> : !backups ? <p>Loading…</p> : !backups.length ? <Empty icon="backup" title="No backups yet">Save one now so you can undo a mistake later.</Empty> : (
        <ul className="border-t border-rule">{backups.map((b) => (
          <li key={b.id} className="flex flex-wrap items-center justify-between gap-4 border-b border-rule py-4">
            <div><p className="font-bold">{formatTime(b.createdAt)}</p><p className="text-sm text-ash">{plural(b.itemCount, 'item')}, {Math.max(1, Math.round(b.size / 1024))} KB. {REASON[b.reason]}.</p></div>
            <div className="flex gap-3">
              <Confirm question="Replace your vault with this backup?" action="Restore" onConfirm={async () => { const r = await api<{ restored: number }>('POST', `/vault/backups/${b.id}/restore`); await vault.sync(); await load(); vault.toast(`${plural(r.restored, 'item')} restored. The earlier version was saved as a backup.`); }}>Restore</Confirm>
              <Confirm question="Delete this backup?" action="Delete" onConfirm={async () => { await api('DELETE', `/vault/backups/${b.id}`); await load(); }}>Delete</Confirm>
            </div>
          </li>))}</ul>
      )}
    </>
  );
}

type Device = { id: string; name: string; signedInAt: string; lastSeenAt: string; current: boolean };
export function Devices() {
  const vault = useVault();
  const [devices, setDevices] = useState<Device[] | null>(null), [error, setError] = useState(''), [busy, setBusy] = useState(false), [linking, setLinking] = useState(false);
  const load = () => api<{ devices: Device[] }>('GET', '/account/devices').then((r) => setDevices(r.devices), (e) => setError(message(e)));
  // The list follows the vault, so a device that joins or leaves shows up by itself.
  useEffect(() => { load(); }, [vault.syncedAt]);
  const out = async (id: string) => { await api('DELETE', `/account/devices/${id}`); await load(); vault.toast('Signed out'); };
  return (
    <>
      <h1 className="display mb-6 text-6xl sm:text-7xl">Devices and sync</h1>
      {linking && <LinkDialog onClose={() => setLinking(false)} onLinked={() => { load(); vault.toast('Device linked'); }} />}
      <section className="grain ember-top mb-6 flex flex-wrap items-end justify-between gap-6 p-5 text-paper sm:p-8"><div className="max-w-md"><h2 className="display text-5xl sm:text-6xl">Scan to link</h2><p className="lead mt-3">Point your phone at a code on this screen and your vault opens there.</p></div><button className="btn btn-paper" onClick={() => setLinking(true)}><Glyph name="scan" size={20} />Link a device</button></section>
      <section className="panel mb-8 flex flex-wrap items-center justify-between gap-4 p-5">
        <div><p className="font-bold">{vault.syncError ? 'Not up to date' : `${plural(vault.items.length, 'item')} on this device`}</p><p role="status" className={`text-sm ${vault.syncError ? 'text-signal' : 'text-ash'}`}>{vault.syncError ?? `${vault.offlineSince ? `Offline. Showing the copy from ${ago(vault.offlineSince)}.` : vault.live ? 'Live. Changes on your other devices appear here straight away.' : 'Connecting. Until then, changes arrive within a minute.'}`}</p></div>
        <button className="btn btn-paper" disabled={busy} onClick={async () => { setBusy(true); await vault.sync(); setBusy(false); }}>{busy ? 'Syncing…' : 'Sync now'}</button>
      </section>
      {error ? <p role="alert" className="text-signal">{error}</p> : !devices ? <p>Loading…</p> : (
        <>
          <ul className="border-t border-rule">{devices.map((d) => (
            <li key={d.id} className="flex flex-wrap items-center justify-between gap-4 border-b border-rule py-4"><div><p className="font-bold">{d.name}{d.current && ' (this one)'}</p><p className="text-sm text-ash">Signed in {ago(d.signedInAt)}, last used {ago(d.lastSeenAt)}</p></div>
              {!d.current && <Confirm question={`Sign out ${d.name}?`} action="Sign out" onConfirm={() => out(d.id)}>Sign out</Confirm>}</li>))}</ul>
          {devices.length > 1 && <div className="mt-6"><Confirm question="Sign out every other device?" action="Sign out all" onConfirm={() => out('others')}>Sign out all other devices</Confirm></div>}
          <p className="mt-6 max-w-2xl text-ash">You can also open this site on any device and sign in with your master password.</p>
        </>
      )}
    </>
  );
}
