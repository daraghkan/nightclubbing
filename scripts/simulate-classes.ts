// Balance check for owner classes. Plays many nights through the real night model in src/game.ts
// with a random choice at every moment (only choices the owner's stats allow), for each class at
// each club size. Each class takes the best of a few sensible bookings, as a player would.
// Run with: pnpm simulate-classes [nights] [seed]

import { bookNight, isUnlocked, rollArrival } from '../src/booking.ts';
import { CLASSES } from '../src/data/classes.ts';
import type { ClassId } from '../src/data/classes.ts';
import { PLAYLIST, bookableById } from '../src/data/djs.ts';
import type { Dj } from '../src/data/djs.ts';
import { STYLES } from '../src/data/styles.ts';
import type { MusicStyle } from '../src/data/styles.ts';
import { UPGRADES, clubNumbers } from '../src/data/upgrades.ts';
import type { UpgradeLevels } from '../src/data/upgrades.ts';
import { advance, choose, isOver, startNight } from '../src/game.ts';
import { applyBonus, canPlayOwnSet, feeShareFor, newRpg, ownSetDj, partyBonus, partyStats, xpForLevel, xpForNight } from '../src/rpg.ts';
import type { RpgState } from '../src/rpg.ts';

const NIGHTS = Number(process.argv[2] ?? 2000);
const SEED = Number(process.argv[3] ?? 20261214);
const START_CASH = 2000;
const CREDIBILITY_VALUE = 100;

const seeded = (seed: number): (() => number) => {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

interface Scenario {
  name: string;
  credibility: number;
  levels: UpgradeLevels;
  // The guest a player at this club would book (house, their favourite style here).
  guest: string;
}

const six = (level: number): UpgradeLevels => ({ sound: level, lighting: level, floor: level, bar: level, vip: level, door: level });
const ones = (ids: readonly string[]): UpgradeLevels => Object.fromEntries(ids.map((id) => [id, 1]));
const CHEAP = ['courtyard', 'cloakroom', 'water', 'promoters', 'cocktails', 'strobe'];
const MIDPRICE = [...CHEAP, 'rooftop', 'chillout', 'aircon', 'security', 'photographer', 'foodtruck', 'bottles', 'booth', 'mixologist', 'coatcheck', 'fog'];
const EVERYTHING: UpgradeLevels = Object.fromEntries(
  UPGRADES.filter((u) => u.id !== 'second-room' && u.id !== 'clubnight').map((u) => [u.id, u.levels.length]),
);

// The same four clubs as scripts/simulate-djs.ts.
const SCENARIOS: readonly Scenario[] = [
  { name: 'Bar (tier 0)', credibility: 25, levels: {}, guest: 'five-tet' },
  { name: 'Club (tier 1)', credibility: 45, levels: { ...six(1), ...ones(CHEAP), tier: 1 }, guest: 'kerri-candler' },
  { name: 'Superclub (tier 2)', credibility: 65, levels: { ...six(2), ...ones(MIDPRICE), tier: 2 }, guest: 'peggy-gouda' },
  { name: 'Festival stage (tier 3)', credibility: 80, levels: EVERYTHING, guest: 'carl-socks' },
];

interface Profile {
  name: string;
  build: (id: ClassId) => RpgState;
}

const PROFILES: readonly Profile[] = [
  { name: 'Level 1, no perks, no crew', build: (id) => newRpg(id) },
  {
    name: 'Level 5, all four class perks, two crew of the same class',
    build: (id) => {
      const cls = CLASSES.find((c) => c.id === id);
      return { ownerClass: id, xp: xpForLevel(5), perks: cls ? cls.perks.map((p) => p.id) : [], crew: [id, id] };
    },
  },
];

interface Result {
  profit: number;
  credibility: number;
  shutdown: number;
  xp: number;
  score: number;
  booking: string;
}

const house = STYLES.find((s) => s.id === 'house');
if (!house) throw new Error('House style missing');
const style: MusicStyle = house;

const simulate = (scenario: Scenario, rpg: RpgState | null, dj: Dj): Result => {
  const base = clubNumbers(scenario.levels);
  const skills = partyStats(rpg);
  const bonus = partyBonus(rpg);
  let profit = 0;
  let credibility = 0;
  let shutdowns = 0;
  let xp = 0;
  for (let i = 0; i < NIGHTS; i += 1) {
    const arrival = rollArrival(dj, scenario.levels, Math.random);
    const booked = bookNight({
      club: base,
      levels: scenario.levels,
      credibility: scenario.credibility,
      style,
      dj,
      gigsPlayed: 0,
      arrival,
      secondStyle: null,
      clubNight: null,
      feeShare: feeShareFor(rpg),
    });
    const night = startNight(START_CASH - booked.fee, Math.max(0, scenario.credibility + booked.credibilityNow), applyBonus(booked.club, bonus), skills);
    while (!isOver(night)) {
      const open = (night.current?.choices ?? []).flatMap((c, n) => (c.check === undefined || skills[c.check.stat] >= c.check.min ? [n] : []));
      choose(night, open[Math.floor(Math.random() * open.length)] ?? 0);
      advance(night);
    }
    const earned = night.stats.cash - START_CASH;
    const gained = night.stats.credibility - scenario.credibility;
    profit += earned;
    credibility += gained;
    if (night.shutDown) shutdowns += 1;
    xp += xpForNight({ earned, credibilityGained: gained, shutDown: night.shutDown });
  }
  const avgProfit = profit / NIGHTS;
  const avgCred = credibility / NIGHTS;
  return {
    profit: avgProfit,
    credibility: avgCred,
    shutdown: shutdowns / NIGHTS,
    xp: xp / NIGHTS,
    score: avgProfit + CREDIBILITY_VALUE * avgCred,
    booking: dj.name,
  };
};

// The best of: the playlist, a cheap resident, the club's guest (if unlocked) and, for a DJ owner, their own set.
const bestBooking = (scenario: Scenario, rpg: RpgState | null): Result => {
  const options: Dj[] = [PLAYLIST];
  const resident = bookableById('laneway-lou');
  if (resident) options.push(resident);
  const guest = bookableById(scenario.guest);
  if (guest && isUnlocked(guest, scenario.credibility, scenario.levels)) options.push(guest);
  if (canPlayOwnSet(rpg)) options.push(ownSetDj(partyStats(rpg)));
  return options.map((dj) => simulate(scenario, rpg, dj)).reduce((a, b) => (b.score > a.score ? b : a));
};

const money = (n: number): string => `${n < 0 ? '-' : ''}$${Math.abs(Math.round(n)).toLocaleString('en-AU')}`;
const signed = (n: number): string => `${n >= 0 ? '+' : ''}${n.toFixed(1)}`;
const pct = (n: number): string => `${Math.round(n * 100)}%`;
const cell = (s: string): string => s.padStart(12);

Math.random = seeded(SEED);
console.log(`Nightclubbing class balance: ${NIGHTS} nights per line, random choices, seed ${SEED}, house music.`);
console.log(`Each class takes its best booking. Score = profit + $${CREDIBILITY_VALUE} per credibility point.\n`);

PROFILES.forEach((profile) => {
  console.log(`##### ${profile.name} #####`);
  const scoreCells = new Map<string, string[]>();
  const best: string[] = [];
  SCENARIOS.forEach((scenario) => {
    console.log(`\n=== ${scenario.name} ===`);
    console.log(`  ${'class'.padEnd(20)}${'profit'.padStart(9)}${'cred'.padStart(8)}${'shut'.padStart(7)}${'xp'.padStart(6)}${'score'.padStart(10)}  booking`);
    const rows = [
      { name: 'No class', result: bestBooking(scenario, null) },
      ...CLASSES.map((c) => ({ name: c.name, result: bestBooking(scenario, profile.build(c.id)) })),
    ];
    rows.forEach(({ name, result: r }) =>
      console.log(
        `  ${name.padEnd(20)}${money(r.profit).padStart(9)}${signed(r.credibility).padStart(8)}${pct(r.shutdown).padStart(7)}${Math.round(r.xp).toString().padStart(6)}${money(r.score).padStart(10)}  ${r.booking}`,
      ),
    );
    const classRows = rows.slice(1);
    const top = Math.max(...classRows.map((r) => r.result.score));
    classRows.forEach(({ name, result }) => {
      const cells = scoreCells.get(name) ?? [];
      cells.push(cell(result.score === top ? 'best' : money(result.score - top)));
      scoreCells.set(name, cells);
    });
    best.push(classRows.find((r) => r.result.score === top)?.name ?? '');
  });
  console.log(`\n=== ${profile.name}: score against the best class at each club ===`);
  console.log(`  ${''.padEnd(20)}${SCENARIOS.map((_, i) => cell(`tier ${i}`)).join('')}`);
  scoreCells.forEach((cells, name) => console.log(`  ${name.padEnd(20)}${cells.join('')}`));
  console.log(`  Best class by tier: ${best.join(', ')}\n`);
});
