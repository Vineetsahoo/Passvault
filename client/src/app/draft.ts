import type { Data, Kind } from '../lib/types.ts';

/* Something scanned before the vault was open. It waits in memory only, so closing the page forgets it. */
let draft: { kind: Kind; data: Data } | null = null;
export const leaveDraft = (next: { kind: Kind; data: Data }) => { draft = next; };
export const hasDraft = () => draft;
/** Read during a render, so it is cleared a moment later rather than on the first read. */
export const takeDraft = (kind: Kind) => { if (draft?.kind !== kind) return null; const { data } = draft; setTimeout(() => { draft = null; }); return { ...data }; };
