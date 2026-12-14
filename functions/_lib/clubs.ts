// Checks a save sent by the game and works out the numbers the server will stand behind.
// The save itself is stored as sent, so the player gets it back on another device. The board and,
// later, invite rewards use only the checked numbers: nights, credibility and club tier, which can
// grow no faster than real play allows.

import { ApiError, isRecord } from './http';

export const SLOT_COUNT = 3;
export const MAX_SAVE_BYTES = 16_000;
export const NAME_LENGTH = 28;

// Sanity limits. A night takes a few minutes, so 20 nights in an hour is already fast play.
export const LIMITS = {
  nightsPerHour: 20,
  // Nights a club may have on top of the hourly rate since it was first synced.
  nightBurst: 2,
  // Credibility is 0 to 100. A good night adds up to about 30; check-ins add a few an hour. A claim above the cap is not lost: the next sync can catch up.
  credibilityPerNight: 30,
  credibilityPerHour: 10,
  // Club tier levels bought per night run.
  tierPerNight: 1,
  maxTier: 10,
  // Checked nights a club needs before each tier level counts: Club, Superclub, Festival stage. The levels
  // cost $5,000, $15,000 and $40,000 (src/data/upgrades.ts), so honest play takes about this long.
  tierMinNights: [3, 10, 25],
} as const;

export interface ClaimedSave {
  clubName: string;
  nights: number;
  credibility: number;
  tier: number;
  progressJson: string;
  lastPlayed: string;
}

export interface Checked {
  nights: number;
  credibility: number;
  tier: number;
}

const isWholeNumber = (value: unknown, min: number, max: number): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max;

// Public club names: printable text only, single spaces, at most NAME_LENGTH characters.
export const cleanName = (value: unknown): string | null => {
  if (typeof value !== 'string') return null;
  const name = value
    .replace(/[\p{Cc}\p{Cf}\p{Co}\p{Cn}]/gu, '')
    .replace(/\s+/g, ' ')
    .trim();
  return name.length === 0 ? null : [...name].slice(0, NAME_LENGTH).join('');
};

export const parseSlot = (value: unknown): number => {
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1 || n > SLOT_COUNT) throw new ApiError(400, 'bad_request');
  return n;
};

// The body of PUT /api/clubs/:slot is { clubId: string | null, lastPlayed: ISO time, progress: <the save> }.
export const parseSave = (body: unknown): { clubId: unknown; save: ClaimedSave } => {
  if (!isRecord(body) || !isRecord(body.progress) || typeof body.lastPlayed !== 'string') throw new ApiError(400, 'bad_request');
  const p = body.progress;
  const clubName = cleanName(p.clubName);
  const upgrades = isRecord(p.upgrades) ? p.upgrades : {};
  const tier = upgrades.tier ?? 0;
  const lastPlayed = new Date(body.lastPlayed);
  if (
    clubName === null ||
    !isWholeNumber(p.nightsPlayed, 0, 1_000_000) ||
    typeof p.credibility !== 'number' ||
    !Number.isFinite(p.credibility) ||
    !isWholeNumber(tier, 0, LIMITS.maxTier) ||
    Number.isNaN(lastPlayed.getTime())
  ) {
    throw new ApiError(400, 'bad_request');
  }
  const progressJson = JSON.stringify(p);
  if (progressJson.length > MAX_SAVE_BYTES) throw new ApiError(413, 'too_large');
  return {
    clubId: body.clubId,
    save: {
      clubName,
      nights: p.nightsPlayed,
      credibility: Math.round(Math.min(100, Math.max(0, p.credibility))),
      tier,
      progressJson,
      lastPlayed: lastPlayed.toISOString(),
    },
  };
};

// What a new club starts from: a fresh club has 10 credibility and no tier (TUNING in src/data/moments.ts).
export const STARTING: Checked = { nights: 0, credibility: 10, tier: 0 };

// The numbers the server accepts: the claim, capped by what could really have happened. Nights are capped
// by the club's age on the server, so a save from before accounts starts from STARTING and catches up at
// the hourly rate. Credibility and tier are capped by the nights gained since the last sync.
export const check = (previous: Checked, claimed: ClaimedSave, hoursSinceSync: number, hoursOnServer: number): Checked => {
  const nightCap = LIMITS.nightBurst + Math.floor(Math.max(0, hoursOnServer) * LIMITS.nightsPerHour);
  const nights = Math.max(previous.nights, Math.min(claimed.nights, nightCap));
  const gained = nights - previous.nights;
  const credRoom = gained * LIMITS.credibilityPerNight + Math.floor(Math.min(1, Math.max(0, hoursSinceSync)) * LIMITS.credibilityPerHour);
  const credibility = Math.min(claimed.credibility, previous.credibility + credRoom);
  // Room for one level more than nights gained, so a tier bought after the last night counts at the next sync.
  const earned = LIMITS.tierMinNights.filter((n) => nights >= n).length;
  const tier = Math.min(claimed.tier, earned, previous.tier + (gained > 0 ? gained * LIMITS.tierPerNight + 1 : 0));
  return { nights, credibility: Math.max(0, credibility), tier: Math.max(0, tier) };
};
