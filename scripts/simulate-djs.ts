// Balance check for DJs. Plays many nights through the real night model in src/game.ts, with a
// random choice at every moment, for each club size and DJ. The music style is sound only, so
// every line plays House.
// Run with: node --import ./scripts/ts-resolve.ts scripts/simulate-djs.ts [nights] [seed]

import { bookNight, clubTier, djAt, isUnlocked, rollArrival } from '../src/booking.ts';
import type { Arrival, ClubNightState } from '../src/booking.ts';
import { DOOR_POLICIES } from '../src/data/doorPolicies.ts';
import type { DoorPolicy } from '../src/data/doorPolicies.ts';
import { DJS, GUESTS, PLAYLIST, RESIDENTS } from '../src/data/djs.ts';
import type { Dj } from '../src/data/djs.ts';
import { STYLES } from '../src/data/styles.ts';
import type { MusicStyle } from '../src/data/styles.ts';
import { UPGRADES, clubNumbers } from '../src/data/upgrades.ts';
import type { ClubNumbers, UpgradeLevels } from '../src/data/upgrades.ts';
import { advance, choose, isOver, startNight } from '../src/game.ts';
import { meetsCheck } from '../src/rpg.ts';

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

const six = (level: number): UpgradeLevels => ({ sound: level, lighting: level, floor: level, bar: level, vip: level, door: level });
const ones = (ids: readonly string[]): UpgradeLevels => Object.fromEntries(ids.map((id) => [id, 1]));
// Cheaper add-ons a growing club buys first, then the rest of the mid-price ones.
const CHEAP = ['courtyard', 'cloakroom', 'water', 'promoters', 'cocktails', 'strobe'];
const MIDPRICE = [...CHEAP, 'rooftop', 'chillout', 'aircon', 'security', 'photographer', 'foodtruck', 'bottles', 'booth', 'mixologist', 'coatcheck', 'fog'];
// Every add-on at its top level except the two that depend on the booking, which have their own tables.
const EVERYTHING: UpgradeLevels = Object.fromEntries(
  UPGRADES.filter((u) => u.id !== 'second-room' && u.id !== 'clubnight').map((u) => [u.id, u.levels.length]),
);

// One club for each tier of the Club tier add-on, with the credibility a player there tends to have.
const SCENARIOS: readonly Scenario[] = [
  { name: 'Bar (tier 0), no add-ons, credibility 25', credibility: 25, levels: {} },
  { name: 'Club (tier 1), main six at 1 and cheap add-ons, credibility 45', credibility: 45, levels: { ...six(1), ...ones(CHEAP), tier: 1 } },
  { name: 'Superclub (tier 2), main six at 2 and most add-ons, credibility 65', credibility: 65, levels: { ...six(2), ...ones(MIDPRICE), tier: 2 } },
  { name: 'Festival stage (tier 3), everything, credibility 80', credibility: 80, levels: EVERYTHING },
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
    // Choices behind a stat check (src/rpg.ts) are skipped: this run has no owner class.
    const open = (night.current?.choices ?? []).flatMap((c, i) => (meetsCheck(c, night.skills) ? [i] : []));
    choose(night, open[Math.floor(Math.random() * open.length)] ?? 0);
    advance(night);
  }
  return { cash: night.stats.cash, credibility: night.stats.credibility, shutDown: night.shutDown };
};

interface Extras {
  secondStyle: MusicStyle | null;
  clubNight: ClubNightState | null;
  door?: DoorPolicy;
}
const NO_EXTRAS: Extras = { secondStyle: null, clubNight: null };

const simulate = (scenario: Scenario, style: MusicStyle | null, dj: Dj | null, gigsPlayed: number, extras: Extras = NO_EXTRAS): Result => {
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
      const arrival: Arrival = rollArrival(dj, scenario.levels, Math.random);
      if (arrival === 'cancelled') cancels += 1;
      const booked = bookNight({
        club: base,
        levels: scenario.levels,
        style,
        dj,
        gigsPlayed,
        arrival,
        secondStyle: extras.secondStyle,
        clubNight: extras.clubNight,
        door: extras.door,
      });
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

const houseStyle = STYLES.find((s) => s.id === 'house');
if (!houseStyle) throw new Error('House style missing');
const house: MusicStyle = houseStyle;

Math.random = seeded(SEED);
console.log(`Nightclubbing DJ balance: ${NIGHTS} nights per line, random choices at every moment, seed ${SEED}.`);
console.log(`Profit is after the DJ fee. Score = profit + $${CREDIBILITY_VALUE} per credibility point.\n`);

const baseline = simulate({ name: 'baseline', credibility: 10, levels: {} }, null, null, 0);
console.log('Check: no booking, starter club, credibility 10 (the game today)');
console.log(header(''));
console.log(row('No booking', baseline));

const summary: string[] = [];
const shutCells: string[] = [];
const guestValues = new Map<string, string[]>();
const cell = (text: string): string => lpad(text, 11);

SCENARIOS.forEach((scenario) => {
  const club = clubNumbers(scenario.levels);
  console.log(`\n=== ${scenario.name} (tier ${clubTier(scenario.levels)}, capacity ${club.capacity}, bar $${club.barSpendPerHead.toFixed(2)} a head) ===`);

  console.log('\nPlaylist (no DJ), then each DJ (* = locked at this club):');
  console.log(header('DJ'));
  const playlist = simulate(scenario, house, PLAYLIST, 0);
  console.log(row(` ${PLAYLIST.name}`, playlist));
  const djRows = DJS.map((dj) => ({ dj, result: simulate(scenario, house, dj, 0) }));
  djRows.forEach(({ dj, result }) => {
    const lock = isUnlocked(dj, scenario.credibility, scenario.levels) ? ' ' : '*';
    console.log(row(`${lock}${dj.name} (${dj.kind === 'resident' ? 'R' : 'G'})`, result));
  });

  const open = djRows.filter(({ dj }) => isUnlocked(dj, scenario.credibility, scenario.levels));
  const worst = Math.max(playlist.shutdown, ...open.map(({ result }) => result.shutdown));
  shutCells.push(cell(`${pct(playlist.shutdown)} / ${pct(worst)}`));
  const bestBy = (key: keyof Result) => open.reduce((a, b) => (b.result[key] > a.result[key] ? b : a));
  const bestResident = djRows
    .filter(({ dj }) => dj.kind === 'resident')
    .reduce((a, b) => (b.result.score > a.result.score ? b : a));
  const worthIt = djRows.filter(
    ({ dj, result }) => dj.kind === 'guest' && isUnlocked(dj, scenario.credibility, scenario.levels) && result.score > bestResident.result.score,
  );
  djRows
    .filter(({ dj }) => dj.kind === 'guest')
    .forEach(({ dj, result }) => {
      const cells = guestValues.get(dj.name) ?? [];
      const lock = isUnlocked(dj, scenario.credibility, scenario.levels) ? '' : '*';
      cells.push(cell(`${lock}${money(result.score - bestResident.result.score)}`));
      guestValues.set(dj.name, cells);
    });
  const profit = bestBy('profit');
  const cred = bestBy('credibility');
  const score = bestBy('score');
  summary.push(
    `${scenario.name}:`,
    `  most profit: ${profit.dj.name}; most credibility: ${cred.dj.name}; best score: ${score.dj.name}`,
    `  unlocked guests that beat the best resident (${bestResident.dj.name}, score ${money(bestResident.result.score)}): ${worthIt.length ? worthIt.map((w) => w.dj.name).join(', ') : 'none'}`,
  );
});

console.log('\n=== Resident growth (Laneway Lou, house, growing club) ===');
console.log(header('gigs played'));
const growing = SCENARIOS[1];
const lou = RESIDENTS[0];
if (growing && lou) {
  [0, 5, 10, 20].forEach((gigs) => {
    const n = djAt(lou, gigs);
    console.log(row(`${gigs} gigs (fee ${money(n.fee)})`, simulate(growing, house, lou, gigs)));
  });
}

const tierHeader = `  ${pad('', 24)}${SCENARIOS.map((_, i) => cell(`tier ${i}`)).join('')}`;
console.log('\n=== Guest score minus the best resident\'s score (* = locked there) ===');
console.log(tierHeader);
guestValues.forEach((cells, name) => console.log(`  ${pad(name, 24)}${cells.join('')}`));

console.log('\n=== Police shutdowns: playlist / riskiest unlocked DJ ===');
console.log(tierHeader);
console.log(`  ${pad('', 24)}${shutCells.join('')}`);

// Second room and club night, at the club where a player can first afford them and at the top.
const extrasAt = [SCENARIOS[2], SCENARIOS[3]].filter((s): s is Scenario => s !== undefined);
extrasAt.forEach((scenario) => {
  const withRoom: Scenario = { ...scenario, levels: { ...scenario.levels, 'second-room': 1 } };
  const withNight: Scenario = { ...scenario, levels: { ...scenario.levels, clubnight: 1 } };
  console.log(`\n=== Second room and club night: ${scenario.name} (playlist) ===`);
  console.log(header('booking'));
  console.log(row('No extras', simulate(scenario, house, PLAYLIST, 0)));
  console.log(row('Second room', simulate(withRoom, house, PLAYLIST, 0)));
  [0, 5, 10].forEach((held) => {
    console.log(row(`Club night, ${held} held`, simulate(withNight, house, PLAYLIST, 0, { secondStyle: null, clubNight: { held } })));
  });
});

// Door policies (src/data/doorPolicies.ts) at every club size, with the playlist playing house, then with a late licence.
const doorStyle = house;
{
  console.log('\n=== Door policies (house, playlist) ===');
  SCENARIOS.forEach((scenario) => {
    console.log(`\n${scenario.name}`);
    console.log(header('door'));
    DOOR_POLICIES.forEach((door) =>
      console.log(row(door.name, simulate(scenario, doorStyle, PLAYLIST, 0, { secondStyle: null, clubNight: null, door }))),
    );
  });
  const lateLicence = SCENARIOS[1];
  if (lateLicence) {
    const withLicence: Scenario = { ...lateLicence, levels: { ...lateLicence.levels, licence: 1, door: Math.max(2, lateLicence.levels.door ?? 0) } };
    console.log(`\n${lateLicence.name}, plus a late licence`);
    console.log(header('door'));
    DOOR_POLICIES.forEach((door) =>
      console.log(row(door.name, simulate(withLicence, doorStyle, PLAYLIST, 0, { secondStyle: null, clubNight: null, door }))),
    );
  }
}

console.log('\n=== Summary ===');
summary.forEach((line) => console.log(line));
console.log(`\n${RESIDENTS.length} residents, ${GUESTS.length} guests.`);
