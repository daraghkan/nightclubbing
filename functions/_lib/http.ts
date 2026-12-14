// JSON replies and the one error shape every route uses: { error: <code> } with an HTTP status.

export type ErrorCode =
  | 'no_database'
  | 'unauthorised'
  | 'bad_request'
  | 'not_found'
  | 'conflict'
  | 'stale'
  | 'too_large'
  | 'rate_limited'
  | 'email_unavailable'
  | 'invalid_link'
  | 'server_error';

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: ErrorCode,
  ) {
    super(code);
  }
}

const HEADERS = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } as const;

export const json = (body: unknown, status = 200): Response => new Response(JSON.stringify(body), { status, headers: HEADERS });

export const errorResponse = (error: unknown): Response => {
  if (error instanceof ApiError) return json({ error: error.code }, error.status);
  console.error('Unexpected server error', error);
  return json({ error: 'server_error' }, 500);
};

// Reads a JSON body of at most maxBytes.
export const readJson = async (request: Request, maxBytes: number): Promise<unknown> => {
  const text = await request.text();
  if (text.length > maxBytes) throw new ApiError(413, 'too_large');
  try {
    return JSON.parse(text) as unknown;
  } catch {
    throw new ApiError(400, 'bad_request');
  }
};

export const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);
