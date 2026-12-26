export class ApiError extends Error {
  status: number; code: string;
  constructor(status: number, code: string, message: string) { super(message); this.status = status; this.code = code; }
}

export async function api<T = { ok: true }>(method: 'GET' | 'POST' | 'PUT' | 'DELETE', path: string, body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`/api${path}`, {
      method, credentials: 'same-origin', body: method === 'GET' ? undefined : JSON.stringify(body ?? {}),
      headers: { 'content-type': 'application/json', 'x-passvault': '1' },
    });
  } catch {
    throw new ApiError(0, 'offline', 'No connection. Check your internet and try again.');
  }
  const data = await res.json().catch(() => null);
  if (!res.ok || !data) throw new ApiError(res.status, data?.error ?? 'unavailable', data?.message ?? 'The server did not answer. Try again in a moment.');
  return data as T;
}
export const message = (error: unknown) => (error instanceof Error ? error.message : 'Something went wrong. Try again.');
