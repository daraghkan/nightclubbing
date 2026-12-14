// POST /api/account: makes a guest account. No name, email or other detail is asked for.
// Returns the account id and its device secret once; only the secret's hash is kept.

import { json } from '../_lib/http';
import { newAccountId, newSecret, sha256 } from '../_lib/auth';
import { hit, networkKey, pruneExpired } from '../_lib/rateLimit';
import { route } from '../_lib/route';

// New guest accounts a day from one network. A household or a café shares one address, so this is generous.
const ACCOUNTS_PER_DAY = 20;

export const onRequestPost = route(async ({ request, db, env }) => {
  await pruneExpired(db);
  await hit(db, networkKey(request, env.RATE_LIMIT_SALT ?? 'nightclubbing', 'account'), ACCOUNTS_PER_DAY, 86_400_000);
  const id = newAccountId();
  const secret = newSecret();
  const now = Date.now();
  await db
    .prepare('INSERT INTO accounts (id, secret_hash, created_at, last_seen_at) VALUES (?, ?, ?, ?)')
    .bind(id, await sha256(secret), now, now)
    .run();
  return json({ accountId: id, secret }, 201);
});
