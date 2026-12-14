// GET /api/visit/:club: what a visitor sees of a club: its public name, numbers and look. Never the owner's
// name or cash.

import { authenticate, isId } from '../../../_lib/auth';
import { ApiError, json } from '../../../_lib/http';
import { route } from '../../../_lib/route';
import { publicView, today } from '../../../_lib/street';

interface ClubRow {
  id: string;
  account_id: string;
  public_name: string;
  heat: number;
  tier: number;
  nights: number;
  progress_json: string;
}

export const onRequestGet = route(async ({ request, db, params }) => {
  const visitor = await authenticate(db, request);
  const clubId = params.club;
  if (!isId(clubId)) throw new ApiError(400, 'bad_request');
  const club = await db
    .prepare(`SELECT id, account_id, public_name, heat, tier, nights, progress_json FROM clubs WHERE id = ? AND public_name != ''`)
    .bind(clubId)
    .first<ClubRow>();
  if (!club) throw new ApiError(404, 'not_found');
  const visited = await db.prepare('SELECT 1 AS ok FROM visits WHERE visitor_id = ? AND club_id = ? AND day = ?').bind(visitor, clubId, today()).first<{ ok: number }>();
  return json({
    clubId: club.id,
    name: club.public_name,
    heat: club.heat,
    tier: club.tier,
    nights: club.nights,
    own: club.account_id === visitor,
    visited: visited !== null,
    view: publicView(club.progress_json),
  });
});
