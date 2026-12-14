// Club add-ons bought between nights. Tune costs, effects and prerequisites here.
// Each level's effect is the total at that level, not an addition to the level before.

import { TUNING } from './moments';

export type UpgradeCategory = 'rooms' | 'gear' | 'staff' | 'bar' | 'looks' | 'unlocks';

export const CATEGORIES: readonly { id: UpgradeCategory; title: string }[] = [
  { id: 'rooms', title: 'Rooms and spaces' },
  { id: 'gear', title: 'Gear' },
  { id: 'staff', title: 'Staff' },
  { id: 'bar', title: 'Bar and food' },
  { id: 'looks', title: 'Looks' },
  { id: 'unlocks', title: 'Bigger unlocks' },
];

// What an add-on level changes. Every field is optional and adds to the base club.
export interface UpgradeEffect {
  capacity?: number;
  barSpendPerHead?: number;
  // Guests who arrive each moment before the late part of the night.
  crowdDriftPerMoment?: number;
  // Fewer guests leave each moment in the late part of the night.
  lateCrowdHold?: number;
  riskCreepPerMoment?: number;
  // Lowers risk creep in the late part of the night only.
  lateRiskRelief?: number;
  startRisk?: number;
  startCrowd?: number;
  cashPerMoment?: number;
  credibilityPerNight?: number;
  // Moments with these ids can now appear.
  unlockMoments?: readonly string[];
  // Moments with these ids no longer appear.
  blockMoments?: readonly string[];
}

export interface UpgradeLevel {
  cost: number;
  name: string;
  effect: UpgradeEffect;
}

export interface Prerequisite {
  id: string;
  level: number;
}

export interface Upgrade {
  id: string;
  category: UpgradeCategory;
  emoji: string;
  title: string;
  blurb: string;
  levels: readonly UpgradeLevel[];
  requires?: readonly Prerequisite[];
}

export type UpgradeLevels = Readonly<Record<string, number>>;

export const UPGRADES: readonly Upgrade[] = [
  {
    id: 'sound',
    category: 'gear',
    emoji: '🔊',
    title: 'Sound system',
    blurb: 'Bigger sound pulls people in off the street.',
    levels: [
      { cost: 800, name: 'Subwoofers', effect: { crowdDriftPerMoment: 2, credibilityPerNight: 1 } },
      { cost: 2000, name: 'Hanging speakers', effect: { crowdDriftPerMoment: 4, credibilityPerNight: 2 } },
      { cost: 4500, name: 'Club-grade rig', effect: { crowdDriftPerMoment: 6, credibilityPerNight: 3 } },
    ],
  },
  {
    id: 'lighting',
    category: 'gear',
    emoji: '💡',
    title: 'Lighting',
    blurb: 'A better show builds credibility every night.',
    levels: [
      { cost: 700, name: 'Extra moving heads', effect: { credibilityPerNight: 2 } },
      { cost: 1800, name: 'LED truss strip', effect: { credibilityPerNight: 4 } },
      { cost: 4000, name: 'Laser show', effect: { credibilityPerNight: 6, crowdDriftPerMoment: 2 } },
    ],
  },
  {
    id: 'floor',
    category: 'rooms',
    emoji: '🪩',
    title: 'Dance floor',
    blurb: 'More room before the floor counts as over capacity.',
    levels: [
      { cost: 1000, name: 'LED edge', effect: { capacity: 30, crowdDriftPerMoment: 1 } },
      { cost: 2500, name: 'Dancer podiums', effect: { capacity: 60, crowdDriftPerMoment: 2 } },
      { cost: 5500, name: 'Full floor rebuild', effect: { capacity: 100, crowdDriftPerMoment: 4 } },
    ],
  },
  {
    id: 'bar',
    category: 'bar',
    emoji: '🍺',
    title: 'Bar',
    blurb: 'Every guest spends more at the bar.',
    levels: [
      { cost: 900, name: 'Beer taps', effect: { barSpendPerHead: 0.2 } },
      { cost: 2200, name: 'Second bartender', effect: { barSpendPerHead: 0.4 } },
      { cost: 5000, name: 'Backlit back bar', effect: { barSpendPerHead: 0.6, credibilityPerNight: 1 } },
    ],
  },
  {
    id: 'vip',
    category: 'rooms',
    emoji: '🥂',
    title: 'VIP area',
    blurb: 'Big spenders pay every moment, but bring a little heat.',
    levels: [
      { cost: 1000, name: 'Rope and booth', effect: { cashPerMoment: 20 } },
      { cost: 2500, name: 'VIP sign', effect: { cashPerMoment: 45, credibilityPerNight: 1, riskCreepPerMoment: 1 } },
      { cost: 5500, name: 'Gold lounge', effect: { cashPerMoment: 80, credibilityPerNight: 2, riskCreepPerMoment: 1 } },
    ],
  },
  {
    id: 'door',
    category: 'staff',
    emoji: '🦺',
    title: 'Door staff',
    blurb: 'A tighter door keeps trouble and risk down.',
    levels: [
      { cost: 600, name: 'Second bouncer', effect: { riskCreepPerMoment: -1, startRisk: -3 } },
      { cost: 1500, name: 'Door host', effect: { riskCreepPerMoment: -1, startRisk: -8 } },
      { cost: 3500, name: 'ID scanner and cameras', effect: { riskCreepPerMoment: -1, startRisk: -15 } },
    ],
  },
];

export const levelOf = (levels: UpgradeLevels, id: string): number => levels[id] ?? 0;

export const upgradeById = (id: string): Upgrade | undefined => UPGRADES.find((u) => u.id === id);

// The level a player can buy next, or null at the top level.
export const nextLevel = (upgrade: Upgrade, levels: UpgradeLevels): UpgradeLevel | null =>
  upgrade.levels[levelOf(levels, upgrade.id)] ?? null;

// Prerequisites the player has not met yet.
export const missingPrerequisites = (upgrade: Upgrade, levels: UpgradeLevels): Prerequisite[] =>
  (upgrade.requires ?? []).filter((p) => levelOf(levels, p.id) < p.level);

// Keep only known add-ons, at levels that exist.
export const cleanLevels = (raw: Readonly<Record<string, unknown>>): Record<string, number> => {
  const levels: Record<string, number> = {};
  UPGRADES.forEach((u) => {
    const value = raw[u.id];
    if (typeof value === 'number' && Number.isInteger(value) && value > 0) levels[u.id] = Math.min(value, u.levels.length);
  });
  return levels;
};

// The club's numbers for a night, after every add-on.
export interface ClubNumbers {
  capacity: number;
  hardCap: number;
  barSpendPerHead: number;
  crowdDriftPerMoment: number;
  lateCrowdDrift: number;
  riskCreepPerMoment: number;
  lateRiskCreep: number;
  startRisk: number;
  startCrowd: number;
  cashPerMoment: number;
  credibilityPerNight: number;
  unlockedMoments: ReadonlySet<string>;
  blockedMoments: ReadonlySet<string>;
}

const activeEffects = (levels: UpgradeLevels): UpgradeEffect[] =>
  UPGRADES.flatMap((u) => {
    const level = u.levels[levelOf(levels, u.id) - 1];
    return level ? [level.effect] : [];
  });

export const clubNumbers = (levels: UpgradeLevels): ClubNumbers => {
  const effects = activeEffects(levels);
  type NumberKey = { [K in keyof UpgradeEffect]-?: UpgradeEffect[K] extends number | undefined ? K : never }[keyof UpgradeEffect];
  const total = (key: NumberKey): number => effects.reduce((sum, e) => sum + (e[key] ?? 0), 0);
  const capacity = TUNING.capacity + total('capacity');
  const riskCreep = Math.max(0, TUNING.riskCreepPerMoment + total('riskCreepPerMoment'));
  return {
    capacity,
    hardCap: capacity + (TUNING.hardCap - TUNING.capacity),
    barSpendPerHead: TUNING.barSpendPerHead + total('barSpendPerHead'),
    crowdDriftPerMoment: TUNING.crowdDriftPerMoment + total('crowdDriftPerMoment'),
    lateCrowdDrift: Math.max(0, TUNING.crowdDriftPerMoment - total('lateCrowdHold')),
    riskCreepPerMoment: riskCreep,
    lateRiskCreep: Math.max(0, riskCreep - total('lateRiskRelief')),
    startRisk: Math.max(0, TUNING.startRisk + total('startRisk')),
    startCrowd: total('startCrowd'),
    cashPerMoment: total('cashPerMoment'),
    credibilityPerNight: total('credibilityPerNight'),
    unlockedMoments: new Set(effects.flatMap((e) => e.unlockMoments ?? [])),
    blockedMoments: new Set(effects.flatMap((e) => e.blockMoments ?? [])),
  };
};

// Short lines for the upgrade screen: what a level does compared with no add-on.
export const effectLines = (effect: UpgradeEffect): string[] => {
  const lines: string[] = [];
  const signed = (n: number): string => (n > 0 ? `+${n}` : `−${Math.abs(n)}`);
  if (effect.capacity) lines.push(`👥 Capacity ${signed(effect.capacity)}`);
  if (effect.barSpendPerHead) lines.push(`🍸 ${signed(Math.round(effect.barSpendPerHead * 100))}¢ a head at the bar`);
  if (effect.crowdDriftPerMoment) lines.push(`👥 ${signed(effect.crowdDriftPerMoment)} guests a moment`);
  if (effect.startCrowd) lines.push(`👥 ${signed(effect.startCrowd)} guests at opening`);
  if (effect.lateCrowdHold) lines.push(`👥 ${effect.lateCrowdHold} fewer leave late`);
  if (effect.cashPerMoment) lines.push(`💵 ${signed(effect.cashPerMoment)} a moment`);
  if (effect.credibilityPerNight) lines.push(`⭐ ${signed(effect.credibilityPerNight)} a night`);
  if (effect.riskCreepPerMoment) lines.push(`🚨 ${signed(effect.riskCreepPerMoment)} risk a moment`);
  if (effect.lateRiskRelief) lines.push(`🚨 −${effect.lateRiskRelief} risk a moment late`);
  if (effect.startRisk) lines.push(`🚨 ${signed(effect.startRisk)} starting risk`);
  return lines;
};
