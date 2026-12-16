// Turns a night's booking (a DJ and a door policy) into the club numbers that src/game.ts plays.
// The music style is looks and sound only: it never changes the numbers.
// Pure functions only, so the pre-night screen and scripts/simulate-djs.ts share the same rules.
//
// How to use it for a night:
//   1. arrival = rollArrival(dj, levels, Math.random)
//   2. booked = bookNight({ club, levels, style, dj, gigsPlayed, arrival, secondStyle, clubNight, door })
//   3. startNight(cash - booked.fee, credibility + booked.credibilityNow, booked.club)

import { applyDoorPolicy } from './data/doorPolicies';
import type { DoorPolicy } from './data/doorPolicies';
import type { ClubTier, Dj } from './data/djs';
import type { MusicStyle } from './data/styles';
import { levelOf } from './data/upgrades';
import type { ClubNumbers, UpgradeLevels } from './data/upgrades';

export type Arrival = 'on-time' | 'late' | 'cancelled';

export const DJ_LATE_MOMENT = 'dj-late';

// Share of a guest's fee you lose when they cancel (flights and hotel). Residents refund it all.
export const GUEST_CANCEL_KEEP = 0.25;
// Credibility lost the moment a booked DJ cancels on the day.
export const CANCEL_CREDIBILITY: Readonly<Record<Dj['kind'], number>> = { resident: 1, guest: 4 };

// Every night's music, whatever the style: the numbers House used to add, so the economy is unchanged.
export const NIGHT_MUSIC = {
  startCrowd: 10,
  crowdDriftPerMoment: 1,
  barSpendPerHead: 0.1,
  credibilityPerNight: 1,
} as const;

// The weekly club night: once bought, every night brings regulars, and more of them each night it runs.
export const CLUB_NIGHT = {
  startCrowd: 10,
  credibilityPerNight: 2,
  // Regulars know the door rules, so the night starts calmer.
  startRisk: -5,
  // Extra regulars at opening for each club night already held, up to maxNights.
  regularsPerNight: 2,
  maxNights: 10,
} as const;

export const TIER_NAMES: readonly string[] = ['Bar', 'Club', 'Superclub', 'Festival stage'];

// Club tier is the Club tier add-on in src/data/upgrades.ts: 0 Bar, 1 Club, 2 Superclub, 3 Festival stage.
export const clubTier = (levels: UpgradeLevels): ClubTier => {
  const level = levelOf(levels, 'tier');
  if (level >= 3) return 3;
  if (level === 2) return 2;
  if (level === 1) return 1;
  return 0;
};

export interface LockReason {
  credibility: number | null;
  tier: ClubTier | null;
}

// What still stops a DJ being booked, or null when they can be.
export const lockReason = (dj: Dj, credibility: number, levels: UpgradeLevels): LockReason | null => {
  const needCred = credibility < dj.unlock.minCredibility ? dj.unlock.minCredibility : null;
  const needTier = clubTier(levels) < dj.unlock.minClubTier ? dj.unlock.minClubTier : null;
  return needCred === null && needTier === null ? null : { credibility: needCred, tier: needTier };
};

export const isUnlocked = (dj: Dj, credibility: number, levels: UpgradeLevels): boolean =>
  lockReason(dj, credibility, levels) === null;

export interface DjNumbers {
  fee: number;
  openingDraw: number;
  draw: number;
  spendPerHead: number;
  credibility: number;
}

// A DJ's numbers after gigsPlayed nights at your club. Residents grow; guests stay the same.
export const djAt = (dj: Dj, gigsPlayed: number): DjNumbers => {
  const gigs = dj.growth ? Math.min(Math.max(0, gigsPlayed), dj.growth.maxGigs) : 0;
  const growth = dj.growth;
  return {
    fee: dj.fee + (growth ? growth.feePerGig * gigs : 0),
    openingDraw: dj.openingDraw,
    draw: dj.draw + (growth ? growth.drawPerGig * gigs : 0),
    spendPerHead: dj.spendPerHead,
    credibility: dj.credibility + (growth ? growth.credibilityPerGig * gigs : 0),
  };
};

// What the club pays to book a DJ after a class discount (feeShare from feeShareFor in src/rpg.ts).
export const feeAfterCut = (fee: number, feeShare: number): number => Math.round(fee * feeShare);

// The Better DJ booth add-on keeps every DJ on time.
export const lateChanceAt = (dj: Dj, levels: UpgradeLevels): number => (levelOf(levels, 'booth') > 0 ? 0 : dj.lateChance);

export const rollArrival = (dj: Dj, levels: UpgradeLevels, random: () => number): Arrival => {
  const roll = random();
  if (roll < dj.cancelChance) return 'cancelled';
  if (roll < dj.cancelChance + lateChanceAt(dj, levels)) return 'late';
  return 'on-time';
};

export interface ClubNightState {
  // Club nights already held.
  held: number;
}

export interface BookingInput {
  club: ClubNumbers;
  levels: UpgradeLevels;
  // Tonight's music. Looks and sound only.
  style: MusicStyle;
  dj: Dj;
  gigsPlayed: number;
  arrival: Arrival;
  // Used only with the Second room add-on, and only if it differs from style. Looks and sound only.
  secondStyle: MusicStyle | null;
  // Used only with the Club night add-on.
  clubNight: ClubNightState | null;
  // Share of the DJ's fee the club pays: 1 by default, less for a DJ owner or DJ crew (src/rpg.ts).
  feeShare?: number;
  // Tonight's door policy (src/data/doorPolicies.ts). Left out, the door is normal.
  door?: DoorPolicy;
}

export interface BookedNight {
  club: ClubNumbers;
  // Cash paid for the DJ, after any refund.
  fee: number;
  // The booking fee before any refund, after a class discount.
  fullFee: number;
  // Credibility change before the night starts (a cancellation).
  credibilityNow: number;
  // True when the Club night add-on is bought.
  isClubNight: boolean;
  secondStyle: MusicStyle | null;
}

export const regularsFor = (held: number): number =>
  CLUB_NIGHT.startCrowd + CLUB_NIGHT.regularsPerNight * Math.min(Math.max(0, held), CLUB_NIGHT.maxNights);

export const bookNight = (input: BookingInput): BookedNight => {
  const { club, levels, style, dj, gigsPlayed, arrival } = input;
  const numbers = djAt(dj, gigsPlayed);

  const cancelled = arrival === 'cancelled';
  const late = arrival === 'late';
  const djOpening = cancelled || late ? 0 : numbers.openingDraw;
  const djDraw = cancelled ? 0 : numbers.draw;
  const djSpend = cancelled ? 0 : numbers.spendPerHead;
  const djCredibility = cancelled ? 0 : numbers.credibility / (late ? 2 : 1);

  const second =
    levelOf(levels, 'second-room') > 0 && input.secondStyle !== null && input.secondStyle.id !== style.id
      ? input.secondStyle
      : null;

  const isClubNight = levelOf(levels, 'clubnight') > 0;
  const regulars = isClubNight ? regularsFor(input.clubNight?.held ?? 0) : 0;
  const clubNightCred = isClubNight ? CLUB_NIGHT.credibilityPerNight : 0;
  const clubNightRisk = isClubNight ? CLUB_NIGHT.startRisk : 0;

  const fullFee = feeAfterCut(numbers.fee, input.feeShare ?? 1);
  const fee = cancelled ? (dj.kind === 'guest' ? fullFee * GUEST_CANCEL_KEEP : 0) : fullFee;
  // The late-DJ moment comes up only when the booked DJ really is late (src/main.ts makes it the first moment).
  const djLate = late && dj.fee > 0;
  const blockedMoments = djLate ? club.blockedMoments : new Set([...club.blockedMoments, DJ_LATE_MOMENT]);

  const tonightClub: ClubNumbers = {
    ...club,
    startCrowd: club.startCrowd + Math.round(NIGHT_MUSIC.startCrowd + djOpening + regulars),
    crowdDriftPerMoment: club.crowdDriftPerMoment + Math.round(NIGHT_MUSIC.crowdDriftPerMoment + djDraw),
    barSpendPerHead: Math.max(0.1, club.barSpendPerHead + NIGHT_MUSIC.barSpendPerHead + djSpend),
    riskCreepPerMoment: Math.max(0, club.riskCreepPerMoment),
    lateRiskCreep: Math.max(0, club.lateRiskCreep),
    startRisk: Math.max(0, club.startRisk + clubNightRisk),
    credibilityPerNight: club.credibilityPerNight + Math.round(NIGHT_MUSIC.credibilityPerNight + djCredibility + clubNightCred),
    blockedMoments,
  };
  return {
    club: input.door ? applyDoorPolicy(tonightClub, input.door) : tonightClub,
    fee: Math.round(fee),
    fullFee,
    credibilityNow: cancelled ? -CANCEL_CREDIBILITY[dj.kind] : 0,
    isClubNight,
    secondStyle: second,
  };
};
