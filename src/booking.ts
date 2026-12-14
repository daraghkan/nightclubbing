// Turns a night's booking (a music style and a DJ) into the club numbers that src/game.ts plays.
// Pure functions only, so the pre-night screen and scripts/simulate-djs.ts share the same rules.
//
// How to use it for a night:
//   1. arrival = rollArrival(dj, Math.random)
//   2. booked = bookNight({ club, credibility, style, dj, gigsPlayed, arrival })
//   3. startNight(cash - booked.fee, credibility + booked.credibilityNow, booked.club)

import type { ClubTier, Dj } from './data/djs';
import type { MusicStyle } from './data/styles';
import type { ClubNumbers } from './data/upgrades';

export type Arrival = 'on-time' | 'late' | 'cancelled';

// Booked for a style they do not list, a DJ brings this share of their draw and credibility.
export const OFF_STYLE_SHARE = 0.5;
// Share of a guest's fee you lose when they cancel (flights and hotel). Residents refund it all.
export const GUEST_CANCEL_KEEP = 0.25;
// Credibility lost the moment a booked DJ cancels on the day.
export const CANCEL_CREDIBILITY: Readonly<Record<Dj['kind'], number>> = { resident: 1, guest: 4 };

// Club tier follows the dance floor: capacity 180 is tier 0; the floor upgrades
// in src/data/upgrades.ts take it to 210, 240 and 280.
export const clubTier = (club: ClubNumbers): ClubTier => {
  if (club.capacity >= 280) return 3;
  if (club.capacity >= 240) return 2;
  if (club.capacity >= 210) return 1;
  return 0;
};

export const isUnlocked = (dj: Dj, credibility: number, club: ClubNumbers): boolean =>
  credibility >= dj.unlock.minCredibility && clubTier(club) >= dj.unlock.minClubTier;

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

export const rollArrival = (dj: Dj, random: () => number): Arrival => {
  const roll = random();
  if (roll < dj.cancelChance) return 'cancelled';
  if (roll < dj.cancelChance + dj.lateChance) return 'late';
  return 'on-time';
};

export interface BookingInput {
  club: ClubNumbers;
  credibility: number;
  style: MusicStyle;
  dj: Dj;
  gigsPlayed: number;
  arrival: Arrival;
}

export interface BookedNight {
  club: ClubNumbers;
  // Cash paid for the DJ, after any refund.
  fee: number;
  // Credibility change before the night starts (a cancellation).
  credibilityNow: number;
  playsFavourite: boolean;
}

export const bookNight = ({ club, credibility, style, dj, gigsPlayed, arrival }: BookingInput): BookedNight => {
  const numbers = djAt(dj, gigsPlayed);
  const playsFavourite = dj.styles.includes(style.id);
  const share = playsFavourite ? 1 : OFF_STYLE_SHARE;

  const cancelled = arrival === 'cancelled';
  const late = arrival === 'late';
  const djOpening = cancelled || late ? 0 : numbers.openingDraw * share;
  const djDraw = cancelled ? 0 : numbers.draw * share;
  const djSpend = cancelled ? 0 : numbers.spendPerHead * share;
  const djCredibility = cancelled ? 0 : (numbers.credibility * share) / (late ? 2 : 1);

  const styleSpend = style.barSpendPerHead + (style.spendPerTenCredibility * credibility) / 10;
  const fee = cancelled ? (dj.kind === 'guest' ? numbers.fee * GUEST_CANCEL_KEEP : 0) : numbers.fee;

  return {
    club: {
      ...club,
      startCrowd: club.startCrowd + Math.round(style.baseCrowd + djOpening),
      crowdDriftPerMoment: club.crowdDriftPerMoment + Math.round(style.drawPerMoment + djDraw),
      barSpendPerHead: Math.max(0.1, club.barSpendPerHead + styleSpend + djSpend),
      riskCreepPerMoment: Math.max(0, club.riskCreepPerMoment + style.riskPerMoment),
      lateRiskCreep: Math.max(0, club.lateRiskCreep + style.riskPerMoment),
      startRisk: Math.max(0, club.startRisk + style.startRisk),
      cashPerMoment: club.cashPerMoment + style.cashPerMoment,
      credibilityPerNight: club.credibilityPerNight + Math.round(style.credibilityPerNight + djCredibility),
    },
    fee: Math.round(fee),
    credibilityNow: cancelled ? -CANCEL_CREDIBILITY[dj.kind] : 0,
    playsFavourite,
  };
};
