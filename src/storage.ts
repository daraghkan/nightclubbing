import { isClassId } from './data/classes';
import { TUNING } from './data/moments';
import { isStyleId } from './data/styles';
import type { StyleId } from './data/styles';
import { cleanLevels } from './data/upgrades';
import type { UpgradeLevels } from './data/upgrades';
import type { RpgState } from './rpg';

export interface Progress {
  clubName: string;
  cash: number;
  credibility: number;
  nightsPlayed: number;
  bestNight: number;
  upgrades: UpgradeLevels;
  seenHowTo: boolean;
  // Tonight's booking choices, kept so the pre-night screen opens on last night's picks.
  lastStyle: StyleId;
  lastSecondStyle: StyleId | null;
  lastDj: string;
  // Nights each resident has played here (they grow with each gig).
  residentGigs: Readonly<Record<string, number>>;
  // The weekly club night's style and how many club nights have run in it.
  clubNight: { style: StyleId; held: number } | null;
  // The owner's class, XP, perks and crew. Null until the player picks a class (older saves too).
  rpg: RpgState | null;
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
  lastStyle: 'house',
  lastSecondStyle: null,
  lastDj: 'playlist',
  residentGigs: {},
  clubNight: null,
  rpg: null,
});

const parseGigs = (value: unknown): Record<string, number> => {
  if (typeof value !== 'object' || value === null) return {};
  return Object.fromEntries(
    Object.entries(value as Record<string, unknown>).filter(
      (entry): entry is [string, number] => typeof entry[1] === 'number' && Number.isInteger(entry[1]) && entry[1] > 0,
    ),
  );
};

const parseClubNight = (value: unknown): Progress['clubNight'] => {
  if (typeof value !== 'object' || value === null) return null;
  const v = value as Record<string, unknown>;
  if (!isStyleId(v.style)) return null;
  const held = typeof v.held === 'number' && Number.isInteger(v.held) && v.held > 0 ? v.held : 0;
  return { style: v.style, held };
};

const parseRpg = (value: unknown): RpgState | null => {
  if (typeof value !== 'object' || value === null) return null;
  const v = value as Record<string, unknown>;
  if (!isClassId(v.ownerClass)) return null;
  const xp = typeof v.xp === 'number' && Number.isFinite(v.xp) && v.xp > 0 ? Math.floor(v.xp) : 0;
  const perks = Array.isArray(v.perks) ? v.perks.filter((p): p is string => typeof p === 'string') : [];
  const crew = Array.isArray(v.crew) ? v.crew.filter(isClassId) : [];
  return { ownerClass: v.ownerClass, xp, perks, crew };
};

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
    lastStyle: isStyleId(v.lastStyle) ? v.lastStyle : 'house',
    lastSecondStyle: isStyleId(v.lastSecondStyle) ? v.lastSecondStyle : null,
    lastDj: typeof v.lastDj === 'string' ? v.lastDj : 'playlist',
    residentGigs: parseGigs(v.residentGigs),
    clubNight: parseClubNight(v.clubNight),
    rpg: parseRpg(v.rpg),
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
