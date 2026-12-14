// Counters that expire, kept in D1. A key is always a hash, never a raw address or id.

import { ApiError } from './http';
import { sha256 } from './auth';

// Adds one to the counter for this key and throws rate_limited once it passes the limit within the window.
export const hit = async (db: D1Database, rawKey: string, limit: number, windowMs: number): Promise<void> => {
  const now = Date.now();
  const key = await sha256(rawKey);
  const row = await db
    .prepare(
      `INSERT INTO rate_limits (key, count, expires_at) VALUES (?1, 1, ?2)
       ON CONFLICT (key) DO UPDATE SET
         count = CASE WHEN expires_at < ?3 THEN 1 ELSE count + 1 END,
         expires_at = CASE WHEN expires_at < ?3 THEN ?2 ELSE expires_at END
       RETURNING count`,
    )
    .bind(key, now + windowMs, now)
    .first<{ count: number }>();
  if ((row?.count ?? 0) > limit) throw new ApiError(429, 'rate_limited');
};

// Removes expired counters. Run on every new account, so a network's counter never outlives its day by long.
export const pruneExpired = async (db: D1Database): Promise<void> => {
  await db.prepare('DELETE FROM rate_limits WHERE expires_at < ?').bind(Date.now()).run();
};

// The caller's network, hashed with the date and a secret salt (RATE_LIMIT_SALT), so the stored key cannot be
// turned back into an address without the salt.
export const networkKey = (request: Request, salt: string, purpose: string): string => {
  const address = request.headers.get('cf-connecting-ip') ?? 'unknown';
  const day = new Date().toISOString().slice(0, 10);
  return `${purpose}:${day}:${salt}:${address}`;
};
