// POST /api/invite/accept { code }: records that a friend's pass link brought this account to the game.
// Only a new account (made in the last 7 days, no night played yet, never invited) can accept, and an
// inviter can bring at most INVITES_PER_WEEK accounts a week. Rewards follow once nights are played.

import { authenticate } from '../../_lib/auth';
import { ApiError, isRecord, json, readJson } from '../../_lib/http';
import { INVITE_CODE_LENGTH, INVITE_WINDOW_MS, INVITES_PER_WEEK } from '../../_lib/invites';
import { route } from '../../_lib/route';

export const onRequestPost = route(async ({ request, db }) => {
  const accountId = await authenticate(db, request);
  const body = await readJson(request, 500);
  const code = isRecord(body) && typeof body.code === 'string' ? body.code : '';
  if (!new RegExp(`^[a-z0-9]{${INVITE_CODE_LENGTH}}$`).test(code)) throw new ApiError(400, 'bad_request');
  const inviter = await db.prepare('SELECT id FROM accounts WHERE invite_code = ?').bind(code).first<{ id: string }>();
  if (!inviter) throw new ApiError(404, 'not_found');
  const me = await db.prepare('SELECT created_at, invited_by FROM accounts WHERE id = ?').bind(accountId).first<{ created_at: number; invited_by: string | null }>();
  const played = await db.prepare('SELECT MAX(nights) AS nights FROM clubs WHERE account_id = ?').bind(accountId).first<{ nights: number | null }>();
  const now = Date.now();
  if (!me || me.invited_by !== null || inviter.id === accountId || now - me.created_at > INVITE_WINDOW_MS || (played?.nights ?? 0) > 0) {
    throw new ApiError(409, 'conflict');
  }
  const recent = await db
    .prepare('SELECT COUNT(*) AS n FROM accounts WHERE invited_by = ? AND invited_at > ?')
    .bind(inviter.id, now - 7 * 86_400_000)
    .first<{ n: number }>();
  if ((recent?.n ?? 0) >= INVITES_PER_WEEK) throw new ApiError(429, 'rate_limited');
  await db.batch([
    db.prepare('UPDATE accounts SET invited_by = ?, invited_at = ? WHERE id = ? AND invited_by IS NULL').bind(inviter.id, now, accountId),
    // Friends on each other's street.
    db.prepare('INSERT OR IGNORE INTO friends (account_id, friend_id, created_at) VALUES (?, ?, ?), (?, ?, ?)').bind(accountId, inviter.id, now, inviter.id, accountId, now),
  ]);
  return json({ accepted: true });
});
