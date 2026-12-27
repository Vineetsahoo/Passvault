import { query } from './db.js';

/*
 * Live sync over server-sent events. Each open device holds one stream. The server
 * checks a counter once a second, and only while someone is connected, so the
 * database can still go to sleep. Polling also works when the API runs as several
 * separate processes, which shared memory would not.
 */
const TICK = 1000, BEAT = 20_000, LIFE = 10 * 60_000, MAX_PER_USER = 6, MAX_TOTAL = 80;
const streams = new Set();
const encoder = new TextEncoder();
let timer, checking = false;

const send = (s, text) => { try { s.controller.enqueue(encoder.encode(text)); } catch { drop(s); } };
function drop(s) {
  streams.delete(s);
  try { s.controller.close(); } catch { /* already closed */ }
  if (!streams.size) { clearInterval(timer); timer = undefined; }
}

async function tick() {
  if (checking) return;
  checking = true;
  try {
    const open = [...streams];
    const rows = await query('select s.id, u.vault_rev::int as rev from sessions s join users u on u.id = s.user_id where s.id = any($1::uuid[]) and s.expires_at > now()', [[...new Set(open.map((s) => s.session))]]);
    const revs = new Map(rows.map((r) => [r.id, r.rev]));
    for (const s of open) {
      const rev = revs.get(s.session);
      // The session was ended from another device, so this one signs out at once.
      if (rev === undefined) { send(s, 'event: gone\ndata: 1\n\n'); drop(s); continue; }
      if (rev !== s.rev) { s.rev = rev; s.beat = Date.now(); send(s, `data: ${rev}\n\n`); }
      else if (Date.now() - s.beat > BEAT) { s.beat = Date.now(); send(s, ': still here\n\n'); }
      if (Date.now() - s.since > LIFE) drop(s); // The browser reconnects by itself.
    }
  } catch (error) { console.error('Live check skipped:', error.message); } finally { checking = false; }
}

/** Returns a stream, or null when this process is full. The app then falls back to checking once a minute. */
export function openStream(user) {
  if (streams.size >= MAX_TOTAL) return null;
  const mine = [...streams].filter((s) => s.user === user.id);
  if (mine.length >= MAX_PER_USER) { send(mine[0], 'event: busy\ndata: 1\n\n'); drop(mine[0]); }
  const s = { user: user.id, session: user.session_id, rev: Number(user.vault_rev), since: Date.now(), beat: Date.now() };
  return new ReadableStream({
    start(controller) { s.controller = controller; streams.add(s); send(s, `retry: 3000\ndata: ${s.rev}\n\n`); timer ??= setInterval(tick, TICK); },
    cancel() { drop(s); },
  });
}
export const closeStreams = () => [...streams].forEach(drop);
