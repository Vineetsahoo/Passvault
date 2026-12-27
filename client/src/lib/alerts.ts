import { daysUntil, expiryText, formatTime } from './dates.ts';
import { strength } from './passwords.ts';
import type { HistoryEvent, Item, Prefs } from './types.ts';

export type Alert = { id: string; group: 'expiry' | 'security' | 'sign-in'; title: string; body: string; urgent: boolean; to: string; at?: string };
export const LINK: Record<Item['kind'], string> = { password: '/dashboard/passwords', pass: '/dashboard/passes', document: '/dashboard/documents' };

export function passwordHealth(items: Item[]) {
  const passwords = items.filter((i) => i.kind === 'password' && i.data.password);
  const uses = new Map<string, number>();
  for (const { data } of passwords) uses.set(data.password!, (uses.get(data.password!) ?? 0) + 1);
  const weak = passwords.filter((i) => strength(i.data.password!) <= 1);
  const reused = passwords.filter((i) => uses.get(i.data.password!)! > 1);
  const old = passwords.filter((i) => Date.now() - Date.parse(i.data.changedAt ?? i.createdAt) > 365 * 86_400_000);
  const flagged = new Set([...weak, ...reused]);
  // The share of passwords with neither problem. Age alone is a hint, not a fault.
  const score = passwords.length ? Math.round((1 - flagged.size / passwords.length) * 100) : null;
  return { passwords, weak, reused, old, score };
}

/** Alerts are worked out here, on the device, because the server cannot read expiry dates. */
export function buildAlerts(items: Item[], events: HistoryEvent[], prefs: Prefs): Alert[] {
  const expiring = items.flatMap((i): Alert[] => {
    const date = i.data.expiresOn;
    if (!date || daysUntil(date) > prefs.remindDays) return [];
    return [{ id: `exp:${i.id}:${date}`, group: 'expiry', title: i.data.title, body: expiryText(date), urgent: daysUntil(date) <= 7, to: LINK[i.kind] }];
  }).sort((a, b) => Number(b.urgent) - Number(a.urgent));
  const { weak, reused } = passwordHealth(items);
  const security: Alert[] = [];
  if (weak.length) security.push({ id: `weak:${weak.length}`, group: 'security', title: `${weak.length} weak password${weak.length > 1 ? 's' : ''}`, body: 'Replace them with generated ones.', urgent: true, to: '/dashboard/monitoring' });
  if (reused.length) security.push({ id: `reused:${reused.length}`, group: 'security', title: `${reused.length} passwords are reused`, body: 'One leak would open every account that shares it.', urgent: true, to: '/dashboard/monitoring' });
  const signIns = events.filter((e) => ['signin', 'device.linked', 'signin.failed', 'account.recovered', 'share.opened'].includes(e.type)).slice(0, 20).map((e): Alert => ({
    id: `ev:${e.id}`, group: 'sign-in', urgent: e.type === 'signin.failed' || e.type === 'account.recovered', to: e.type === 'share.opened' ? '/dashboard/sharing' : '/dashboard/devices', at: e.at,
    title: { signin: 'New sign-in', 'device.linked': 'Device linked by QR code', 'signin.failed': 'Failed sign-in attempt', 'account.recovered': 'Account recovered', 'share.opened': 'Shared link opened' }[e.type]!,
    body: `${e.device ?? 'Unknown device'}, ${formatTime(e.at)}`,
  }));
  return [...expiring, ...security, ...signIns];
}
