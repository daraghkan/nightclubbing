// Staff wages and rent. Pure functions only, so the game screens and scripts/simulate-economy.ts
// share the same rules. Tune the numbers in STAFF and RENT.
//
// Bar staff and security guards are rostered by the head each night. The staff add-ons in
// src/data/upgrades.ts (door staff, security team, promoters and so on) are hired once, then
// rostered on or off: their add-on works only on nights they are on, and they cost wages those nights.
// Wages and rent are paid at closing. Cash never goes below zero: anything the club cannot pay
// becomes money owed, with a late fee, and is paid back first from the next nights.

import type { Choice, StaffRole } from './data/moments';
import { levelOf, upgradeById } from './data/upgrades';
import type { ClubNumbers, UpgradeLevels } from './data/upgrades';
import type { IconKey } from './ui/icons';

export const STAFF = {
  bar: {
    wage: 60,
    // Guests one bar worker can serve each moment. Guests past that spend only unservedSpend of the usual.
    serves: 45,
    unservedSpend: 0.25,
    min: 1,
    max: 24,
  },
  security: {
    wage: 80,
    // Guests one guard can watch. With fewer guards than the crowd needs, trouble goes worse.
    covers: 70,
    // Each guard short adds this much to the risk a choice brings, and one risk a moment.
    troublePerShort: 0.3,
    maxTroubleScale: 2,
    maxCreepPerMoment: 3,
    // With a spare guard, the risk a choice brings is this share of the usual.
    spareScale: 0.8,
    min: 0,
    max: 20,
  },
  // Each crew member (src/rpg.ts) draws a wage every night.
  crewWage: 50,
} as const;

// Wages for each staff add-on, by level. Only on nights they are rostered on.
export const HIRED_WAGES: Readonly<Record<string, readonly number[]>> = {
  door: [40, 80, 110],
  security: [150],
  promoters: [120],
  mixologist: [110],
  photographer: [90],
  coatcheck: [50],
};

export const HIRED_ROLES: readonly string[] = Object.keys(HIRED_WAGES);

export const RENT = {
  // Nights between rent days: rent is paid at closing on every seventh night.
  cycle: 7,
  base: 1000,
  // Rent added by each add-on that makes the club bigger, by level (the total at that level).
  byUpgrade: {
    floor: [100, 200, 350],
    vip: [100, 200, 300],
    rooftop: [500],
    'second-room': [700],
    courtyard: [150],
    cloakroom: [100],
    chillout: [200],
    licence: [600],
    tier: [1200, 3500, 9000],
  } as Readonly<Record<string, readonly number[]>>,
  // Share of the unpaid rent added as a late fee, and the smallest late fee.
  lateFeeShare: 0.1,
  minLateFee: 50,
  // Credibility lost on a rent day when money is still owed from before.
  missedCredibility: 8,
} as const;

export interface Roster {
  bar: number;
  security: number;
  // Staff add-ons the player has hired but rostered off.
  off: readonly string[];
}

export type StaffOnShift = NonNullable<ClubNumbers['staff']>;

const clamp = (value: number, min: number, max: number): number => Math.min(max, Math.max(min, value));

// ---------- The roster ----------

// A roster that covers most of the room at this capacity: what a new club starts with, and older saves.
export const suggestedRoster = (capacity: number): Pick<Roster, 'bar' | 'security'> => ({
  bar: clamp(Math.ceil((capacity * 0.5) / STAFF.bar.serves), STAFF.bar.min, STAFF.bar.max),
  security: clamp(Math.ceil((capacity * 0.5) / STAFF.security.covers), STAFF.security.min, STAFF.security.max),
});

export const defaultRoster = (capacity: number): Roster => ({ ...suggestedRoster(capacity), off: [] });

export const parseRoster = (value: unknown, capacity: number): Roster => {
  const fallback = defaultRoster(capacity);
  if (typeof value !== 'object' || value === null) return fallback;
  const v = value as Record<string, unknown>;
  const count = (raw: unknown, min: number, max: number, otherwise: number): number =>
    typeof raw === 'number' && Number.isInteger(raw) ? clamp(raw, min, max) : otherwise;
  return {
    bar: count(v.bar, STAFF.bar.min, STAFF.bar.max, fallback.bar),
    security: count(v.security, STAFF.security.min, STAFF.security.max, fallback.security),
    off: Array.isArray(v.off) ? v.off.filter((id): id is string => typeof id === 'string' && HIRED_ROLES.includes(id)) : [],
  };
};

export const isOnShift = (roster: Roster, id: string): boolean => !roster.off.includes(id);

// The add-on levels that work tonight: staff add-ons rostered off count as not bought.
export const workingLevels = (levels: UpgradeLevels, roster: Roster): UpgradeLevels =>
  Object.fromEntries(Object.entries(levels).filter(([id]) => isOnShift(roster, id)));

// Moments about the bar team, which come up once the roster has this many bar staff.
export const STAFF_MOMENTS: readonly string[] = ['sick-call', 'pay-rise'];
export const STAFF_MOMENTS_FROM = 2;

export const withStaff = (club: ClubNumbers, roster: Roster): ClubNumbers => ({
  ...club,
  staff: { bar: roster.bar, security: roster.security },
  unlockedMoments: roster.bar >= STAFF_MOMENTS_FROM ? new Set([...club.unlockedMoments, ...STAFF_MOMENTS]) : club.unlockedMoments,
});

// ---------- Wages ----------

export interface CostLine {
  id: string;
  icon: IconKey;
  label: string;
  amount: number;
}

const HIRED_LABELS: Readonly<Record<string, { icon: IconKey; label: string }>> = {
  door: { icon: 'door', label: 'Door staff' },
  security: { icon: 'shield', label: 'Security team' },
  promoters: { icon: 'megaphone', label: 'Promoters' },
  mixologist: { icon: 'shaker', label: 'Mixologist' },
  photographer: { icon: 'camera', label: 'Photographer' },
  coatcheck: { icon: 'ticket', label: 'Coat check' },
};

export const hiredLabel = (id: string): { icon: IconKey; label: string } => HIRED_LABELS[id] ?? { icon: 'briefcase', label: id };

export const hiredWage = (id: string, level: number): number => (level > 0 ? (HIRED_WAGES[id]?.[level - 1] ?? 0) : 0);

// Every wage the club pays tonight, one line per role with someone on shift.
export const wageLines = (levels: UpgradeLevels, roster: Roster, crewCount: number): CostLine[] => {
  const lines: CostLine[] = [
    { id: 'bar', icon: 'bar', label: `Bar staff × ${roster.bar}`, amount: roster.bar * STAFF.bar.wage },
    { id: 'guards', icon: 'shield', label: `Security guards × ${roster.security}`, amount: roster.security * STAFF.security.wage },
    ...HIRED_ROLES.filter((id) => levelOf(levels, id) > 0 && isOnShift(roster, id)).map((id) => ({
      id,
      ...hiredLabel(id),
      amount: hiredWage(id, levelOf(levels, id)),
    })),
    { id: 'crew', icon: 'crowd', label: `Crew × ${crewCount}`, amount: crewCount * STAFF.crewWage },
  ];
  return lines.filter((l) => l.amount > 0);
};

export const wagesFor = (levels: UpgradeLevels, roster: Roster, crewCount: number): number =>
  wageLines(levels, roster, crewCount).reduce((sum, l) => sum + l.amount, 0);

// ---------- During the night (src/game.ts) ----------

// What the bar takes this moment: guests past what the bar staff can serve spend much less.
export const barTakings = (crowd: number, spendPerHead: number, staff: StaffOnShift | null): { takings: number; lost: number } => {
  if (staff === null) return { takings: crowd * spendPerHead, lost: 0 };
  const served = Math.min(crowd, staff.bar * STAFF.bar.serves);
  const waiting = crowd - served;
  const takings = (served + waiting * STAFF.bar.unservedSpend) * spendPerHead;
  return { takings, lost: crowd * spendPerHead - takings };
};

export const guardsNeeded = (crowd: number): number => Math.ceil(crowd / STAFF.security.covers);

// Guards short for this crowd (0 when covered).
export const guardsShort = (crowd: number, staff: StaffOnShift | null): number =>
  staff === null ? 0 : Math.max(0, guardsNeeded(crowd) - staff.security);

// How much of a choice's risk lands: more with too few guards, a little less with a spare one.
export const troubleScale = (crowd: number, staff: StaffOnShift | null): number => {
  if (staff === null) return 1;
  const short = guardsShort(crowd, staff);
  if (short > 0) return Math.min(STAFF.security.maxTroubleScale, 1 + short * STAFF.security.troublePerShort);
  return staff.security > guardsNeeded(crowd) ? STAFF.security.spareScale : 1;
};

export const shortCreep = (crowd: number, staff: StaffOnShift | null): number =>
  Math.min(STAFF.security.maxCreepPerMoment, guardsShort(crowd, staff));

// A choice that needs staff on shift, like "Security throws them out".
export const hasStaffFor = (choice: Choice, staff: StaffOnShift | null): boolean =>
  choice.needs === undefined || staff === null || staff[choice.needs.role] >= choice.needs.min;

export const staffNeedLabel = (role: StaffRole, min: number): string =>
  role === 'bar' ? `${min} bar staff` : `${min} ${min === 1 ? 'guard' : 'guards'}`;

// ---------- Rent ----------

export const rentLines = (levels: UpgradeLevels): CostLine[] => [
  { id: 'base', icon: 'rooms', label: 'The building', amount: RENT.base },
  ...Object.entries(RENT.byUpgrade).flatMap(([id, amounts]) => {
    const amount = amounts[levelOf(levels, id) - 1] ?? 0;
    const upgrade = upgradeById(id);
    return amount > 0 ? [{ id, icon: upgrade?.icon ?? 'build', label: upgrade?.title ?? id, amount }] : [];
  }),
];

export const rentFor = (levels: UpgradeLevels): number => rentLines(levels).reduce((sum, l) => sum + l.amount, 0);

// Nights left before rent, counting tonight: 1 means rent is paid when tonight closes.
export const nightsUntilRent = (nightsPlayed: number, rentDueNight: number): number => Math.max(1, rentDueNight - nightsPlayed);

// ---------- Closing time ----------

export interface Ledger {
  cash: number;
  owed: number;
  // Rent days in a row that ended with money still owed.
  missedRents: number;
}

export interface Settlement extends Ledger {
  wages: number;
  rent: number;
  // Paid back tonight from money owed before.
  repaid: number;
  // Added tonight to what is owed, before the late fee.
  unpaid: number;
  lateFee: number;
  credibilityHit: number;
}

// Pays tonight's wages, then money owed, then rent if it is due. Whatever cash cannot cover is owed,
// with a late fee on unpaid rent. A rent day that finds money still owed from before costs credibility.
export const settleNight = (ledger: Ledger, wages: number, rent: number): Settlement => {
  let cash = ledger.cash;
  const pay = (amount: number): number => {
    const paid = Math.max(0, Math.min(cash, amount));
    cash -= paid;
    return amount - paid;
  };
  const wagesUnpaid = pay(wages);
  const owedBefore = ledger.owed;
  const stillOwed = pay(owedBefore);
  const repaid = owedBefore - stillOwed;
  const rentUnpaid = rent > 0 ? pay(rent) : 0;
  const lateFee = rentUnpaid > 0 ? Math.max(RENT.minLateFee, Math.round(rentUnpaid * RENT.lateFeeShare)) : 0;
  const behind = rent > 0 && stillOwed > 0;
  const owed = stillOwed + wagesUnpaid + rentUnpaid + lateFee;
  const missedRents = rent > 0 ? (owed > 0 ? ledger.missedRents + 1 : 0) : ledger.missedRents;
  return {
    cash: Math.max(0, cash),
    owed,
    missedRents: owed === 0 ? 0 : missedRents,
    wages,
    rent,
    repaid,
    unpaid: wagesUnpaid + rentUnpaid,
    lateFee,
    credibilityHit: behind ? RENT.missedCredibility : 0,
  };
};

// Pays what is owed from cash on hand, between nights.
export const payOwed = (ledger: Ledger): Ledger => {
  const paid = Math.min(ledger.cash, ledger.owed);
  const owed = ledger.owed - paid;
  return { cash: ledger.cash - paid, owed, missedRents: owed === 0 ? 0 : ledger.missedRents };
};
