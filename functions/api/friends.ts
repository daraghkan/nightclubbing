// POST /api/friends { code }: adds the account with this invite code as a friend, both ways, so each club
// is on the other's street. No rewards come from this; those need a new player (functions/_lib/invites.ts).

import { authenticate } from '../_lib/auth';
import { ApiError, isRecord, json, readJson } from '../_lib/http';
import { hit } from '../_lib/rateLimit';
import { route } from '../_lib/route';
import { MAX_FRIENDS } from '../_lib/street';

export const onRequestPost = route(async ({ request, db }) => {
  const accountId = await authenticate(db, request);
  await hit(db, `friends:${accountId}`, 20, 86_400_000);
  const body = await readJson(request, 500);
  const code = isRecord(body) && typeof body.code === 'string' ? body.code.trim().toLowerCase() : '';
  if (!/^[a-z0-9]{8}$/.test(code)) throw new ApiError(400, 'bad_request');
  const friend = await db.prepare('SELECT id FROM accounts WHERE invite_code = ?').bind(code).first<{ id: string }>();
  if (!friend || friend.id === accountId) throw new ApiError(404, 'not_found');
  const count = await db.prepare('SELECT COUNT(*) AS n FROM friends WHERE account_id = ?').bind(accountId).first<{ n: number }>();
  if ((count?.n ?? 0) >= MAX_FRIENDS) throw new ApiError(409, 'conflict');
  const now = Date.now();
  await db
    .prepare('INSERT OR IGNORE INTO friends (account_id, friend_id, created_at) VALUES (?, ?, ?), (?, ?, ?)')
    .bind(accountId, friend.id, now, friend.id, accountId, now)
    .run();
  return json({ added: true });
});
