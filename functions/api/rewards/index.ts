// GET /api/rewards: this account's invite rewards, claimed or not, with the friend's club name and which side
// of the invite this account was on.

import { authenticate } from '../../_lib/auth';
import { json } from '../../_lib/http';
import { route } from '../../_lib/route';

interface RewardRow {
  id: string;
  kind: string;
  claimed_at: number | null;
  friend_id: string;
  friend_club: string | null;
}

export const onRequestGet = route(async ({ request, db }) => {
  const accountId = await authenticate(db, request);
  const { results } = await db
    .prepare(
      `SELECT r.id, r.kind, r.claimed_at, r.friend_id,
         (SELECT c.public_name FROM clubs c WHERE c.account_id = r.friend_id AND c.public_name != '' ORDER BY c.heat DESC LIMIT 1) AS friend_club
       FROM rewards r WHERE r.account_id = ? ORDER BY r.created_at`,
    )
    .bind(accountId)
    .all<RewardRow>();
  const me = await db.prepare('SELECT invited_by FROM accounts WHERE id = ?').bind(accountId).first<{ invited_by: string | null }>();
  return json({
    rewards: results.map((r) => ({
      id: r.id,
      kind: r.kind,
      claimed: r.claimed_at !== null,
      friendClub: r.friend_club,
      // joined: this account came through the friend's link; inviter: the friend came through this account's.
      role: r.friend_id === me?.invited_by ? 'joined' : 'inviter',
    })),
  });
});
