// Balance check for music styles and DJs. Plays many nights through the real night model in
// src/game.ts, with a random choice at every moment, for each club size, style and DJ.
// Run with: node --import ./scripts/ts-resolve.ts scripts/simulate-djs.ts [nights] [seed]

import { bookNight, djAt, isUnlocked, rollArrival } from '../src/booking.ts';
import type { Arrival } from '../src/booking.ts';
import { DJS, GUESTS, RESIDENTS } from '../src/data/djs.ts';
import type { Dj } from '../src/data/djs.ts';
import { STYLES } from '../src/data/styles.ts';
import type { MusicStyle } from '../src/data/styles.ts';
import { clubNumbers } from '../src/data/upgrades.ts';
import type { ClubNumbers, UpgradeLevels } from '../src/data/upgrades.ts';
import { advance, choose, isOver, startNight } from '../src/game.ts';

const NIGHTS = Number(process.argv[2] ?? 3000);
const SEED = Number(process.argv[3] ?? 20261214);
const START_CASH = 2000;
// Rough worth of one credibility point in dollars, for a single score: a point brings about
// 10 extra guest-moments a night (start crowd and arrivals) for every night after.
const CREDIBILITY_VALUE = 100;

// Seeded random numbers so runs are repeatable. src/game.ts calls Math.random at run time.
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
}

const all = (level: number): UpgradeLevels => ({ sound: level, lighting: level, floor: level, bar: level, vip: level, door: level });

const SCENARIOS: readonly Scenario[] = [
  { name: 'Starter club, credibility 25', credibility: 25, levels: {} },
  { name: 'Growing club, credibility 45', credibility: 45, levels: all(1) },
  { name: 'Busy club, credibility 65', credibility: 65, levels: all(2) },
  { name: 'Top club, credibility 80', credibility: 80, levels: all(3) },
];

interface Result {
  profit: number;
  credibility: number;
  shutdown: number;
  cancelled: number;
  score: number;
}

const playNight = (cash: number, credibility: number, club: ClubNumbers): { cash: number; credibility: number; shutDown: boolean } => {
  const night = startNight(cash, credibility, club);
  while (!isOver(night)) {
    const options = night.current?.choices.length ?? 1;
    choose(night, Math.floor(Math.random() * options));
    advance(night);
  }
  return { cash: night.stats.cash, credibility: night.stats.credibility, shutDown: night.shutDown };
};

const simulate = (scenario: Scenario, style: MusicStyle | null, dj: Dj | null, gigsPlayed: number): Result => {
  const base = clubNumbers(scenario.levels);
  let profit = 0;
  let credibility = 0;
  let shutdowns = 0;
  let cancels = 0;
  for (let i = 0; i < NIGHTS; i += 1) {
    let club = base;
    let cash = START_CASH;
    let cred = scenario.credibility;
    if (style && dj) {
      const arrival: Arrival = rollArrival(dj, Math.random);
      if (arrival === 'cancelled') cancels += 1;
      const booked = bookNight({ club: base, credibility: cred, style, dj, gigsPlayed, arrival });
      club = booked.club;
      cash -= booked.fee;
      cred = Math.max(0, cred + booked.credibilityNow);
    }
    const end = playNight(cash, cred, club);
    profit += end.cash - START_CASH;
    credibility += end.credibility - scenario.credibility;
    if (end.shutDown) shutdowns += 1;
  }
  const avgProfit = profit / NIGHTS;
  const avgCred = credibility / NIGHTS;
  return {
    profit: avgProfit,
    credibility: avgCred,
    shutdown: shutdowns / NIGHTS,
    cancelled: cancels / NIGHTS,
    score: avgProfit + CREDIBILITY_VALUE * avgCred,
  };
};

const money = (n: number): string => `${n < 0 ? '-' : ''}$${Math.abs(Math.round(n)).toLocaleString('en-AU')}`;
const signed = (n: number): string => `${n >= 0 ? '+' : ''}${n.toFixed(1)}`;
const pct = (n: number): string => `${Math.round(n * 100)}%`;
const pad = (s: string, n: number): string => s.padEnd(n);
const lpad = (s: string, n: number): string => s.padStart(n);

const row = (label: string, r: Result, extra = ''): string =>
  `  ${pad(label, 32)}${lpad(money(r.profit), 9)}${lpad(signed(r.credibility), 8)}${lpad(pct(r.shutdown), 8)}${lpad(pct(r.cancelled), 8)}${lpad(money(r.score), 10)}  ${extra}`;
const header = (label: string): string =>
  `  ${pad(label, 32)}${lpad('profit', 9)}${lpad('cred', 8)}${lpad('shut', 8)}${lpad('cancel', 8)}${lpad('score', 10)}`;

// A house playlist: the style alone, no DJ draw and no fee.
const playlist = (style: MusicStyle): Dj => ({
  id: 'playlist',
  name: 'Playlist',
  kind: 'resident',
  bio: '',
  styles: [style.id],
  fee: 0,
  openingDraw: 0,
  draw: 0,
  spendPerHead: 0,
  credibility: 0,
  lateChance: 0,
  cancelChance: 0,
  unlock: { minCredibility: 0, minClubTier: 0 },
});

const bestStyleFor = (scenario: Scenario, dj: Dj): { style: MusicStyle; result: Result } => {
  const favourites = STYLES.filter((s) => dj.styles.includes(s.id));
  const results = favourites.map((style) => ({ style, result: simulate(scenario, style, dj, 0) }));
  return results.reduce((best, r) => (r.result.score > best.result.score ? r : best));
};

Math.random = seeded(SEED);
console.log(`Nightclubbing DJ and style balance: ${NIGHTS} nights per line, random choices at every moment, seed ${SEED}.`);
console.log(`Profit is after the DJ fee. Score = profit + $${CREDIBILITY_VALUE} per credibility point.\n`);

const baseline = simulate({ name: 'baseline', credibility: 10, levels: {} }, null, null, 0);
console.log('Check: no booking, starter club, credibility 10 (the game today)');
console.log(header(''));
console.log(row('No booking', baseline));

const summary: string[] = [];
const styleScores = new Map<string, string[]>();
const guestValues = new Map<string, string[]>();
const cell = (text: string): string => lpad(text, 11);

SCENARIOS.forEach((scenario) => {
  const club = clubNumbers(scenario.levels);
  console.log(`\n=== ${scenario.name} (capacity ${club.capacity}, bar $${club.barSpendPerHead.toFixed(2)} a head) ===`);

  console.log('\nStyles with a playlist (no DJ):');
  console.log(header('style'));
  const styleRows = STYLES.map((style) => ({ style, result: simulate(scenario, style, playlist(style), 0) }));
  styleRows.forEach(({ style, result }) => console.log(row(style.name, result)));
  const bestStyleScore = Math.max(...styleRows.map((r) => r.result.score));
  styleRows.forEach(({ style, result }) => {
    const cells = styleScores.get(style.name) ?? [];
    cells.push(cell(result.score === bestStyleScore ? 'best' : money(result.score - bestStyleScore)));
    styleScores.set(style.name, cells);
  });

  console.log('\nDJs, each in their best favourite style (* = locked at this club):');
  console.log(header('DJ'));
  const djRows = DJS.map((dj) => ({ dj, ...bestStyleFor(scenario, dj) }));
  djRows.forEach(({ dj, style, result }) => {
    const lock = isUnlocked(dj, scenario.credibility, club) ? ' ' : '*';
    console.log(row(`${lock}${dj.name} (${dj.kind === 'resident' ? 'R' : 'G'})`, result, style.name));
  });

  const open = djRows.filter(({ dj }) => isUnlocked(dj, scenario.credibility, club));
  const bestBy = (key: keyof Result) => open.reduce((a, b) => (b.result[key] > a.result[key] ? b : a));
  const bestResident = djRows
    .filter(({ dj }) => dj.kind === 'resident')
    .reduce((a, b) => (b.result.score > a.result.score ? b : a));
  const worthIt = djRows.filter(
    ({ dj, result }) => dj.kind === 'guest' && isUnlocked(dj, scenario.credibility, club) && result.score > bestResident.result.score,
  );
  djRows
    .filter(({ dj }) => dj.kind === 'guest')
    .forEach(({ dj, result }) => {
      const cells = guestValues.get(dj.name) ?? [];
      const lock = isUnlocked(dj, scenario.credibility, club) ? '' : '*';
      cells.push(cell(`${lock}${money(result.score - bestResident.result.score)}`));
      guestValues.set(dj.name, cells);
    });
  const profit = bestBy('profit');
  const cred = bestBy('credibility');
  const score = bestBy('score');
  const bestStyle = styleRows.reduce((a, b) => (b.result.score > a.result.score ? b : a));
  summary.push(
    `${scenario.name}:`,
    `  best style alone: ${bestStyle.style.name}; most profit: ${profit.dj.name} (${profit.style.name}); most credibility: ${cred.dj.name} (${cred.style.name}); best score: ${score.dj.name} (${score.style.name})`,
    `  unlocked guests that beat the best resident (${bestResident.dj.name}, score ${money(bestResident.result.score)}): ${worthIt.length ? worthIt.map((w) => w.dj.name).join(', ') : 'none'}`,
  );
});

console.log('\n=== Resident growth (Laneway Lou, house, growing club) ===');
console.log(header('gigs played'));
const growing = SCENARIOS[1];
const house = STYLES.find((s) => s.id === 'house');
const lou = RESIDENTS[0];
if (growing && house && lou) {
  [0, 5, 10, 20].forEach((gigs) => {
    const n = djAt(lou, gigs);
    console.log(row(`${gigs} gigs (fee ${money(n.fee)})`, simulate(growing, house, lou, gigs)));
  });
}

const tierHeader = `  ${pad('', 24)}${SCENARIOS.map((_, i) => cell(`tier ${i}`)).join('')}`;
console.log('\n=== Style score against the best style at each club size (playlist, no DJ) ===');
console.log(tierHeader);
styleScores.forEach((cells, name) => console.log(`  ${pad(name, 24)}${cells.join('')}`));
console.log('\n=== Guest score minus the best resident\'s score (* = locked there) ===');
console.log(tierHeader);
guestValues.forEach((cells, name) => console.log(`  ${pad(name, 24)}${cells.join('')}`));

console.log('\n=== Summary ===');
summary.forEach((line) => console.log(line));
console.log(`\n${RESIDENTS.length} residents, ${GUESTS.length} guests, ${STYLES.length} styles.`);
