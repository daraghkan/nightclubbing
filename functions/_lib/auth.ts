// Accounts: an account id and a device secret, made by the server and kept in the browser. A guest account
// has one device; signing in by email (functions/api/sign-in/) adds a device secret for another phone.
// The server stores only a SHA-256 hash of the secret. Requests carry "Authorization: Bearer <id>.<secret>".

import { ApiError } from './http';

const encoder = new TextEncoder();

const toHex = (bytes: ArrayBuffer): string => [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, '0')).join('');

export const sha256 = async (text: string): Promise<string> => toHex(await crypto.subtle.digest('SHA-256', encoder.encode(text)));

// Lower-case letters and digits only, so ids are safe in links and easy to check.
const ALPHABET = 'abcdefghijkmnopqrstuvwxyz23456789';

export const randomId = (length: number): string => {
  const bytes = crypto.getRandomValues(new Uint8Array(length));
  return [...bytes].map((b) => ALPHABET[b % ALPHABET.length] ?? 'a').join('');
};

const ID_LENGTH = 16;
const SECRET_LENGTH = 40;
const ID_PATTERN = new RegExp(`^[${ALPHABET}]{${ID_LENGTH}}$`);
const SECRET_PATTERN = new RegExp(`^[${ALPHABET}]{${SECRET_LENGTH}}$`);

export const newAccountId = (): string => randomId(ID_LENGTH);
export const newSecret = (): string => randomId(SECRET_LENGTH);
export const isId = (value: unknown): value is string => typeof value === 'string' && ID_PATTERN.test(value);

const sameHash = (a: string, b: string): boolean => {
  const x = encoder.encode(a);
  const y = encoder.encode(b);
  return x.byteLength === y.byteLength && crypto.subtle.timingSafeEqual(x, y);
};

// Checks the request's device secret and returns the account id. Updates last_seen_at at most once an hour.
export const authenticate = async (db: D1Database, request: Request): Promise<string> => {
  const header = request.headers.get('authorization') ?? '';
  const match = /^Bearer ([a-z0-9]+)\.([a-z0-9]+)$/.exec(header);
  const id = match?.[1];
  const secret = match?.[2];
  if (!id || !secret || !ID_PATTERN.test(id) || !SECRET_PATTERN.test(secret)) throw new ApiError(401, 'unauthorised');
  const row = await db.prepare('SELECT secret_hash, last_seen_at FROM accounts WHERE id = ?').bind(id).first<{ secret_hash: string; last_seen_at: number }>();
  if (!row) throw new ApiError(401, 'unauthorised');
  const hash = await sha256(secret);
  // The first device's secret is on the account; devices signed in by email have their own row.
  if (!sameHash(row.secret_hash, hash)) {
    const device = await db.prepare('SELECT 1 AS ok FROM devices WHERE secret_hash = ? AND account_id = ?').bind(hash, id).first<{ ok: number }>();
    if (!device) throw new ApiError(401, 'unauthorised');
  }
  const now = Date.now();
  if (now - row.last_seen_at > 3_600_000) await db.prepare('UPDATE accounts SET last_seen_at = ? WHERE id = ?').bind(now, id).run();
  return id;
};
