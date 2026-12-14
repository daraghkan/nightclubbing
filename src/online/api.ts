// Calls to the game's server (functions/api/). The game works without it: every call can fail, and a
// failure only means the save stays on this phone for now. Under plain `pnpm dev` there is no server.

export type ApiResult<T> = { ok: true; status: number; data: T } | { ok: false; status: number; code: string };

const TIMEOUT_MS = 6_000;

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;

export interface Credentials {
  accountId: string;
  secret: string;
}

export const request = async <T>(
  method: 'GET' | 'POST' | 'PUT' | 'DELETE',
  path: string,
  options: { credentials?: Credentials; body?: unknown; keepalive?: boolean } = {},
): Promise<ApiResult<T>> => {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const headers: Record<string, string> = {};
    if (options.body !== undefined) headers['content-type'] = 'application/json';
    if (options.credentials) headers.authorization = `Bearer ${options.credentials.accountId}.${options.credentials.secret}`;
    const response = await fetch(path, {
      method,
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
      signal: controller.signal,
      keepalive: options.keepalive ?? false,
      credentials: 'omit',
    });
    // Without a server (pnpm dev), the page itself comes back instead of JSON.
    if (!(response.headers.get('content-type') ?? '').includes('application/json')) {
      return response.status === 204 ? { ok: true, status: 204, data: null as T } : { ok: false, status: 0, code: 'no_server' };
    }
    const body = (await response.json()) as unknown;
    if (response.ok) return { ok: true, status: response.status, data: body as T };
    const code = isRecord(body) && typeof body.error === 'string' ? body.error : 'unknown';
    return { ok: false, status: response.status, code };
  } catch (error: unknown) {
    const code = error instanceof DOMException && error.name === 'AbortError' ? 'timeout' : 'offline';
    return { ok: false, status: 0, code };
  } finally {
    window.clearTimeout(timer);
  }
};
