// POST /api/visit/:club/tip: leaves a tip at a club, once a day per club. See functions/_lib/street.ts for
// what it gives and the limits.

import { authenticate, isId, randomId } from '../../../_lib/auth';
import { ApiError, json } from '../../../_lib/http';
import { route } from '../../../_lib/route';
import { TIP, TIPS_PER_CLUB_PER_DAY, today, VISITOR_CASH, VISITS_PAID_PER_DAY } from '../../../_lib/street';

export const onRequestPost = route(async ({ request, db, params }) => {
  const visitor = await authenticate(db, request);
  const clubId = params.club;
  if (!isId(clubId)) throw new ApiError(400, 'bad_request');
  const club = await db.prepare(`SELECT account_id FROM clubs WHERE id = ? AND public_name != ''`).bind(clubId).first<{ account_id: string }>();
  if (!club) throw new ApiError(404, 'not_found');
  if (club.account_id === visitor) throw new ApiError(409, 'conflict');
  const day = today();
  const paid = await db.prepare('SELECT COUNT(*) AS n FROM visits WHERE visitor_id = ? AND day = ? AND rewarded = 1').bind(visitor, day).first<{ n: number }>();
  const tips = await db.prepare('SELECT COUNT(*) AS n FROM visits WHERE club_id = ? AND day = ?').bind(clubId, day).first<{ n: number }>();
  const visitorPaid = (paid?.n ?? 0) < VISITS_PAID_PER_DAY;
  const clubPaid = (tips?.n ?? 0) < TIPS_PER_CLUB_PER_DAY;
  const now = Date.now();
  const visit = await db
    .prepare('INSERT OR IGNORE INTO visits (visitor_id, club_id, day, rewarded, created_at) VALUES (?, ?, ?, ?, ?)')
    .bind(visitor, clubId, day, visitorPaid ? 1 : 0, now)
    .run();
  if (visit.meta.changes === 0) throw new ApiError(409, 'stale');
  if (clubPaid) {
    await db.prepare('INSERT INTO gifts (id, club_id, cash, credibility, created_at) VALUES (?, ?, ?, ?, ?)').bind(randomId(16), clubId, TIP.cash, TIP.credibility, now).run();
  }
  return json({ visitorCash: visitorPaid ? VISITOR_CASH : 0, clubTipped: clubPaid });
});
