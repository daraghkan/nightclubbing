// GET /api/clubs: the account's clubs, one per save slot, with their saves, so another device can load them.

import { authenticate } from '../../_lib/auth';
import { json } from '../../_lib/http';
import { route } from '../../_lib/route';

interface ClubRow {
  id: string;
  slot: number;
  progress_json: string;
  last_played: string;
  nights: number;
  credibility: number;
  tier: number;
}

export const onRequestGet = route(async ({ request, db }) => {
  const accountId = await authenticate(db, request);
  const { results } = await db
    .prepare('SELECT id, slot, progress_json, last_played, nights, credibility, tier FROM clubs WHERE account_id = ? ORDER BY slot')
    .bind(accountId)
    .all<ClubRow>();
  return json({
    accountId,
    clubs: results.map((r) => ({
      clubId: r.id,
      slot: r.slot,
      lastPlayed: r.last_played,
      progress: JSON.parse(r.progress_json) as unknown,
      checked: { nights: r.nights, credibility: r.credibility, tier: r.tier },
    })),
  });
});
