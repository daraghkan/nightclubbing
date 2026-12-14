// GET /api/street: the clubs on your street. Friends first (from invites, or added by code), then the
// hottest neighbours so a new street never looks empty. Each says whether you have tipped it today.

import { authenticate } from '../_lib/auth';
import { json } from '../_lib/http';
import { route } from '../_lib/route';
import { today } from '../_lib/street';

interface StreetRow {
  id: string;
  public_name: string;
  heat: number;
  tier: number;
  nights: number;
  decor: string | null;
  visited: number;
}

const COLUMNS = `c.id, c.public_name, c.heat, c.tier, c.nights, json_extract(c.progress_json, '$.decor') AS decor,
  EXISTS (SELECT 1 FROM visits v WHERE v.visitor_id = ?1 AND v.club_id = c.id AND v.day = ?2) AS visited`;

export const onRequestGet = route(async ({ request, db }) => {
  const accountId = await authenticate(db, request);
  const day = today();
  const friends = await db
    .prepare(
      `SELECT ${COLUMNS} FROM clubs c
       WHERE c.account_id IN (SELECT friend_id FROM friends WHERE account_id = ?1) AND c.public_name != ''
       ORDER BY c.heat DESC LIMIT 30`,
    )
    .bind(accountId, day)
    .all<StreetRow>();
  const neighbours = await db
    .prepare(
      `SELECT ${COLUMNS} FROM clubs c
       WHERE c.account_id != ?1 AND c.account_id NOT IN (SELECT friend_id FROM friends WHERE account_id = ?1)
         AND c.public_name != '' AND c.nights >= 1 AND c.updated_at > ?3
       ORDER BY c.heat DESC LIMIT 6`,
    )
    .bind(accountId, day, Date.now() - 30 * 86_400_000)
    .all<StreetRow>();
  const shape = (friend: boolean) => (r: StreetRow) => ({
    clubId: r.id,
    name: r.public_name,
    heat: r.heat,
    tier: r.tier,
    nights: r.nights,
    decor: r.decor,
    visited: r.visited === 1,
    friend,
  });
  return json({ clubs: [...friends.results.map(shape(true)), ...neighbours.results.map(shape(false))] });
});
