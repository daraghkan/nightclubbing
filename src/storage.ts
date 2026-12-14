import { TUNING } from './data/moments';
import { cleanLevels } from './data/upgrades';
import type { UpgradeLevels } from './data/upgrades';

export interface Progress {
  clubName: string;
  cash: number;
  credibility: number;
  nightsPlayed: number;
  bestNight: number;
  upgrades: UpgradeLevels;
  seenHowTo: boolean;
}

const KEY = 'nightclubbing:progress:v2';
// Saves from before the game was renamed. Read once, then saved under the new key.
const OLD_KEYS = ['last-call:progress:v1'];

export const defaultProgress = (): Progress => ({
  clubName: 'The Velvet Fuse',
  cash: TUNING.startingCash,
  credibility: TUNING.startingCredibility,
  nightsPlayed: 0,
  bestNight: 0,
  upgrades: {},
  seenHowTo: false,
});

// Accepts any older save shape: fields it lacks take their default.
const parseProgress = (value: unknown): Progress | null => {
  if (typeof value !== 'object' || value === null) return null;
  const v = value as Record<string, unknown>;
  if (
    typeof v.clubName !== 'string' ||
    typeof v.cash !== 'number' ||
    typeof v.credibility !== 'number' ||
    typeof v.nightsPlayed !== 'number' ||
    typeof v.bestNight !== 'number'
  ) {
    return null;
  }
  const upgrades = typeof v.upgrades === 'object' && v.upgrades !== null ? cleanLevels(v.upgrades as Record<string, unknown>) : {};
  return {
    clubName: v.clubName,
    cash: v.cash,
    credibility: v.credibility,
    nightsPlayed: v.nightsPlayed,
    bestNight: v.bestNight,
    upgrades,
    // Players with an older save have already played, so they skip the how-to.
    seenHowTo: typeof v.seenHowTo === 'boolean' ? v.seenHowTo : v.nightsPlayed > 0,
  };
};

const readKey = (key: string): Progress | null => {
  const raw = window.localStorage.getItem(key);
  if (raw === null) return null;
  const parsed = parseProgress(JSON.parse(raw) as unknown);
  if (parsed === null) console.warn(`Saved progress under ${key} had an unexpected shape; ignoring it.`);
  return parsed;
};

export const loadProgress = (): Progress => {
  try {
    const current = readKey(KEY);
    if (current) return current;
    for (const key of OLD_KEYS) {
      const old = readKey(key);
      if (old) return old;
    }
    return defaultProgress();
  } catch (error: unknown) {
    console.warn('Could not load saved progress; starting fresh.', error);
    return defaultProgress();
  }
};

export const saveProgress = (progress: Progress): void => {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(progress));
  } catch (error: unknown) {
    console.warn('Could not save progress; it will last until this tab closes.', error);
  }
};

export const resetProgress = (keepSeenHowTo: boolean): Progress => {
  try {
    window.localStorage.removeItem(KEY);
    OLD_KEYS.forEach((key) => window.localStorage.removeItem(key));
  } catch (error: unknown) {
    console.warn('Could not clear saved progress.', error);
  }
  return { ...defaultProgress(), seenHowTo: keepSeenHowTo };
};
