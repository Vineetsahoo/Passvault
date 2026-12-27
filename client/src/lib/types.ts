import type { Sealed } from './crypto.ts';

export type Kind = 'password' | 'pass' | 'document' | 'transaction';
/** Decrypted content. Every value is a string so one form can edit all kinds. */
export type Data = { title: string } & Record<string, string | undefined>;
export type Item = { id: string; kind: Kind; data: Data; rev: number; createdAt: string; updatedAt: string; fileSize: number | null };
/** Up to five earlier passwords, newest first, kept inside the encrypted item. */
export type OldPassword = { value: string; until: string };
export type RawItem = Omit<Item, 'data'> & { data: Sealed };
export type Prefs = {
  name: string;
  autoLockMinutes: number;
  remindDays: number;
  backupEvery: 'off' | 'daily' | 'weekly' | 'monthly';
  read: string[];
  profile: Record<string, string>;
};
export const DEFAULT_PREFS: Prefs = { name: '', autoLockMinutes: 15, remindDays: 30, backupEvery: 'weekly', read: [], profile: {} };
export type Me = { id: string; email: string; wrappedKey: Sealed; prefs: Sealed | null; twoStep: boolean; createdAt: string; reminders?: boolean };
export type HistoryEvent = { id: number; type: string; detail: string | null; device: string | null; at: string };
