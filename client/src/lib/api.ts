export class ApiError extends Error {
  status: number; code: string;
  constructor(status: number, code: string, message: string) { super(message); this.status = status; this.code = code; }
}

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Calls that are safe to repeat (reads, deletes, versioned edits, and adds with ids) are tried again
 * when the connection drops or the server is starting. Everything else is sent exactly once.
 */
export async function api<T = { ok: true }>(method: 'GET' | 'POST' | 'PUT' | 'DELETE', path: string, body?: unknown, again = method === 'GET'): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try { return await send<T>(method, path, body); } catch (error) {
      const passing = error instanceof ApiError && [0, 502, 503, 504].includes(error.status);
      if (!again || !passing || attempt === 2 || !navigator.onLine) throw error;
      await pause(500 * 2 ** attempt);
    }
  }
}
async function send<T>(method: string, path: string, body: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`/api${path}`, {
      method, credentials: 'same-origin', body: method === 'GET' ? undefined : JSON.stringify(body ?? {}),
      headers: { 'content-type': 'application/json', 'x-passvault': '1' }, signal: AbortSignal.timeout(path.endsWith('/file') ? 60_000 : 20_000),
    });
  } catch (error) {
    if ((error as Error).name === 'TimeoutError') throw new ApiError(0, 'timeout', 'That took too long. Check your connection and try again.');
    throw new ApiError(0, 'offline', 'No connection. Check your internet and try again.');
  }
  const data = await res.json().catch(() => null);
  if (!res.ok || !data) throw new ApiError(res.ok ? 502 : res.status, data?.error ?? 'unavailable', data?.message ?? 'The server did not answer. Try again in a moment.');
  return data as T;
}
export const message = (error: unknown) => (error instanceof Error ? error.message : 'Something went wrong. Try again.');
