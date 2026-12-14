// The RPG layer: owner classes, the five stats, perks, crew, XP and levels. Every number is here;
// src/rpg.ts applies them. Balance check: pnpm simulate-classes [nights] [seed]

import type { ClubNumbers } from './upgrades';

export type StatId = 'charm' | 'ear' | 'nerve' | 'hustle' | 'style';
export type StatBlock = Readonly<Record<StatId, number>>;

export const STATS: readonly { id: StatId; name: string; blurb: string }[] = [
  { id: 'charm', name: 'Charm', blurb: 'Talking people round: guests, neighbours, VIPs.' },
  { id: 'ear', name: 'Ear', blurb: 'Music: reading the floor and knowing a good set.' },
  { id: 'nerve', name: 'Nerve', blurb: 'Staying calm when it goes wrong: fights, police, alarms.' },
  { id: 'hustle', name: 'Hustle', blurb: 'Money: the bar, the deals, the paperwork.' },
  { id: 'style', name: 'Style', blurb: 'Looks and taste: the trends, the photos, the room.' },
];

// Stats run from 1 to 10. A stat above the middle raises the odds on choices tagged with it, below lowers them.
export const STAT_RANGE = { min: 1, max: 10 } as const;
export const ODDS = {
  middle: 5,
  // Change in chance for each point away from the middle: stat 8 adds 12 points, stat 2 takes 12 off.
  perPoint: 0.04,
  min: 0.05,
  max: 0.95,
} as const;

// Changes to the night's club numbers. Each adds to the club after its add-ons and tonight's booking.
export type ClubBonus = Partial<
  Pick<
    ClubNumbers,
    | 'startCrowd'
    | 'crowdDriftPerMoment'
    | 'barSpendPerHead'
    | 'riskCreepPerMoment'
    | 'lateRiskCreep'
    | 'startRisk'
    | 'cashPerMoment'
    | 'credibilityPerNight'
  >
>;

export interface Bonus {
  stats?: Partial<Record<StatId, number>>;
  club?: ClubBonus;
  // Share taken off every DJ fee (src/booking.ts), 0 to 1.
  djFeeCut?: number;
  // The owner can book themselves on the pre-night screen.
  ownSet?: boolean;
}

export interface Perk {
  id: string;
  name: string;
  blurb: string;
  bonus: Bonus;
}

export type ClassId = 'promoter' | 'dj' | 'bouncer' | 'bartender' | 'trustfund' | 'raver' | 'influencer';

export interface OwnerClass {
  id: ClassId;
  name: string;
  blurb: string;
  strength: string;
  weakness: string;
  // A crew member of this class adds CREW.statBoost to this stat.
  mainStat: StatId;
  stats: StatBlock;
  bonus: Bonus;
  perks: readonly Perk[];
}

export interface LockedClass {
  id: string;
  name: string;
  blurb: string;
  // How it will unlock, once that exists. Not playable yet.
  unlock: string;
}

export const CLASSES: readonly OwnerClass[] = [
  {
    id: 'promoter',
    name: 'Promoter',
    blurb: 'Knows everyone and has their number. The queue starts before the doors open.',
    strength: 'More guests at opening and every moment, and +$20 door cash a moment.',
    weakness: 'Flyers on every pole: the scene calls you commercial, −1 credibility a night.',
    mainStat: 'charm',
    stats: { charm: 8, ear: 4, nerve: 4, hustle: 5, style: 4 },
    bonus: { club: { startCrowd: 8, crowdDriftPerMoment: 1, cashPerMoment: 20, credibilityPerNight: -1 } },
    perks: [
      { id: 'guest-list', name: 'Guest list', blurb: '+10 guests at opening.', bonus: { club: { startCrowd: 10 } } },
      { id: 'street-team', name: 'Street team', blurb: '+2 guests a moment.', bonus: { club: { crowdDriftPerMoment: 2 } } },
      { id: 'smooth-talker', name: 'Smooth talker', blurb: '+1 Charm.', bonus: { stats: { charm: 1 } } },
      { id: 'door-deals', name: 'Door deals', blurb: '+$15 door cash a moment.', bonus: { club: { cashPerMoment: 15 } } },
    ],
  },
  {
    id: 'dj',
    name: 'DJ',
    blurb: 'Came up behind the decks. Other DJs give you mates rates, and you can play a set yourself.',
    strength: 'DJ bookings cost 30% less, and you can book your own set for free.',
    weakness: 'Records and gear are not cheap: −$25 cash a moment.',
    mainStat: 'ear',
    stats: { charm: 4, ear: 8, nerve: 4, hustle: 3, style: 6 },
    bonus: { club: { cashPerMoment: -25 }, djFeeCut: 0.3, ownSet: true },
    perks: [
      { id: 'crate-digger', name: 'Crate digger', blurb: '+1 Ear, and a better own set.', bonus: { stats: { ear: 1 } } },
      { id: 'industry-mates', name: 'Industry mates', blurb: 'DJ bookings cost a further 15% less.', bonus: { djFeeCut: 0.15 } },
      { id: 'signature-sound', name: 'Signature sound', blurb: '+1 credibility a night.', bonus: { club: { credibilityPerNight: 1 } } },
      { id: 'merch-table', name: 'Merch table', blurb: '+$25 cash a moment.', bonus: { club: { cashPerMoment: 25 } } },
    ],
  },
  {
    id: 'bouncer',
    name: 'Ex-bouncer',
    blurb: 'Twenty years on doors. Trouble sees you and changes its mind.',
    strength: 'Calmer nights: lower starting risk and less risk every moment.',
    weakness: 'A scary door: 6 fewer guests at opening.',
    mainStat: 'nerve',
    stats: { charm: 3, ear: 3, nerve: 9, hustle: 5, style: 4 },
    bonus: { club: { riskCreepPerMoment: -1, startRisk: -6, startCrowd: -6 } },
    perks: [
      { id: 'eyes-everywhere', name: 'Eyes everywhere', blurb: '+1 Nerve.', bonus: { stats: { nerve: 1 } } },
      { id: 'clean-door', name: 'Clean door', blurb: 'No fines, no damage bills: +$20 cash a moment.', bonus: { club: { cashPerMoment: 20 } } },
      { id: 'know-the-cops', name: 'Know the local cops', blurb: '+1 credibility a night and −1 risk a moment late.', bonus: { club: { credibilityPerNight: 1, lateRiskCreep: -1 } } },
      { id: 'charm-school', name: 'Charm school', blurb: '+2 Charm.', bonus: { stats: { charm: 2 } } },
    ],
  },
  {
    id: 'bartender',
    name: 'Bartender',
    blurb: 'Worked every bar on the street. Can pour four drinks at once and remember every order.',
    strength: 'Guests spend 15¢ more a head at the bar.',
    weakness: 'The music crowd does not take you seriously: −1 credibility a night.',
    mainStat: 'hustle',
    stats: { charm: 6, ear: 3, nerve: 5, hustle: 8, style: 3 },
    bonus: { club: { barSpendPerHead: 0.15, credibilityPerNight: -1 } },
    perks: [
      { id: 'fast-pour', name: 'Fast pour', blurb: 'Guests spend 5¢ more a head.', bonus: { club: { barSpendPerHead: 0.05 } } },
      { id: 'top-shelf', name: 'Top shelf', blurb: '+$20 cash a moment.', bonus: { club: { cashPerMoment: 20 } } },
      { id: 'regulars', name: 'Regulars', blurb: '+8 guests at opening.', bonus: { club: { startCrowd: 8 } } },
      { id: 'mixology', name: 'Mixology', blurb: '+1 Style and +1 credibility a night.', bonus: { stats: { style: 1 }, club: { credibilityPerNight: 1 } } },
    ],
  },
  {
    id: 'trustfund',
    name: 'Trust-fund kid',
    blurb: 'The club was a birthday present. The allowance keeps coming, the respect does not.',
    strength: 'An allowance: +$40 cash every moment.',
    weakness: 'Nobody thinks you earned it: −2 credibility a night.',
    mainStat: 'style',
    stats: { charm: 5, ear: 4, nerve: 4, hustle: 3, style: 7 },
    bonus: { club: { cashPerMoment: 40, credibilityPerNight: -2 } },
    perks: [
      { id: 'family-lawyer', name: 'Family lawyer', blurb: '−6 starting risk.', bonus: { club: { startRisk: -6 } } },
      { id: 'bigger-allowance', name: 'Bigger allowance', blurb: '+$20 cash a moment.', bonus: { club: { cashPerMoment: 20 } } },
      { id: 'old-school-friends', name: 'Old school friends', blurb: '+10 guests at opening.', bonus: { club: { startCrowd: 10 } } },
      { id: 'good-taste', name: 'Taste money can buy', blurb: '+1 credibility a night.', bonus: { club: { credibilityPerNight: 1 } } },
    ],
  },
  {
    id: 'raver',
    name: 'Underground raver',
    blurb: 'Warehouse parties, secret locations, sunrise sets. The scene trusts you.',
    strength: '+3 credibility a night, and calmer late nights: −1 risk a moment late.',
    weakness: 'Not for everyone: 8 fewer guests at opening.',
    mainStat: 'ear',
    stats: { charm: 3, ear: 7, nerve: 6, hustle: 3, style: 6 },
    bonus: { club: { credibilityPerNight: 3, lateRiskCreep: -1, startCrowd: -8 } },
    perks: [
      { id: 'scene-cred', name: 'Scene cred', blurb: '+1 credibility a night.', bonus: { club: { credibilityPerNight: 1 } } },
      { id: 'warehouse-rules', name: 'Warehouse rules', blurb: '−4 starting risk.', bonus: { club: { startRisk: -4 } } },
      { id: 'word-of-mouth', name: 'Word of mouth', blurb: '+2 guests a moment.', bonus: { club: { crowdDriftPerMoment: 2 } } },
      { id: 'ear-to-the-ground', name: 'Ear to the ground', blurb: '+1 Ear.', bonus: { stats: { ear: 1 } } },
    ],
  },
  {
    id: 'influencer',
    name: 'Influencer',
    blurb: 'Half a million followers and a ring light in the office. Every night is content.',
    strength: '+5 guests at opening and +2 credibility a night.',
    weakness: 'Chaos follows the camera: +5 starting risk.',
    mainStat: 'style',
    stats: { charm: 7, ear: 3, nerve: 3, hustle: 4, style: 8 },
    bonus: { club: { startCrowd: 5, credibilityPerNight: 2, startRisk: 5 } },
    perks: [
      { id: 'viral-reel', name: 'Viral reel', blurb: '+1 credibility a night.', bonus: { club: { credibilityPerNight: 1 } } },
      { id: 'brand-deal', name: 'Brand deal', blurb: '+$20 cash a moment.', bonus: { club: { cashPerMoment: 20 } } },
      { id: 'ring-light', name: 'Ring light', blurb: '+1 Style.', bonus: { stats: { style: 1 } } },
      { id: 'security-detail', name: 'Security detail', blurb: '−6 starting risk.', bonus: { club: { startRisk: -6 } } },
    ],
  },
];

// Class ideas for later. In the data so the pick screen can show them as coming soon; not playable.
export const LOCKED_CLASSES: readonly LockedClass[] = [
  { id: 'sound-engineer', name: 'Sound engineer', blurb: 'Hears a blown tweeter from the car park.', unlock: 'Coming later' },
  { id: 'drag-host', name: 'Drag host', blurb: 'Runs the room from the stage, in heels.', unlock: 'Coming later' },
  { id: 'label-boss', name: 'Record label boss', blurb: 'Signs the DJs before anyone else has heard of them.', unlock: 'Coming later' },
  { id: 'event-planner', name: 'Event planner', blurb: 'Has a spreadsheet for the spreadsheet.', unlock: 'Coming later' },
  { id: 'publican', name: 'Old-school publican', blurb: 'Ran the corner pub for thirty years. Knows every regular by name.', unlock: 'Coming later' },
  { id: 'fixer', name: 'Fixer', blurb: 'Can get anything by Friday. Do not ask how.', unlock: 'Coming later' },
  { id: 'paramedic', name: 'Paramedic', blurb: 'Seen every way a night can go wrong.', unlock: 'Coming later' },
  { id: 'student', name: 'Student', blurb: 'Broke, keen, and knows where the whole campus is going tonight.', unlock: 'Coming later' },
  { id: 'tour-manager', name: 'Tour manager', blurb: 'Gets the act on stage on time, every time.', unlock: 'Coming later' },
  { id: 'tech-founder', name: 'Tech founder', blurb: 'Wants to disrupt the dance floor. Has an app for the queue.', unlock: 'Coming later' },
  { id: 'vj', name: 'VJ', blurb: 'Turns the walls into a light show.', unlock: 'Coming later' },
  { id: 'chef', name: 'Chef', blurb: 'The late-night menu is the reason half the crowd came.', unlock: 'Coming later' },
];

// Once a class's own perks are all taken, each level offers one point of training in any stat.
export const TRAINING_PERKS: readonly Perk[] = STATS.map((s) => ({
  id: `train-${s.id}`,
  name: `Train ${s.name}`,
  blurb: `+1 ${s.name}.`,
  bonus: { stats: { [s.id]: 1 } },
}));

// XP for a night: base, plus cash earned and credibility gained. A shutdown night earns only shutdownXp.
export const XP = {
  base: 20,
  // XP for each $100 earned, up to maxFromCash.
  perHundredCash: 1,
  maxFromCash: 60,
  perCredibility: 2,
  shutdownXp: 10,
} as const;

// Total XP needed to reach each level: 50 × level × (level − 1). Level 2 at 100, level 3 at 300, level 5 at 1,000.
export const LEVELS = { max: 10, xpStep: 50 } as const;

export const CREW = {
  // The level that opens each crew slot.
  slotLevels: [2, 4, 6] as readonly number[],
  // Share of their class bonus (club numbers and DJ fee cut) a crew member brings. Crew cannot play a set.
  share: 0.4,
  // Points a crew member adds to their class's main stat.
  statBoost: 1,
  hireFee: 250,
} as const;

// Changing the owner's class between nights. Level and XP stay; perks reset and the picks come back.
export const CLASS_CHANGE = { baseFee: 500, perLevel: 250 } as const;

// Your own set as a DJ: numbers grow with Ear. Free, never late, never cancels.
export const OWN_SET = {
  openingDrawPerEar: 1,
  drawPerEar: 0.3,
  // Credibility at closing: (Ear − credibilityFromEar) × credibilityPerEar.
  credibilityFromEar: 4,
  credibilityPerEar: 0.5,
} as const;

export const classById = (id: string): OwnerClass | undefined => CLASSES.find((c) => c.id === id);
export const isClassId = (value: unknown): value is ClassId => typeof value === 'string' && CLASSES.some((c) => c.id === value);
