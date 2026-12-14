// Invite rewards. A friend who opens your pass link and starts playing earns you both a reward:
//   welcome:   after their first checked night, a small gift for each of you.
//   milestone: after five checked nights, and no sooner than a day after they joined, a bigger shared
//              reward (cash and the friends-only Afterparty decor).
// Rewards come only from the server's checked nights (functions/_lib/clubs.ts), which grow at most 20 an
// hour, so they cannot be typed in. To stop one person farming them with many guest accounts: an account
// can be invited only while new and before it has played, each account is invited once, an inviter can
// bring at most INVITES_PER_WEEK friends a week, and earns at most REWARDS_PER_WEEK of each kind a week.

import { randomId } from './auth';

export const INVITE_CODE_LENGTH = 8;
export const INVITES_PER_WEEK = 10;
export const REWARDS_PER_WEEK = 5;
// How long after making an account it can still accept an invite.
export const INVITE_WINDOW_MS = 7 * 86_400_000;
const WEEK_MS = 7 * 86_400_000;

export type RewardKind = 'welcome' | 'milestone';

const THRESHOLDS: readonly { kind: RewardKind; nights: number; minAgeMs: number }[] = [
  { kind: 'welcome', nights: 1, minAgeMs: 0 },
  { kind: 'milestone', nights: 5, minAgeMs: 86_400_000 },
];

export const newInviteCode = (): string => randomId(INVITE_CODE_LENGTH);

interface InvitedAccount {
  invited_by: string | null;
  invited_at: number | null;
}

// Called after each save is checked: grants any rewards the invited account has now earned, for it and its inviter.
export const grantInviteRewards = async (db: D1Database, accountId: string): Promise<void> => {
  const account = await db.prepare('SELECT invited_by, invited_at FROM accounts WHERE id = ?').bind(accountId).first<InvitedAccount>();
  if (!account?.invited_by || account.invited_at === null) return;
  const best = await db.prepare('SELECT MAX(nights) AS nights FROM clubs WHERE account_id = ?').bind(accountId).first<{ nights: number | null }>();
  const nights = best?.nights ?? 0;
  const now = Date.now();
  for (const t of THRESHOLDS) {
    if (nights < t.nights || now - account.invited_at < t.minAgeMs) continue;
    // The friend's own reward first; INSERT OR IGNORE makes each one happen once.
    const mine = await db
      .prepare('INSERT OR IGNORE INTO rewards (id, account_id, kind, friend_id, created_at) VALUES (?, ?, ?, ?, ?)')
      .bind(randomId(16), accountId, t.kind, account.invited_by, now)
      .run();
    if (mine.meta.changes === 0) continue;
    const recent = await db
      .prepare('SELECT COUNT(*) AS n FROM rewards WHERE account_id = ? AND kind = ? AND created_at > ?')
      .bind(account.invited_by, t.kind, now - WEEK_MS)
      .first<{ n: number }>();
    if ((recent?.n ?? 0) >= REWARDS_PER_WEEK) continue;
    await db
      .prepare('INSERT OR IGNORE INTO rewards (id, account_id, kind, friend_id, created_at) VALUES (?, ?, ?, ?, ?)')
      .bind(randomId(16), account.invited_by, t.kind, accountId, now)
      .run();
  }
};

export const unclaimedCount = async (db: D1Database, accountId: string): Promise<number> =>
  (await db.prepare('SELECT COUNT(*) AS n FROM rewards WHERE account_id = ? AND claimed_at IS NULL').bind(accountId).first<{ n: number }>())?.n ?? 0;
