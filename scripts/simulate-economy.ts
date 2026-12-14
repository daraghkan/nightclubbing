// Balance check for rent and wages. Plays whole runs of nights in a row through the real night model
// (src/game.ts) and the real staff and rent rules (src/staff.ts), from the starting club.
// A careful player picks the choice with the best expected value, sizes the roster to last night's
// crowd, books the playlist or a cheap resident, and buys add-ons only above a rent reserve.
// Run with: pnpm simulate-economy [runs] [nights] [seed]

import { bookNight, rollArrival } from '../src/booking.ts';
import { PLAYLIST, bookableById } from '../src/data/djs.ts';
import type { Dj } from '../src/data/djs.ts';
import { TUNING } from '../src/data/moments.ts';
import type { Choice, Effect } from '../src/data/moments.ts';
import { STYLES } from '../src/data/styles.ts';
import type { MusicStyle } from '../src/data/styles.ts';
import { STARTER_KIT, UPGRADES, clubNumbers, levelOf, missingPrerequisites, nextLevel, upgradeById } from '../src/data/upgrades.ts';
import type { UpgradeLevels } from '../src/data/upgrades.ts';
import { advance, choose, isOver, startNight } from '../src/game.ts';
import type { Night } from '../src/game.ts';
import { NEUTRAL_STATS, chanceFor, meetsCheck } from '../src/rpg.ts';
import { RENT, STAFF, defaultRoster, guardsNeeded, hasStaffFor, rentFor, settleNight, wagesFor, withStaff, workingLevels } from '../src/staff.ts';
import type { Ledger, Roster } from '../src/staff.ts';

const RUNS = Number(process.argv[2] ?? 300);
const NIGHTS = Number(process.argv[3] ?? 60);
const SEED = Number(process.argv[4] ?? 20261214);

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

const house = STYLES.find((s) => s.id === 'house');
if (!house) throw new Error('House style missing');
const style: MusicStyle = house;
const resident = bookableById('laneway-lou');

// careful: best expected choice, roster sized to the crowd, buys above a rent reserve.
// random: random choices, keeps the starting roster, same reserve.
// spender: random choices, and spends every dollar on add-ons with no reserve.
// careful-kit: careful, but buys the looks-only starter kit first, still above the reserve.
// careful-kit-now: careful, but buys the whole starter kit as soon as it can pay, ignoring the reserve.
type Policy = 'careful' | 'random' | 'spender' | 'careful-kit' | 'careful-kit-now';
const isCareful = (policy: Policy): boolean => policy === 'careful' || policy === 'careful-kit' || policy === 'careful-kit-now';

// Expected value of a choice for a careful player: cash, plus credibility and crowd, minus risk that
// weighs more the closer the night is to a shutdown.
const value = (effect: Effect, risk: number): number =>
  (effect.cash ?? 0) + 30 * (effect.credibility ?? 0) + 3 * (effect.crowd ?? 0) - (3 + risk / 8) * (effect.risk ?? 0);

const choiceValue = (choice: Choice, night: Night): number => {
  if ('outcome' in choice) return value(choice.outcome.effect, night.stats.risk) - 40 * Math.abs(choice.outcome.staff?.bar ?? 0);
  const p = chanceFor(choice.gamble, night.skills);
  return p * value(choice.gamble.win.effect, night.stats.risk) + (1 - p) * value(choice.gamble.lose.effect, night.stats.risk);
};

const pickChoice = (night: Night, policy: Policy): number => {
  const choices = night.current?.choices ?? [];
  const open = choices.flatMap((c, i) => (meetsCheck(c, night.skills) && hasStaffFor(c, night.club.staff) ? [i] : []));
  if (!isCareful(policy)) return open[Math.floor(Math.random() * open.length)] ?? 0;
  return open.reduce((best, i) => {
    const a = choices[best];
    const b = choices[i];
    return a && b && choiceValue(b, night) > choiceValue(a, night) ? i : best;
  }, open[0] ?? 0);
};

interface NightResult {
  night: Night;
  fee: number;
}

const playNight = (cash: number, credibility: number, levels: UpgradeLevels, roster: Roster, dj: Dj, policy: Policy): NightResult => {
  const working = workingLevels(levels, roster);
  const arrival = rollArrival(dj, working, Math.random);
  const booked = bookNight({
    club: clubNumbers(working),
    levels: working,
    credibility,
    style,
    dj,
    gigsPlayed: 0,
    arrival,
    secondStyle: null,
    clubNight: null,
  });
  const night = startNight(cash - booked.fee, Math.max(0, credibility + booked.credibilityNow), withStaff(booked.club, roster), NEUTRAL_STATS);
  while (!isOver(night)) {
    choose(night, pickChoice(night, policy));
    advance(night);
  }
  return { night, fee: booked.fee };
};

// A careful roster: enough bar staff and guards for the crowd peak, with a little room.
const rosterFor = (peak: number, roster: Roster): Roster => ({
  ...roster,
  bar: Math.max(STAFF.bar.min, Math.min(STAFF.bar.max, Math.ceil((peak * 0.9) / STAFF.bar.serves))),
  security: Math.max(STAFF.security.min, Math.min(STAFF.security.max, guardsNeeded(peak))),
});

const nonCosmetic = UPGRADES.filter((u) => !u.cosmetic && u.id !== 'second-room' && u.id !== 'clubnight');

// The starter kit's items still to buy, in the order of STARTER_KIT.
const kitLeft = (levels: UpgradeLevels): { id: string; cost: number }[] =>
  STARTER_KIT.flatMap((id) => {
    const u = upgradeById(id);
    const next = u ? nextLevel(u, levels) : null;
    return next ? [{ id, cost: next.cost }] : [];
  });

// Buys the cheapest add-on it can, keeping a reserve for rent and a few nights of wages. With kit,
// the starter kit comes first: with kitReserve as its own reserve.
const shop = (cash: number, levels: UpgradeLevels, reserve: number, kit: boolean, kitReserve: number): { cash: number; levels: UpgradeLevels } => {
  let money = cash;
  let owned = levels;
  if (kit) {
    for (const item of kitLeft(owned)) {
      if (money - item.cost < kitReserve) return { cash: money, levels: owned };
      money -= item.cost;
      owned = { ...owned, [item.id]: 1 };
    }
  }
  for (;;) {
    const options = nonCosmetic
      .flatMap((u) => {
        const next = nextLevel(u, owned);
        return next && missingPrerequisites(u, owned).length === 0 ? [{ u, cost: next.cost }] : [];
      })
      .sort((a, b) => a.cost - b.cost);
    const pick = options[0];
    if (!pick || money - pick.cost < reserve) return { cash: money, levels: owned };
    money -= pick.cost;
    owned = { ...owned, [pick.u.id]: levelOf(owned, pick.u.id) + 1 };
  }
};

interface RunStats {
  cashAt: Map<number, number[]>;
  everOwed: number;
  credibilityHits: number;
  tierAt: Map<number, number[]>;
  firstRentPaid: number;
}

const run = (policy: Policy): RunStats => {
  const stats: RunStats = { cashAt: new Map(), everOwed: 0, credibilityHits: 0, tierAt: new Map(), firstRentPaid: 0 };
  const checkpoints = [7, 14, 30, 60].filter((n) => n <= NIGHTS);
  for (let r = 0; r < RUNS; r += 1) {
    let ledger: Ledger = { cash: TUNING.startingCash, owed: 0, missedRents: 0 };
    let credibility: number = TUNING.startingCredibility;
    let levels: UpgradeLevels = {};
    let roster: Roster = defaultRoster(clubNumbers(levels).capacity);
    let rentDue: number = RENT.cycle;
    let owedEver = false;
    let hits = 0;
    for (let n = 1; n <= NIGHTS; n += 1) {
      const dj = resident && ledger.cash >= resident.fee + 300 ? resident : PLAYLIST;
      const { night } = playNight(ledger.cash, credibility, levels, roster, dj, policy);
      const wages = wagesFor(levels, roster, 0);
      const rent = n === rentDue ? rentFor(levels) : 0;
      const settled = settleNight({ ...ledger, cash: night.stats.cash }, wages, rent);
      if (rent > 0) rentDue += RENT.cycle;
      if (n === RENT.cycle && settled.owed === 0) stats.firstRentPaid += 1;
      ledger = { cash: settled.cash, owed: settled.owed, missedRents: settled.missedRents };
      credibility = Math.max(0, night.stats.credibility - settled.credibilityHit);
      if (settled.owed > 0) owedEver = true;
      if (settled.credibilityHit > 0) hits += 1;
      if (isCareful(policy)) roster = rosterFor(night.crowdPeak, roster);
      const reserve = policy === 'spender' ? 0 : rentFor(levels) + 3 * wagesFor(levels, roster, 0);
      if (ledger.owed === 0) {
        const kit = policy === 'careful-kit' || policy === 'careful-kit-now';
        const bought = shop(ledger.cash, levels, reserve, kit, policy === 'careful-kit-now' ? 0 : reserve);
        ledger = { ...ledger, cash: bought.cash };
        levels = bought.levels;
      }
      if (checkpoints.includes(n)) {
        stats.cashAt.set(n, [...(stats.cashAt.get(n) ?? []), ledger.cash - ledger.owed]);
        stats.tierAt.set(n, [...(stats.tierAt.get(n) ?? []), levelOf(levels, 'tier')]);
      }
    }
    if (owedEver) stats.everOwed += 1;
    stats.credibilityHits += hits;
  }
  return stats;
};

const median = (values: readonly number[]): number => {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)] ?? 0;
};
const money = (n: number): string => `${n < 0 ? '-' : ''}$${Math.abs(Math.round(n)).toLocaleString('en-AU')}`;
const pct = (n: number): string => `${Math.round(n * 100)}%`;

Math.random = seeded(SEED);
console.log(`Nightclubbing economy: ${RUNS} runs of ${NIGHTS} nights from the starting club, seed ${SEED}, house music.`);
console.log(`Rent every ${RENT.cycle} nights. Bar staff $${STAFF.bar.wage}, guards $${STAFF.security.wage} a night.\n`);

const POLICY_NAMES: Readonly<Record<Policy, string>> = {
  careful: 'Careful player',
  random: 'Random choices, starting roster kept',
  spender: 'Random choices, spends every dollar on add-ons',
  'careful-kit': 'Careful player who buys the starter kit first, above the rent reserve',
  'careful-kit-now': 'Careful player who buys the starter kit as soon as cash allows, no reserve',
};

(['careful', 'careful-kit', 'careful-kit-now', 'random', 'spender'] as const).forEach((policy) => {
  const s = run(policy);
  console.log(`=== ${POLICY_NAMES[policy]} ===`);
  console.log(`  First rent paid in full: ${pct(s.firstRentPaid / RUNS)} of runs`);
  console.log(`  Runs that ever owed money: ${pct(s.everOwed / RUNS)}; credibility hits for late rent: ${(s.credibilityHits / RUNS).toFixed(2)} a run`);
  s.cashAt.forEach((values, n) => {
    const tiers = s.tierAt.get(n) ?? [];
    const sorted = [...values].sort((a, b) => a - b);
    console.log(
      `  Night ${String(n).padStart(2)}: cash less owed median ${money(median(values)).padStart(9)}, worst 10% ${money(sorted[Math.floor(sorted.length * 0.1)] ?? 0).padStart(9)}, median club tier ${median(tiers)}`,
    );
  });
  console.log('');
});

// The top club: every add-on, a full roster sized to the room, playlist and a guest.
const EVERYTHING: UpgradeLevels = Object.fromEntries(
  UPGRADES.filter((u) => u.id !== 'second-room' && u.id !== 'clubnight').map((u) => [u.id, u.levels.length]),
);
const topNights = 1000;
// scale: the roster sized to the usual crowd peak times this, or 'start' for the roster a new game starts with.
const top = (label: string, levels: UpgradeLevels, credibility: number, scale: number | 'start', dj: Dj): void => {
  const capacity = clubNumbers(levels).capacity;
  let roster: Roster = defaultRoster(capacity);
  // A first pass finds the usual crowd peak; the roster is then sized to it (scale 1), or under or over.
  const probe = playNight(100000, credibility, levels, roster, dj, 'careful').night.crowdPeak;
  const sized = rosterFor(probe, roster);
  if (scale !== 'start') {
    roster = { ...sized, bar: Math.max(1, Math.round(sized.bar * scale)), security: Math.max(0, Math.round(sized.security * scale)) };
  }
  let takings = 0;
  let other = 0;
  let fees = 0;
  let shut = 0;
  for (let i = 0; i < topNights; i += 1) {
    const { night, fee } = playNight(100000, credibility, levels, roster, dj, 'careful');
    takings += night.takings;
    other += night.stats.cash - 100000 + fee - night.takings;
    fees += fee;
    if (night.shutDown) shut += 1;
  }
  const wages = wagesFor(levels, roster, 2);
  const rentPerNight = rentFor(levels) / RENT.cycle;
  const gross = (takings + other) / topNights;
  const profit = gross - fees / topNights - wages - rentPerNight;
  console.log(
    `  ${label.padEnd(34)} bar ${String(roster.bar).padStart(2)} guards ${String(roster.security).padStart(2)}  gross ${money(gross).padStart(8)}  DJ ${money(fees / topNights).padStart(6)}  wages ${money(wages).padStart(6)}  rent ${money(rentPerNight).padStart(6)}  profit ${money(profit).padStart(8)}  costs ${pct((wages + rentPerNight + fees / topNights) / gross).padStart(4)}  shut ${pct(shut / topNights)}`,
  );
};

console.log(`=== Top club (every add-on, two crew, credibility 80), careful choices, ${topNights} nights a line ===`);
console.log(`  Weekly rent ${money(rentFor(EVERYTHING))}.`);
const guest = bookableById('carl-socks') ?? PLAYLIST;
top('Playlist, roster sized to the crowd', EVERYTHING, 80, 1, PLAYLIST);
top('Playlist, half the staff', EVERYTHING, 80, 0.5, PLAYLIST);
top('Playlist, twice the staff', EVERYTHING, 80, 2, PLAYLIST);
top(`${guest.name}, roster sized to the crowd`, EVERYTHING, 80, 1, guest);
console.log('');
console.log('=== Starting club (no add-ons, credibility 10), playlist, careful choices ===');
top('New game roster', {}, 10, 'start', PLAYLIST);
top('Roster sized to the crowd', {}, 10, 1, PLAYLIST);
top('Half the staff', {}, 10, 0.5, PLAYLIST);
top('Twice the staff', {}, 10, 2, PLAYLIST);
