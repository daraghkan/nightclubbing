// GET /api/gifts?club=<id>: tips waiting for one of your clubs. POST /api/gifts { clubId } claims them all,
// once, and returns the totals for the game to add to that club.

import { authenticate, isId } from '../_lib/auth';
import { ApiError, isRecord, json, readJson } from '../_lib/http';
import { route } from '../_lib/route';

interface Totals {
  tips: number;
  cash: number | null;
  credibility: number | null;
}

const ownClub = async (db: D1Database, accountId: string, clubId: unknown): Promise<string> => {
  if (!isId(clubId)) throw new ApiError(400, 'bad_request');
  const club = await db.prepare('SELECT id FROM clubs WHERE id = ? AND account_id = ?').bind(clubId, accountId).first<{ id: string }>();
  if (!club) throw new ApiError(404, 'not_found');
  return club.id;
};

const totals = (t: Totals | null) => ({ tips: t?.tips ?? 0, cash: t?.cash ?? 0, credibility: t?.credibility ?? 0 });

export const onRequestGet = route(async ({ request, db }) => {
  const accountId = await authenticate(db, request);
  const clubId = await ownClub(db, accountId, new URL(request.url).searchParams.get('club'));
  const t = await db
    .prepare('SELECT COUNT(*) AS tips, SUM(cash) AS cash, SUM(credibility) AS credibility FROM gifts WHERE club_id = ? AND claimed_at IS NULL')
    .bind(clubId)
    .first<Totals>();
  return json(totals(t));
});

export const onRequestPost = route(async ({ request, db }) => {
  const accountId = await authenticate(db, request);
  const body = await readJson(request, 500);
  const clubId = await ownClub(db, accountId, isRecord(body) ? body.clubId : null);
  const { results } = await db
    .prepare('UPDATE gifts SET claimed_at = ? WHERE club_id = ? AND claimed_at IS NULL RETURNING cash, credibility')
    .bind(Date.now(), clubId)
    .all<{ cash: number; credibility: number }>();
  return json({
    tips: results.length,
    cash: results.reduce((sum, g) => sum + g.cash, 0),
    credibility: results.reduce((sum, g) => sum + g.credibility, 0),
  });
});
