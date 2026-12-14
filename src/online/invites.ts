// Invites: your public invite code goes in the free entry pass link (?invite=<code>). A friend who opens it
// and starts playing earns you both rewards (functions/_lib/invites.ts):
//   welcome:   after their first night, $300 each.
//   milestone: after five nights (and a day), $1,500 each and the friends-only Afterparty decor.

import { request } from './api';
import { ensureAccount } from './identity';

export const GAME_URL = 'https://nightclubbing.pages.dev/';

const CODE_KEY = 'nightclubbing:invite-code';
const INVITED_BY_KEY = 'nightclubbing:invited-by';
const UNLOCKS_KEY = 'nightclubbing:unlocks';

export type RewardKind = 'welcome' | 'milestone';

export interface Reward {
  id: string;
  kind: RewardKind;
  claimed: boolean;
  friendClub: string | null;
  // joined: you came through the friend's link. inviter: the friend came through yours.
  role: 'joined' | 'inviter';
}

interface RewardInfo {
  title: string;
  cash: number;
  unlock: string | null;
  text: (role: Reward['role'], friend: string) => string;
}

export const REWARDS: Readonly<Record<RewardKind, RewardInfo>> = {
  welcome: {
    title: 'A gift from a friend',
    cash: 300,
    unlock: null,
    text: (role, friend) =>
      role === 'inviter' ? `${friend} ran their first night. You both get $300.` : `You ran your first night, invited by ${friend}. You both get $300.`,
  },
  milestone: {
    title: 'Five nights together',
    cash: 1500,
    unlock: 'decor:afterparty',
    text: (role, friend) =>
      `${role === 'inviter' ? `${friend} has run five nights` : `Five nights since ${friend} invited you`}. You both get $1,500 and the friends-only Afterparty decor.`,
  },
};

const read = (key: string): string | null => {
  try {
    return window.localStorage.getItem(key);
  } catch (error: unknown) {
    console.warn(`Could not read ${key}.`, error);
    return null;
  }
};

const write = (key: string, value: string | null): void => {
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
  } catch (error: unknown) {
    console.warn(`Could not keep ${key}.`, error);
  }
};

const unlocks = (): string[] => {
  const raw = read(UNLOCKS_KEY);
  if (raw === null) return [];
  try {
    const value = JSON.parse(raw) as unknown;
    return Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string') : [];
  } catch {
    return [];
  }
};

export const hasUnlock = (key: string): boolean => unlocks().includes(key);

const addUnlock = (key: string): void => {
  if (!hasUnlock(key)) write(UNLOCKS_KEY, JSON.stringify([...unlocks(), key]));
};

// After signing in to another account, its own invite code is fetched next time.
export const forgetInviteCode = (): void => write(CODE_KEY, null);

// The pass link: the game, plus your invite code once the server has given one.
export const inviteLink = (): string => {
  const code = read(CODE_KEY);
  return code && /^[a-z0-9]{8}$/.test(code) ? `${GAME_URL}?invite=${code}` : GAME_URL;
};

// Keeps ?invite=<code> from the address (the first one wins) and removes it from the address bar.
export const captureInvite = (): void => {
  const url = new URL(window.location.href);
  const code = url.searchParams.get('invite');
  if (code === null) return;
  url.searchParams.delete('invite');
  window.history.replaceState(null, '', url.pathname + url.search + url.hash);
  if (/^[a-z0-9]{8}$/.test(code) && read(INVITED_BY_KEY) === null && read(CODE_KEY) !== code) write(INVITED_BY_KEY, code);
};

let pending: Reward[] = [];

// The first reward not yet claimed, if any.
export const nextReward = (): Reward | null => pending[0] ?? null;

// Fetches rewards; true when one is waiting. Rewards already earned also unlock their decor, so a phone signed in later gets it too.
export const checkRewards = async (): Promise<boolean> => {
  const account = await ensureAccount();
  if (!account) return false;
  const result = await request<{ rewards: Reward[] }>('GET', '/api/rewards', { credentials: account });
  if (!result.ok || !Array.isArray(result.data.rewards)) return false;
  const rewards = result.data.rewards.filter((r) => (r.kind === 'welcome' || r.kind === 'milestone') && (r.role === 'joined' || r.role === 'inviter'));
  rewards.forEach((r) => {
    const unlock = REWARDS[r.kind].unlock;
    if (unlock) addUnlock(unlock);
  });
  pending = rewards.filter((r) => !r.claimed);
  return pending.length > 0;
};

// Claims a reward on the server. Returns it, for the game to add to the club in play, or null.
export const claimReward = async (id: string): Promise<Reward | null> => {
  const account = await ensureAccount();
  const reward = pending.find((r) => r.id === id);
  if (!account || !reward) return null;
  const result = await request<{ id: string }>('POST', '/api/rewards/claim', { credentials: account, body: { id } });
  pending = pending.filter((r) => r.id !== id);
  return result.ok ? reward : null;
};

// Starts the invite side once there is an account: fetches the invite code for the pass, and tells the
// server which friend's link brought this phone here.
export const startInvites = async (): Promise<void> => {
  const account = await ensureAccount();
  if (!account) return;
  if (read(CODE_KEY) === null) {
    const code = await request<{ code: string }>('GET', '/api/invite', { credentials: account });
    if (code.ok) write(CODE_KEY, code.data.code);
  }
  const invitedBy = read(INVITED_BY_KEY);
  if (invitedBy !== null && read(`${INVITED_BY_KEY}:sent`) === null) {
    const result = await request<{ accepted: boolean }>('POST', '/api/invite/accept', { credentials: account, body: { code: invitedBy } });
    // Done for good unless the phone was offline or the server missing; a refusal is final.
    if (result.ok || result.status >= 400) write(`${INVITED_BY_KEY}:sent`, result.ok ? 'accepted' : `refused:${result.code}`);
  }
};

const escapeHtml = (text: string): string =>
  text.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] ?? c);

export const renderReward = (reward: Reward): string => {
  const info = REWARDS[reward.kind];
  const friend = reward.friendClub ?? (reward.role === 'inviter' ? 'Your friend' : 'a friend');
  return `
    <div class="menu-overlay" role="dialog" aria-modal="true" aria-labelledby="reward-title">
      <div class="window menu-card">
        <h2 class="window-title" id="reward-title">${escapeHtml(info.title)}</h2>
        <p>${escapeHtml(info.text(reward.role, friend))}</p>
        <button class="btn primary" data-action="reward-claim" data-reward="${escapeHtml(reward.id)}">Claim</button>
      </div>
    </div>`;
};
