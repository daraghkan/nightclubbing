// Turns a night's booking (a music style and a DJ) into the club numbers that src/game.ts plays.
// Pure functions only, so the pre-night screen and scripts/simulate-djs.ts share the same rules.
//
// How to use it for a night:
//   1. arrival = rollArrival(dj, levels, Math.random)
//   2. booked = bookNight({ club, levels, credibility, style, dj, gigsPlayed, arrival, secondStyle, clubNight, door })
//   3. startNight(cash - booked.fee, credibility + booked.credibilityNow, booked.club)

import { applyDoorPolicy } from './data/doorPolicies';
import type { DoorPolicy } from './data/doorPolicies';
import type { ClubTier, Dj } from './data/djs';
import type { MusicStyle, StyleId } from './data/styles';
import { levelOf } from './data/upgrades';
import type { ClubNumbers, UpgradeLevels } from './data/upgrades';

export type Arrival = 'on-time' | 'late' | 'cancelled';

export const DJ_LATE_MOMENT = 'dj-late';

// Booked for a style they do not list, a DJ brings this share of their draw and credibility.
export const OFF_STYLE_SHARE = 0.5;
// Share of a guest's fee you lose when they cancel (flights and hotel). Residents refund it all.
export const GUEST_CANCEL_KEEP = 0.25;
// Credibility lost the moment a booked DJ cancels on the day.
export const CANCEL_CREDIBILITY: Readonly<Record<Dj['kind'], number>> = { resident: 1, guest: 4 };

// The second room plays its own style to its own, smaller crowd: this share of that style's numbers.
export const SECOND_ROOM_SHARE = 0.5;

// The weekly club night: nights in its style bring regulars, and more of them each time it runs.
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
  style: StyleId;
  // Club nights already held in this style.
  held: number;
}

export interface BookingInput {
  club: ClubNumbers;
  levels: UpgradeLevels;
  credibility: number;
  style: MusicStyle;
  dj: Dj;
  gigsPlayed: number;
  arrival: Arrival;
  // Used only with the Second room add-on, and only if it differs from style.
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
  playsFavourite: boolean;
  // True when tonight's style is the club night's style.
  isClubNight: boolean;
  secondStyle: MusicStyle | null;
}

export const regularsFor = (held: number): number =>
  CLUB_NIGHT.startCrowd + CLUB_NIGHT.regularsPerNight * Math.min(Math.max(0, held), CLUB_NIGHT.maxNights);

export const bookNight = (input: BookingInput): BookedNight => {
  const { club, levels, credibility, style, dj, gigsPlayed, arrival } = input;
  const numbers = djAt(dj, gigsPlayed);
  const playsFavourite = dj.styles.includes(style.id);
  const share = playsFavourite ? 1 : OFF_STYLE_SHARE;

  const cancelled = arrival === 'cancelled';
  const late = arrival === 'late';
  const djOpening = cancelled || late ? 0 : numbers.openingDraw * share;
  const djDraw = cancelled ? 0 : numbers.draw * share;
  const djSpend = cancelled ? 0 : numbers.spendPerHead * share;
  const djCredibility = cancelled ? 0 : (numbers.credibility * share) / (late ? 2 : 1);

  const second =
    levelOf(levels, 'second-room') > 0 && input.secondStyle !== null && input.secondStyle.id !== style.id
      ? input.secondStyle
      : null;
  const fromStyles = (pick: (s: MusicStyle) => number): number =>
    pick(style) + (second ? pick(second) * SECOND_ROOM_SHARE : 0);
  const styleSpend = fromStyles((s) => s.barSpendPerHead + (s.spendPerTenCredibility * credibility) / 10);

  const isClubNight = levelOf(levels, 'clubnight') > 0 && input.clubNight !== null && input.clubNight.style === style.id;
  const regulars = isClubNight && input.clubNight ? regularsFor(input.clubNight.held) : 0;
  const clubNightCred = isClubNight ? CLUB_NIGHT.credibilityPerNight : 0;
  const clubNightRisk = isClubNight ? CLUB_NIGHT.startRisk : 0;

  const fullFee = feeAfterCut(numbers.fee, input.feeShare ?? 1);
  const fee = cancelled ? (dj.kind === 'guest' ? fullFee * GUEST_CANCEL_KEEP : 0) : fullFee;
  // The late-DJ moment comes up only when the booked DJ really is late (src/main.ts makes it the first moment).
  const djLate = late && dj.fee > 0;
  const blockedMoments = djLate ? club.blockedMoments : new Set([...club.blockedMoments, DJ_LATE_MOMENT]);

  const tonightClub: ClubNumbers = {
    ...club,
    startCrowd: club.startCrowd + Math.round(fromStyles((s) => s.baseCrowd) + djOpening + regulars),
    crowdDriftPerMoment: club.crowdDriftPerMoment + Math.round(fromStyles((s) => s.drawPerMoment) + djDraw),
    barSpendPerHead: Math.max(0.1, club.barSpendPerHead + styleSpend + djSpend),
    riskCreepPerMoment: Math.max(0, club.riskCreepPerMoment + Math.round(fromStyles((s) => s.riskPerMoment))),
    lateRiskCreep: Math.max(0, club.lateRiskCreep + Math.round(fromStyles((s) => s.riskPerMoment))),
    startRisk: Math.max(0, club.startRisk + Math.round(fromStyles((s) => s.startRisk)) + clubNightRisk),
    cashPerMoment: club.cashPerMoment + Math.round(fromStyles((s) => s.cashPerMoment)),
    credibilityPerNight:
      club.credibilityPerNight + Math.round(fromStyles((s) => s.credibilityPerNight) + djCredibility + clubNightCred),
    blockedMoments,
  };
  return {
    club: input.door ? applyDoorPolicy(tonightClub, input.door) : tonightClub,
    fee: Math.round(fee),
    fullFee,
    credibilityNow: cancelled ? -CANCEL_CREDIBILITY[dj.kind] : 0,
    playsFavourite,
    isClubNight,
    secondStyle: second,
  };
};
