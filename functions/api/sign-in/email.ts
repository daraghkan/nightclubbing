// POST /api/sign-in/email { email }: emails a one-use sign-in link for this account (it works for 30 minutes).
// Opening the link on any phone brings this account's clubs there. Nothing is stored about the email until
// the link is used, except inside the link record, which is deleted when used or replaced.
// DELETE /api/sign-in/email: removes the email from this account; it stays a guest account on this phone.

import { authenticate, randomId, sha256 } from '../../_lib/auth';
import { ApiError, isRecord, json, readJson } from '../../_lib/http';
import { mailerFor } from '../../_lib/mail';
import { hit } from '../../_lib/rateLimit';
import { route } from '../../_lib/route';

const LINK_MS = 30 * 60_000;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const cleanEmail = (value: unknown): string => {
  if (typeof value !== 'string') throw new ApiError(400, 'bad_request');
  const email = value.trim().toLowerCase();
  if (email.length > 254 || !EMAIL_PATTERN.test(email)) throw new ApiError(400, 'bad_request');
  return email;
};

const linkText = (link: string): string =>
  [
    'Here is your sign-in link for Nightclubbing:',
    '',
    link,
    '',
    'It works once, for 30 minutes. Open it on the phone you want your clubs on.',
    'If you did not ask for this, you can ignore this email.',
  ].join('\n');

export const onRequestPost = route(async ({ request, db, env }) => {
  const accountId = await authenticate(db, request);
  const body = await readJson(request, 1_000);
  if (!isRecord(body)) throw new ApiError(400, 'bad_request');
  const email = cleanEmail(body.email);
  const mailer = mailerFor(env, request);
  if (!mailer) throw new ApiError(503, 'email_unavailable');
  await hit(db, `sign-in:account:${accountId}`, 3, 3_600_000);
  await hit(db, `sign-in:email:${email}`, 5, 86_400_000);
  const token = randomId(40);
  const now = Date.now();
  await db.batch([
    db.prepare('DELETE FROM sign_in_links WHERE expires_at < ? OR account_id = ?').bind(now, accountId),
    db.prepare('INSERT INTO sign_in_links (token_hash, email, account_id, expires_at) VALUES (?, ?, ?, ?)').bind(await sha256(token), email, accountId, now + LINK_MS),
  ]);
  const link = `${new URL(request.url).origin}/?sign-in=${token}`;
  await mailer.send({ to: email, subject: 'Your Nightclubbing sign-in link', text: linkText(link) });
  return json(mailer.returnsLinks ? { sent: true, devLink: link } : { sent: true });
});

export const onRequestDelete = route(async ({ request, db }) => {
  const accountId = await authenticate(db, request);
  await db.batch([
    db.prepare('UPDATE accounts SET email = NULL WHERE id = ?').bind(accountId),
    db.prepare('DELETE FROM sign_in_links WHERE account_id = ?').bind(accountId),
  ]);
  return json({ email: null });
});
