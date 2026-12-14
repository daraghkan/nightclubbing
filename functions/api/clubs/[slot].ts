// PUT /api/clubs/:slot saves one slot's club; DELETE /api/clubs/:slot removes it.
// PUT with clubId null starts a new club in the slot (a new game), replacing whatever was there.
// PUT with a clubId updates that club; a save older than the stored one is refused as stale, and one with
// fewer nights is refused as a conflict (a new game), after which the game sends it again as a new club.

import { heatOf } from '../../../src/data/heat';
import { authenticate, newAccountId } from '../../_lib/auth';
import { check, MAX_SAVE_BYTES, parseSave, parseSlot, STARTING } from '../../_lib/clubs';
import type { Checked } from '../../_lib/clubs';
import { ApiError, json, readJson } from '../../_lib/http';
import { grantInviteRewards, unclaimedCount } from '../../_lib/invites';
import { publicName } from '../../_lib/names';
import { hit } from '../../_lib/rateLimit';
import { route } from '../../_lib/route';

interface StoredClub extends Checked {
  id: string;
  last_played: string;
  claimed_nights: number;
  created_at: number;
  updated_at: number;
}

// Saves a minute per account, across all slots. The game syncs after each night and when it is put away.
const SAVES_PER_MINUTE = 12;

export const onRequestPut = route(async ({ request, db, params }) => {
  const accountId = await authenticate(db, request);
  const slot = parseSlot(params.slot);
  await hit(db, `save:${accountId}`, SAVES_PER_MINUTE, 60_000);
  const { clubId, save } = parseSave(await readJson(request, MAX_SAVE_BYTES + 1_000));
  const now = Date.now();
  const stored = await db
    .prepare('SELECT id, last_played, claimed_nights, created_at, updated_at, nights, credibility, tier FROM clubs WHERE account_id = ? AND slot = ?')
    .bind(accountId, slot)
    .first<StoredClub>();

  if (clubId === null) {
    const id = newAccountId();
    const checked = check(STARTING, save, 0, 0);
    await db.batch([
      db.prepare('DELETE FROM clubs WHERE account_id = ? AND slot = ?').bind(accountId, slot),
      db
        .prepare(
          `INSERT INTO clubs (id, account_id, slot, club_name, public_name, progress_json, last_played, nights, credibility, tier, heat, claimed_nights, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        )
        .bind(
          id, accountId, slot, save.clubName, publicName(save.clubName), save.progressJson, save.lastPlayed,
          checked.nights, checked.credibility, checked.tier, heatOf(checked), save.nights, now, now,
        ),
    ]);
    return json({ clubId: id, checked, heat: heatOf(checked), rewards: await unclaimedCount(db, accountId) }, 201);
  }

  // Nights only ever grow within one club, so fewer nights than before means a new game in this slot.
  if (!stored || stored.id !== clubId || save.nights < stored.claimed_nights) throw new ApiError(409, 'conflict');
  if (save.lastPlayed < stored.last_played) throw new ApiError(409, 'stale');
  const checked = check(stored, save, (now - stored.updated_at) / 3_600_000, (now - stored.created_at) / 3_600_000);
  await db
    .prepare(
      `UPDATE clubs SET club_name = ?, public_name = ?, progress_json = ?, last_played = ?, nights = ?, credibility = ?, tier = ?, heat = ?,
         claimed_nights = ?, updated_at = ?
       WHERE id = ?`,
    )
    .bind(
      save.clubName, publicName(save.clubName), save.progressJson, save.lastPlayed,
      checked.nights, checked.credibility, checked.tier, heatOf(checked), save.nights, now, stored.id,
    )
    .run();
  await grantInviteRewards(db, accountId);
  return json({ clubId: stored.id, checked, heat: heatOf(checked), rewards: await unclaimedCount(db, accountId) });
});

export const onRequestDelete = route(async ({ request, db, params }) => {
  const accountId = await authenticate(db, request);
  const slot = parseSlot(params.slot);
  await db.prepare('DELETE FROM clubs WHERE account_id = ? AND slot = ?').bind(accountId, slot).run();
  return new Response(null, { status: 204 });
});
