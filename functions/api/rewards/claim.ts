// POST /api/rewards/claim { id }: marks a reward as claimed, once. The game then adds it to the club in play.

import { authenticate } from '../../_lib/auth';
import { ApiError, isRecord, json, readJson } from '../../_lib/http';
import { route } from '../../_lib/route';

export const onRequestPost = route(async ({ request, db }) => {
  const accountId = await authenticate(db, request);
  const body = await readJson(request, 500);
  const id = isRecord(body) && typeof body.id === 'string' ? body.id : '';
  const row = await db
    .prepare('UPDATE rewards SET claimed_at = ? WHERE id = ? AND account_id = ? AND claimed_at IS NULL RETURNING kind')
    .bind(Date.now(), id, accountId)
    .first<{ kind: string }>();
  if (!row) throw new ApiError(409, 'conflict');
  return json({ id, kind: row.kind });
});
