// GET /api/invite: this account's public invite code, made on first ask. It goes in the free entry pass link.

import { authenticate } from '../../_lib/auth';
import { json } from '../../_lib/http';
import { newInviteCode } from '../../_lib/invites';
import { route } from '../../_lib/route';

export const onRequestGet = route(async ({ request, db }) => {
  const accountId = await authenticate(db, request);
  const row = await db.prepare('SELECT invite_code FROM accounts WHERE id = ?').bind(accountId).first<{ invite_code: string | null }>();
  if (row?.invite_code) return json({ code: row.invite_code });
  // A clash with another account's code is all but impossible; the unique index refuses it if it happens.
  const code = newInviteCode();
  await db.prepare('UPDATE accounts SET invite_code = ? WHERE id = ? AND invite_code IS NULL').bind(code, accountId).run();
  const after = await db.prepare('SELECT invite_code FROM accounts WHERE id = ?').bind(accountId).first<{ invite_code: string | null }>();
  return json({ code: after?.invite_code ?? code });
});
