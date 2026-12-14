// GET /api/board?club=<club id>: the hottest real clubs, by heat the server worked out from its checked
// numbers (functions/_lib/clubs.ts). With a club id, also that club's place among all of them.
// Only clubs that have run a night and synced in the last 30 days are on the board (a club saved before
// the board existed joins at its next sync). Names are public names (functions/_lib/names.ts).

import { isId } from '../_lib/auth';
import { json } from '../_lib/http';
import { route } from '../_lib/route';

const TOP = 20;
const ACTIVE_MS = 30 * 86_400_000;

interface BoardClub {
  id: string;
  public_name: string;
  heat: number;
  tier: number;
  nights: number;
}

export const onRequestGet = route(async ({ request, db }) => {
  const since = Date.now() - ACTIVE_MS;
  const { results } = await db
    .prepare(`SELECT id, public_name, heat, tier, nights FROM clubs WHERE nights >= 1 AND public_name != '' AND updated_at > ? ORDER BY heat DESC, updated_at ASC LIMIT ?`)
    .bind(since, TOP)
    .all<BoardClub>();
  const total = await db.prepare(`SELECT COUNT(*) AS n FROM clubs WHERE nights >= 1 AND public_name != '' AND updated_at > ?`).bind(since).first<{ n: number }>();
  const clubId = new URL(request.url).searchParams.get('club');
  let you: { clubId: string; heat: number; rank: number } | null = null;
  if (isId(clubId)) {
    const mine = await db.prepare('SELECT heat FROM clubs WHERE id = ?').bind(clubId).first<{ heat: number }>();
    if (mine) {
      const above = await db
        .prepare(`SELECT COUNT(*) AS n FROM clubs WHERE nights >= 1 AND public_name != '' AND updated_at > ? AND heat > ? AND id != ?`)
        .bind(since, mine.heat, clubId)
        .first<{ n: number }>();
      you = { clubId, heat: mine.heat, rank: (above?.n ?? 0) + 1 };
    }
  }
  return json({
    clubs: results.map((c) => ({ clubId: c.id, name: c.public_name, heat: c.heat, tier: c.tier, nights: c.nights })),
    total: total?.n ?? 0,
    you,
  });
});
