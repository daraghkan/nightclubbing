// POST /api/sign-in/verify { token }: uses a sign-in link from this phone.
// The account it signs in to is the one that already has this email, or else the account that asked for
// the link, which then gets the email. When that is not this phone's account, the reply carries a new
// device secret for it, and the phone switches account. Each link works once.

import { authenticate, newSecret, sha256 } from '../../_lib/auth';
import { ApiError, isRecord, json, readJson } from '../../_lib/http';
import { route } from '../../_lib/route';

interface LinkRow {
  email: string;
  account_id: string;
  expires_at: number;
}

export const onRequestPost = route(async ({ request, db }) => {
  const caller = await authenticate(db, request);
  const body = await readJson(request, 1_000);
  if (!isRecord(body) || typeof body.token !== 'string' || !/^[a-z0-9]{40}$/.test(body.token)) throw new ApiError(400, 'bad_request');
  const tokenHash = await sha256(body.token);
  const link = await db.prepare('DELETE FROM sign_in_links WHERE token_hash = ? RETURNING email, account_id, expires_at').bind(tokenHash).first<LinkRow>();
  if (!link || link.expires_at < Date.now()) throw new ApiError(410, 'invalid_link');

  const owner = await db.prepare('SELECT id FROM accounts WHERE email = ?').bind(link.email).first<{ id: string }>();
  const target = owner?.id ?? link.account_id;
  if (!owner) await db.prepare('UPDATE accounts SET email = ? WHERE id = ? AND email IS NULL').bind(link.email, target).run();

  if (target === caller) return json({ email: link.email, switched: false });
  const secret = newSecret();
  await db.prepare('INSERT INTO devices (secret_hash, account_id, created_at) VALUES (?, ?, ?)').bind(await sha256(secret), target, Date.now()).run();
  return json({ email: link.email, switched: true, accountId: target, secret });
});
