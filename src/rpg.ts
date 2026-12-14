// The RPG rules: stats, odds, class and crew bonuses, XP and levels. Pure functions over the
// numbers in src/data/classes.ts, shared by the game screens and scripts/simulate-classes.ts.

import { CLASS_CHANGE, CREW, LEVELS, ODDS, OWN_SET, STATS, STAT_RANGE, TRAINING_PERKS, XP, classById } from './data/classes';
import type { Bonus, ClassId, ClubBonus, OwnerClass, Perk, StatBlock, StatId } from './data/classes';
import type { Dj } from './data/djs';
import type { Choice, Gamble } from './data/moments';
import { STYLES } from './data/styles';
import type { ClubNumbers } from './data/upgrades';

export interface RpgState {
  ownerClass: ClassId;
  xp: number;
  // Perk ids picked, in order. Class perks and training perks (which can repeat).
  perks: readonly string[];
  // One class per hired crew member.
  crew: readonly ClassId[];
}

export const newRpg = (ownerClass: ClassId): RpgState => ({ ownerClass, xp: 0, perks: [], crew: [] });

const clamp = (value: number, min: number, max: number): number => Math.min(max, Math.max(min, value));

// Stats with no class: the middle of the range, so odds are unchanged.
export const NEUTRAL_STATS: StatBlock = { charm: ODDS.middle, ear: ODDS.middle, nerve: ODDS.middle, hustle: ODDS.middle, style: ODDS.middle };

export const statName = (id: StatId): string => STATS.find((s) => s.id === id)?.name ?? id;

// ---------- Levels and XP ----------

export const xpForLevel = (level: number): number => LEVELS.xpStep * level * (level - 1);

export const levelFor = (xp: number): number => {
  let level = 1;
  while (level < LEVELS.max && xp >= xpForLevel(level + 1)) level += 1;
  return level;
};

export interface NightForXp {
  earned: number;
  credibilityGained: number;
  shutDown: boolean;
}

export const xpForNight = (night: NightForXp): number => {
  if (night.shutDown) return XP.shutdownXp;
  const fromCash = Math.min(XP.maxFromCash, Math.max(0, Math.floor(night.earned / 100)) * XP.perHundredCash);
  return XP.base + fromCash + Math.max(0, night.credibilityGained) * XP.perCredibility;
};

export const crewSlots = (level: number): number => CREW.slotLevels.filter((l) => level >= l).length;

export const classChangeFee = (level: number): number => CLASS_CHANGE.baseFee + CLASS_CHANGE.perLevel * (level - 1);

// ---------- Perks ----------

const perkFor = (cls: OwnerClass, id: string): Perk | undefined =>
  cls.perks.find((p) => p.id === id) ?? TRAINING_PERKS.find((p) => p.id === id);

export const ownedPerks = (state: RpgState): Perk[] => {
  const cls = classById(state.ownerClass);
  return cls ? state.perks.flatMap((id) => perkFor(cls, id) ?? []) : [];
};

// Level-ups not yet spent on a perk. Worked out from the level, so a closed tab never loses a pick.
export const perksOwed = (state: RpgState): number => Math.max(0, levelFor(state.xp) - 1 - ownedPerks(state).length);

// What a level-up offers: the class perks not yet taken, then stat training once those run out.
export const perkChoices = (state: RpgState): readonly Perk[] => {
  const cls = classById(state.ownerClass);
  if (!cls) return [];
  const left = cls.perks.filter((p) => !state.perks.includes(p.id));
  return left.length > 0 ? left : TRAINING_PERKS;
};

// ---------- Stats and bonuses ----------

export const partyStats = (state: RpgState | null): StatBlock => {
  const cls = state ? classById(state.ownerClass) : undefined;
  if (!state || !cls) return NEUTRAL_STATS;
  const stats: Record<StatId, number> = { ...cls.stats };
  ownedPerks(state).forEach((perk) => {
    Object.entries(perk.bonus.stats ?? {}).forEach(([id, value]) => {
      stats[id as StatId] += value;
    });
  });
  state.crew.forEach((id) => {
    const member = classById(id);
    if (member) stats[member.mainStat] += CREW.statBoost;
  });
  const fit = (value: number): number => clamp(value, STAT_RANGE.min, STAT_RANGE.max);
  return { charm: fit(stats.charm), ear: fit(stats.ear), nerve: fit(stats.nerve), hustle: fit(stats.hustle), style: fit(stats.style) };
};

const CLUB_KEYS: readonly (keyof ClubBonus)[] = [
  'startCrowd',
  'crowdDriftPerMoment',
  'barSpendPerHead',
  'riskCreepPerMoment',
  'lateRiskCreep',
  'startRisk',
  'cashPerMoment',
  'credibilityPerNight',
];

// A share of a bonus, rounded the way the night uses it: whole guests, dollars and points; cents a head.
export const scaleClub = (bonus: ClubBonus | undefined, share: number): ClubBonus =>
  Object.fromEntries(
    CLUB_KEYS.map((key) => {
      const value = (bonus?.[key] ?? 0) * share;
      return [key, key === 'barSpendPerHead' ? Math.round(value * 100) / 100 : Math.round(value)];
    }),
  );

const addClub = (a: ClubBonus, b: ClubBonus | undefined, share: number): ClubBonus => {
  const scaled = scaleClub(b, share);
  return Object.fromEntries(CLUB_KEYS.map((key) => [key, (a[key] ?? 0) + (scaled[key] ?? 0)]));
};

// The owner's class and perks in full, plus CREW.share of each crew member's class bonus.
export const partyBonus = (state: RpgState | null): Bonus => {
  const cls = state ? classById(state.ownerClass) : undefined;
  if (!state || !cls) return {};
  let club = addClub({}, cls.bonus.club, 1);
  let djFeeCut = cls.bonus.djFeeCut ?? 0;
  ownedPerks(state).forEach((perk) => {
    club = addClub(club, perk.bonus.club, 1);
    djFeeCut += perk.bonus.djFeeCut ?? 0;
  });
  state.crew.forEach((id) => {
    const member = classById(id);
    if (!member) return;
    club = addClub(club, member.bonus.club, CREW.share);
    djFeeCut += (member.bonus.djFeeCut ?? 0) * CREW.share;
  });
  return { club, djFeeCut: clamp(djFeeCut, 0, 0.6), ownSet: cls.bonus.ownSet === true };
};

// Share of a DJ's fee the club pays after the class and crew discount.
export const feeShareFor = (state: RpgState | null): number => 1 - (partyBonus(state).djFeeCut ?? 0);

export const canPlayOwnSet = (state: RpgState | null): boolean => partyBonus(state).ownSet === true;

// Adds the class, perk and crew bonus to the night's club numbers (after add-ons and the booking).
export const applyBonus = (club: ClubNumbers, bonus: Bonus): ClubNumbers => {
  const add = (key: keyof ClubBonus): number => bonus.club?.[key] ?? 0;
  return {
    ...club,
    startCrowd: club.startCrowd + Math.round(add('startCrowd')),
    crowdDriftPerMoment: club.crowdDriftPerMoment + Math.round(add('crowdDriftPerMoment')),
    barSpendPerHead: Math.max(0.1, club.barSpendPerHead + add('barSpendPerHead')),
    riskCreepPerMoment: Math.max(0, club.riskCreepPerMoment + Math.round(add('riskCreepPerMoment'))),
    lateRiskCreep: Math.max(0, club.lateRiskCreep + Math.round(add('riskCreepPerMoment') + add('lateRiskCreep'))),
    startRisk: Math.max(0, club.startRisk + Math.round(add('startRisk'))),
    cashPerMoment: club.cashPerMoment + Math.round(add('cashPerMoment')),
    credibilityPerNight: club.credibilityPerNight + Math.round(add('credibilityPerNight')),
  };
};

// ---------- Odds and stat checks ----------

export const chanceFor = (gamble: Gamble, stats: StatBlock): number =>
  gamble.stat === undefined
    ? gamble.chance
    : clamp(gamble.chance + (stats[gamble.stat] - ODDS.middle) * ODDS.perPoint, ODDS.min, ODDS.max);

export const meetsCheck = (choice: Choice, stats: StatBlock): boolean =>
  choice.check === undefined || stats[choice.check.stat] >= choice.check.min;

// ---------- The DJ class's own set ----------

export const OWN_SET_ID = 'own-set';

export const ownSetDj = (stats: StatBlock): Dj => ({
  id: OWN_SET_ID,
  name: 'Your own set',
  kind: 'resident',
  bio: 'You take the decks yourself. Free, never late, and better the sharper your Ear.',
  styles: STYLES.map((s) => s.id),
  fee: 0,
  openingDraw: Math.round(stats.ear * OWN_SET.openingDrawPerEar),
  draw: Math.round(stats.ear * OWN_SET.drawPerEar * 10) / 10,
  spendPerHead: 0,
  credibility: Math.max(0, (stats.ear - OWN_SET.credibilityFromEar) * OWN_SET.credibilityPerEar),
  lateChance: 0,
  cancelChance: 0,
  unlock: { minCredibility: 0, minClubTier: 0 },
});
