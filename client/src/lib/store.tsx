import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { buildAlerts } from './alerts.ts';
import { api, ApiError, message } from './api.ts';
import * as c from './crypto.ts';
import { setBadge } from './device.ts';
import { buildReminders } from './reminders.ts';
import { DEFAULT_PREFS, type Data, type HistoryEvent, type Item, type Kind, type Me, type Prefs, type RawItem } from './types.ts';

/* ── The unlocked key, kept so a reload doesn't ask for the password again.
      It is stored as a non-extractable CryptoKey: scripts can use it but not read it. ── */
type Kept = { key: CryptoKey; userId: string; activeAt: number };
/** What this device keeps for when there is no signal: the same locked copy the server has. */
type Copy = { me: Me; items: RawItem[]; events: HistoryEvent[]; at: string };
function idb<T>(name: 'keys' | 'copy', mode: IDBTransactionMode, run: (store: IDBObjectStore) => IDBRequest<T>): Promise<T | undefined> {
  return new Promise((resolve) => {
    const request = indexedDB.open('passvault', 2);
    request.onupgradeneeded = () => { for (const s of ['keys', 'copy']) if (!request.result.objectStoreNames.contains(s)) request.result.createObjectStore(s); };
    request.onerror = () => resolve(undefined);
    request.onsuccess = () => {
      const op = run(request.result.transaction(name, mode).objectStore(name));
      op.onsuccess = () => { resolve(op.result); request.result.close(); };
      op.onerror = () => { resolve(undefined); request.result.close(); };
    };
  });
}
const keepKey = (kept: Kept) => idb('keys', 'readwrite', (s) => s.put(kept, 'current'));
const forgetKey = () => idb('keys', 'readwrite', (s) => s.delete('current'));
const readCopy = () => idb<Copy>('copy', 'readonly', (s) => s.get('current'));
const forgetCopy = () => idb('copy', 'readwrite', (s) => s.delete('current'));
export const keepsCopy = () => { try { return localStorage.getItem('pv_no_copy') !== '1'; } catch { return true; } };
const isDown = (error: unknown) => error instanceof ApiError && [0, 502, 503, 504].includes(error.status);

const HINT = 'pv_has_session';
/** Lets public pages say "Open vault" without asking the server. Not used for access. */
export const hasSession = () => { try { return localStorage.getItem(HINT) === '1'; } catch { return false; } };
const setHint = (on: boolean) => { try { on ? localStorage.setItem(HINT, '1') : localStorage.removeItem(HINT); } catch { /* private mode */ } };

type Status = 'loading' | 'signed-out' | 'locked' | 'ready' | 'offline';
type Toast = { id: number; text: string; bad?: boolean; action?: { label: string; run: () => void } };
const useVaultState = () => {
  const [status, setStatus] = useState<Status>('loading');
  const [me, setMe] = useState<Me | null>(null);
  const [key, setKey] = useState<CryptoKey | null>(null);
  const [items, setItems] = useState<Item[]>([]);
  const [unreadable, setUnreadable] = useState(0);
  const [prefs, setPrefs] = useState<Prefs>(DEFAULT_PREFS);
  const [events, setEvents] = useState<HistoryEvent[]>([]);
  const [syncedAt, setSyncedAt] = useState<string | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [live, setLive] = useState(false);
  const [offlineSince, setOfflineSince] = useState<string | null>(null);
  const activeAt = useRef(Date.now()), rev = useRef(-1), loads = useRef(0), account = useRef<Me | null>(null);

  const dismiss = useCallback((id: number) => setToasts((list) => list.filter((t) => t.id !== id)), []);
  const toast = useCallback((text: string, bad = false, action?: Toast['action']) => {
    const id = Date.now() + Math.random();
    setToasts((list) => [...list.slice(-2), { id, text, bad, action }]);
    setTimeout(() => dismiss(id), action ? 9000 : bad ? 7000 : 3500);
  }, [dismiss]);

  const clear = useCallback(() => { setKey(null); setItems([]); setEvents([]); setPrefs(DEFAULT_PREFS); setSyncedAt(null); setOfflineSince(null); rev.current = -1; loads.current++; forgetKey(); }, []);
  const signedOut = useCallback(() => { clear(); setMe(null); account.current = null; setHint(false); forgetCopy(); setBadge(0); setStatus('signed-out'); }, [clear]);

  const load = useCallback(async (vaultKey: CryptoKey) => {
    // A slower, older answer must not replace a newer one.
    const turn = ++loads.current;
    const show = async (raw: RawItem[], history: HistoryEvent[]) => {
      const opened = await Promise.all(raw.map(async (r) => { try { return { ...r, data: await c.open<Data>(vaultKey, r.data, `item:${r.kind}`) }; } catch { return null; } }));
      if (turn !== loads.current) return false;
      const good = opened.filter((i) => i !== null);
      setItems(good); setUnreadable(raw.length - good.length); setEvents(history);
      return true;
    };
    try {
      const [{ items: raw, rev: at }, history] = await Promise.all([api<{ items: RawItem[]; rev: number }>('GET', '/vault/items'), api<{ events: HistoryEvent[] }>('GET', '/account/history')]);
      if (!await show(raw, history.events)) return;
      const now = new Date().toISOString();
      rev.current = at; setSyncedAt(now); setSyncError(null); setOfflineSince(null);
      if (account.current && keepsCopy()) await idb('copy', 'readwrite', (s) => s.put({ me: account.current!, items: raw, events: history.events, at: now } satisfies Copy, 'current'));
    } catch (error) {
      if (turn !== loads.current) return;
      if (error instanceof ApiError && error.status === 401) return signedOut();
      const copy = isDown(error) ? await readCopy() : undefined;
      if (copy && copy.me.id === account.current?.id) {
        if (rev.current < 0) await show(copy.items, copy.events);
        setOfflineSince(copy.at);
      } else setSyncError(message(error));
    }
  }, [signedOut]);

  const enter = useCallback(async (next: Me, vaultKey: CryptoKey) => {
    const saved = next.prefs ? await c.open<Partial<Prefs>>(vaultKey, next.prefs, 'prefs') : {};
    account.current = next; setMe(next); setPrefs({ ...DEFAULT_PREFS, ...saved }); setKey(vaultKey); setHint(true);
    activeAt.current = Date.now();
    await keepKey({ key: vaultKey, userId: next.id, activeAt: Date.now() });
    await load(vaultKey);
    setStatus('ready');
  }, [load]);

  const start = useCallback(async () => {
    setStatus('loading');
    try {
      // Without a connection, the copy on this device opens instead.
      const found = await api<Me>('GET', '/account/me').catch(async (error) => { const copy = isDown(error) ? await readCopy() : undefined; if (copy) return copy.me; throw error; });
      const kept = await idb<Kept>('keys', 'readonly', (s) => s.get('current'));
      account.current = found; setMe(found); setHint(true);
      if (kept?.userId === found.id) {
        const saved = found.prefs ? await c.open<Partial<Prefs>>(kept.key, found.prefs, 'prefs').catch(() => null) : {};
        const limit = (saved?.autoLockMinutes ?? DEFAULT_PREFS.autoLockMinutes) * 60_000;
        if (saved && Date.now() - kept.activeAt < limit) return await enter(found, kept.key);
      }
      await forgetKey();
      setStatus('locked');
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) signedOut();
      else setStatus('offline');
    }
  }, [enter, signedOut]);
  useEffect(() => { start(); }, [start]);

  const lock = useCallback(() => { clear(); setStatus('locked'); }, [clear]);

  /* Auto-lock after inactivity. */
  useEffect(() => {
    if (status !== 'ready' || !key || !me) return;
    const active = () => { activeAt.current = Date.now(); };
    const names = ['pointerdown', 'keydown', 'scroll'] as const;
    const check = () => {
      if (Date.now() - activeAt.current > prefs.autoLockMinutes * 60_000) lock();
      else keepKey({ key, userId: me.id, activeAt: activeAt.current });
    };
    names.forEach((n) => addEventListener(n, active, { passive: true }));
    const timer = setInterval(check, 15_000);
    document.addEventListener('visibilitychange', check);
    return () => { names.forEach((n) => removeEventListener(n, active)); clearInterval(timer); document.removeEventListener('visibilitychange', check); };
  }, [status, key, me, prefs.autoLockMinutes, lock]);

  /* Live sync. While the app is on screen the server says when something changed, and it is fetched
     straight away. The slow check stays as a safety net for networks that block the open connection. */
  useEffect(() => {
    if (status !== 'ready' || !key) return;
    let source: EventSource | null = null, retry = 0, soon = 0, open = false;
    const pull = () => { clearTimeout(soon); soon = window.setTimeout(() => load(key), 120); };
    const stop = () => { clearTimeout(retry); source?.close(); source = null; open = false; setLive(false); };
    const listen = () => {
      if (source || document.visibilityState !== 'visible') return;
      source = new EventSource('/api/account/live');
      source.onopen = () => { open = true; setLive(true); };
      source.onmessage = (e) => { if (Number(e.data) !== rev.current) pull(); };
      source.addEventListener('gone', () => { stop(); signedOut(); });
      source.addEventListener('busy', stop);
      source.onerror = () => { open = false; setLive(false); if (source?.readyState === EventSource.CLOSED) { stop(); retry = window.setTimeout(listen, 30_000); } };
    };
    const look = () => { if (document.visibilityState !== 'visible') return stop(); if (!source) { pull(); listen(); } };
    const back = () => { stop(); pull(); listen(); };
    listen();
    const timer = setInterval(() => { if (document.visibilityState === 'visible' && !open) load(key); }, 60_000);
    document.addEventListener('visibilitychange', look); addEventListener('focus', look); addEventListener('online', back);
    return () => { stop(); clearTimeout(soon); clearInterval(timer); document.removeEventListener('visibilitychange', look); removeEventListener('focus', look); removeEventListener('online', back); };
  }, [status, key, load, signedOut]);

  /* Tells the server when to send reminders, if they are on for any device. */
  const plan = useMemo(() => (status === 'ready' && me?.reminders && syncedAt ? JSON.stringify(buildReminders(items, prefs)) : ''), [status, me?.reminders, items, prefs, syncedAt]);
  const planned = useRef('');
  useEffect(() => {
    if (!plan || plan === planned.current) return;
    const timer = setTimeout(() => api('PUT', '/account/reminders', { list: JSON.parse(plan) }).then(() => { planned.current = plan; }, () => { /* tried again after the next change */ }), 1200);
    return () => clearTimeout(timer);
  }, [plan]);

  /* Scheduled backup, made the first time the vault is opened after it falls due. */
  useEffect(() => {
    if (status !== 'ready' || prefs.backupEvery === 'off') return;
    const days = { daily: 1, weekly: 7, monthly: 30 }[prefs.backupEvery];
    api<{ backups: { createdAt: string }[] }>('GET', '/vault/backups').then(({ backups }) => {
      if (items.length && (!backups[0] || Date.now() - Date.parse(backups[0].createdAt) > days * 86_400_000)) return api('POST', '/vault/backups', { scheduled: true });
    }).catch(() => { /* tried again next time */ });
    // Runs once per unlock on purpose: item edits must not trigger it.
    // eslint-disable-next-line
  }, [status, prefs.backupEvery]);

  const change = (part: Partial<Me>) => { const next = { ...account.current!, ...part }; account.current = next; setMe(next); };
  const need = () => { if (!key || !me) throw new Error('Unlock your vault first.'); return { key, me }; };

  const signUp = async (name: string, email: string, password: string) => {
    const raw = c.newVaultKey(), vaultKey = await c.useVaultKey(raw), code = c.newRecoveryCode();
    const [pw, rec] = await Promise.all([c.deriveFromPassword(password, email), c.deriveFromRecovery(code, email)]);
    await api('POST', '/auth/signup', {
      email, authHash: pw.authHash, wrappedKey: await c.wrapVaultKey(raw, pw.wrappingKey), recoveryHash: rec.authHash,
      recoveryWrappedKey: await c.wrapVaultKey(raw, rec.wrappingKey), prefs: await c.seal(vaultKey, { ...DEFAULT_PREFS, name }, 'prefs'),
    });
    // The caller shows the recovery code first, then calls finish() to enter the vault.
    return { code, finish: async () => enter(await api<Me>('GET', '/account/me'), vaultKey) };
  };
  const signIn = async (email: string, password: string, code?: string) => {
    const pw = await c.deriveFromPassword(password, email);
    await api('POST', '/auth/signin', { email, authHash: pw.authHash, code });
    const account = await api<Me>('GET', '/account/me');
    await enter(account, await c.useVaultKey(await c.unwrapVaultKey(account.wrappedKey, pw.wrappingKey)));
  };
  const recover = async (email: string, code: string, password: string) => {
    const [rec, pw] = await Promise.all([c.deriveFromRecovery(code, email), c.deriveFromPassword(password, email)]);
    const { recoveryWrappedKey } = await api<{ recoveryWrappedKey: c.Sealed }>('POST', '/auth/recover/start', { email, recoveryHash: rec.authHash });
    const raw = await c.unwrapVaultKey(recoveryWrappedKey, rec.wrappingKey);
    await api('POST', '/auth/recover/finish', { email, recoveryHash: rec.authHash, authHash: pw.authHash, wrappedKey: await c.wrapVaultKey(raw, pw.wrappingKey) });
    await enter(await api<Me>('GET', '/account/me'), await c.useVaultKey(raw));
  };
  /** Checks the master password on this device and returns the raw key, for the few actions that re-wrap it. */
  const openWith = async (password: string, who = me!) => {
    const pw = await c.deriveFromPassword(password, who.email);
    try { return { ...pw, raw: await c.unwrapVaultKey(who.wrappedKey, pw.wrappingKey) }; }
    catch { throw new Error('That master password is not right.'); }
  };
  const unlock = async (password: string) => {
    const latest = await api<Me>('GET', '/account/me').catch((error) => { if (isDown(error)) return null; if (error instanceof ApiError && error.status === 401) signedOut(); throw error; });
    // The password may have been changed on another device since this one locked.
    if (latest) { account.current = latest; setMe(latest); }
    const { raw } = await openWith(password, latest ?? me!);
    await enter(latest ?? me!, await c.useVaultKey(raw));
  };
  const signOut = async () => { try { await api('POST', '/auth/signout'); } finally { signedOut(); } };
  const changePassword = async (current: string, next: string) => {
    const old = await openWith(current), pw = await c.deriveFromPassword(next, me!.email);
    const wrappedKey = await c.wrapVaultKey(old.raw, pw.wrappingKey);
    await api('POST', '/account/password', { currentHash: old.authHash, authHash: pw.authHash, wrappedKey });
    change({ wrappedKey });
  };
  /* ── Linking a device by QR code ── */
  const startLink = async (password: string) => {
    const { raw, authHash } = await openWith(password), secret = c.newShareKey(), link = await c.deriveFromLink(secret), id = crypto.randomUUID();
    await api('POST', '/account/pair', { id, currentHash: authHash, proof: link.authHash, key: await c.wrapVaultKey(raw, link.wrappingKey) });
    return { id, url: `${location.origin}/link#${id}.${secret}` };
  };
  /** On the new device. Returns the number to compare, and wait(), which ends when the other device approves. */
  const joinLink = async (id: string, secret: string) => {
    const link = await c.deriveFromLink(secret);
    const { claim, number, email } = await api<{ claim: string; number: number; email: string }>('POST', '/public/pair/claim', { id, proof: link.authHash });
    const wait = async (going: () => boolean) => {
      while (going()) {
        const answer = await api<{ ready: boolean; key?: c.Sealed }>('POST', '/public/pair/finish', { id, claim }).catch((error) => { if (isDown(error)) return { ready: false, key: undefined }; throw error; });
        if (answer.key) { await forgetCopy(); const raw = await c.unwrapVaultKey(answer.key, link.wrappingKey); await enter(await api<Me>('GET', '/account/me'), await c.useVaultKey(raw)); return; }
        await new Promise((resolve) => setTimeout(resolve, 1300));
      }
    };
    return { number, email, wait };
  };
  const renewRecovery = async (password: string) => {
    const pw = await openWith(password), code = c.newRecoveryCode(), rec = await c.deriveFromRecovery(code, me!.email);
    await api('POST', '/account/recovery-code', { currentHash: pw.authHash, recoveryHash: rec.authHash, recoveryWrappedKey: await c.wrapVaultKey(pw.raw, rec.wrappingKey) });
    return code;
  };
  const startTwoStep = async (password: string) => (await api<{ secret: string }>('POST', '/account/two-step/start', { currentHash: (await openWith(password)).authHash })).secret;
  const enableTwoStep = async (code: string) => { await api('POST', '/account/two-step/enable', { code }); change({ twoStep: true }); };
  const disableTwoStep = async (password: string) => { await api('POST', '/account/two-step/disable', { currentHash: (await openWith(password)).authHash }); change({ twoStep: false }); };
  const deleteAccount = async (password: string) => { await api('POST', '/account/delete', { currentHash: (await openWith(password)).authHash }); signedOut(); };

  const savePrefs = async (change: Partial<Prefs>) => {
    const before = prefs, next = { ...prefs, ...change };
    setPrefs(next);
    try { await api('PUT', '/account/prefs', { prefs: await c.seal(need().key, next, 'prefs') }); }
    catch (error) { setPrefs(before); throw error; }
  };

  const add = async (list: { kind: Kind; data: Data }[]) => {
    const { key } = need();
    const sealed = await Promise.all(list.map(async (i) => ({ id: crypto.randomUUID(), kind: i.kind, data: await c.seal(key, i.data, `item:${i.kind}`) })));
    const { items: rows } = await api<{ items: RawItem[] }>('POST', '/vault/items', { items: sealed }, true);
    const saved = rows.map((row, i) => ({ ...row, data: list[i].data }));
    setItems((current) => [...saved, ...current]);
    return saved;
  };
  const edit = async (item: Item, data: Data, quiet = false) => {
    const { key } = need();
    try {
      const { item: row } = await api<{ item: RawItem }>('PUT', `/vault/items/${item.id}`, { rev: item.rev, data: await c.seal(key, data, `item:${item.kind}`), quiet });
      setItems((current) => current.map((i) => (i.id === item.id ? { ...row, data } : i)));
    } catch (error) {
      if (error instanceof ApiError && error.code === 'changed_elsewhere') await load(key);
      throw error;
    }
  };
  const remove = async (item: Item) => { await api('DELETE', `/vault/items/${item.id}`); setItems((current) => current.filter((i) => i.id !== item.id)); };
  const putFile = async (id: string, file: File) => {
    const sealed = await c.sealBytes(need().key, new Uint8Array(await file.arrayBuffer()), `file:${id}`);
    const { size } = await api<{ size: number }>('PUT', `/vault/items/${id}/file`, { file: sealed }, true);
    setItems((current) => current.map((i) => (i.id === id ? { ...i, fileSize: size } : i)));
  };
  const getFile = async (id: string) => c.openBytes(need().key, (await api<{ file: c.Sealed }>('GET', `/vault/items/${id}/file`)).file, `file:${id}`);
  const share = async (item: Item, fields: Record<string, string>, maxViews: number, hours: number) => {
    const shareKey = c.newShareKey();
    const { id } = await api<{ id: string }>('POST', '/vault/shares', {
      label: await c.seal(need().key, { title: item.data.title }, 'share-label'),
      data: await c.seal(await c.importShareKey(shareKey), { kind: item.kind, title: item.data.title, fields }, 'share'), maxViews, hours,
    });
    return `${location.origin}/s/${id}#${shareKey}`;
  };
  const openLabel = (label: c.Sealed) => c.open<{ title: string }>(need().key, label, 'share-label').then((l) => l.title, () => 'Unknown item');

  const alerts = useMemo(() => buildAlerts(items, events, prefs), [items, events, prefs]);
  const unread = alerts.filter((a) => !prefs.read.includes(a.id));
  useEffect(() => { if (status === 'ready') setBadge(unread.length); }, [status, unread.length]);
  const setKeepsCopy = async (on: boolean) => { try { on ? localStorage.removeItem('pv_no_copy') : localStorage.setItem('pv_no_copy', '1'); } catch { /* private mode */ } if (on) await load(need().key); else await forgetCopy(); };

  return {
    status, me, items, unreadable, prefs, events, alerts, unread, syncedAt, syncError, live, offlineSince, toasts, toast, dismiss, retry: start, lock,
    sync: () => load(need().key), startLink, joinLink, setKeepsCopy, setReminders: (on: boolean) => { planned.current = ''; change({ reminders: on }); }, signUp, signIn, recover, unlock, signOut, changePassword, renewRecovery, startTwoStep, enableTwoStep,
    disableTwoStep, deleteAccount, savePrefs, add, edit, remove, putFile, getFile, share, openLabel,
  };
};
type Vault = ReturnType<typeof useVaultState>;
const VaultContext = createContext<Vault | null>(null);
export const VaultProvider = ({ children }: { children: ReactNode }) => <VaultContext.Provider value={useVaultState()}>{children}</VaultContext.Provider>;
export const useVault = () => useContext(VaultContext)!;
