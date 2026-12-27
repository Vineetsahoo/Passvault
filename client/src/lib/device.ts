import { useSyncExternalStore } from 'react';
import { api } from './api.ts';

/* ── Installing ── */
type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };
let installEvent: InstallEvent | null = null;
const watchers = new Set<() => void>();
const tell = () => watchers.forEach((w) => w());
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installEvent = e as InstallEvent; tell(); });
addEventListener('appinstalled', () => { installEvent = null; tell(); });
export const isInstalled = () => matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;
export const isApple = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
export const useCanInstall = () => useSyncExternalStore((w) => { watchers.add(w); return () => watchers.delete(w); }, () => installEvent !== null);
export async function install() { const e = installEvent; if (!e) return false; await e.prompt(); const { outcome } = await e.userChoice; installEvent = null; tell(); return outcome === 'accepted'; }

/* ── Notifications ── */
export type Alerts = { pushKey: string; push: string | null; emailAvailable: boolean; email: boolean };
export const canPush = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const bytes = (text: string) => Uint8Array.from(atob(text.replaceAll('-', '+').replaceAll('_', '/')), (c) => c.charCodeAt(0));
const worker = async () => (await navigator.serviceWorker.getRegistration()) ?? Promise.race([navigator.serviceWorker.ready, new Promise<never>((_, no) => setTimeout(() => no(new Error('The app is still being saved to this device. Reload the page and try again.')), 8000))]);

export async function turnOnPush(pushKey: string) {
  if (await Notification.requestPermission() !== 'granted') throw new Error('Notifications are blocked for this site. Allow them in your browser or phone settings, then try again.');
  const { pushManager } = await worker();
  const old = await pushManager.getSubscription();
  // A subscription made for another key can't be used, so it is replaced.
  if (old) await old.unsubscribe();
  const made = await pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(pushKey) }).catch(() => { throw new Error('This browser could not set up notifications. Brave users: turn on "Use Google services for push messaging" first.'); });
  const { endpoint, keys } = made.toJSON();
  await api('PUT', '/account/push', { endpoint, p256dh: keys!.p256dh, auth: keys!.auth });
  return endpoint!;
}
export async function turnOffPush() {
  await api('DELETE', '/account/push');
  await (await (await navigator.serviceWorker.getRegistration())?.pushManager.getSubscription())?.unsubscribe();
}

/* ── The number on the app's icon ── */
export const setBadge = (n: number) => { const nav = navigator as { setAppBadge?: (n: number) => Promise<void>; clearAppBadge?: () => Promise<void> }; (n ? nav.setAppBadge?.(n) : nav.clearAppBadge?.())?.catch(() => { /* not installed */ }); };

/** Keeps the screen on while a code is being shown. */
export async function stayAwake(): Promise<() => void> {
  try { const lock = await navigator.wakeLock.request('screen'); return () => { lock.release().catch(() => {}); }; } catch { return () => {}; }
}
