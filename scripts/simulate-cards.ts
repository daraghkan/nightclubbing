// Balance check for the card game (src/cards/). Plays whole runs through the real rules with a
// simple greedy player: each round it answers night cards and plays the card that helps tonight's
// expected takings most, and between nights buys the dearest card it can afford above a reserve for
// rent and wages. Reports, for each location and class, how runs end and how long nights take.
// Run with: pnpm simulate-cards [runs] [nights] [seed]

import { CLASSES } from '../src/data/classes.ts';
import type { ClassId } from '../src/data/classes.ts';
import { LOCATIONS, RULES, cardById } from '../src/cards/data.ts';
import {
  answerDoor,
  buyCard,
  cannotAnswer,
  cannotPlay,
  closeNight,
  doorCard,
  endRound,
  newRun,
  playCard,
  rentFor,
  seeded,
  spendPerHead,
  startNight,
  wagesFor,
} from '../src/cards/engine.ts';
import type { NightState, Random, Run } from '../src/cards/engine.ts';

const RUNS = Number(process.argv[2] ?? 200);
const NIGHTS = Number(process.argv[3] ?? 20);
const SEED = Number(process.argv[4] ?? 20261217);

// What a night looks like to the player: cash so far plus what the room should earn in the rounds left,
// with trouble near the raid line counted heavily against it.
const value = (night: NightState, run: Run): number => {
  const left = night.rounds.length - night.round;
  const trouble = night.trouble >= RULES.troubleMax - 3 ? (night.trouble - (RULES.troubleMax - 4)) * 220 : night.trouble * 12;
  return night.takings + left * night.crowd * spendPerHead(night, run) * 0.7 + night.credibility * 30 - trouble - (night.strike ? 400 : 0);
};

const clone = <T>(value: T): T => structuredClone(value);

const playNight = (run: Run, random: Random): { run: Run; night: NightState; taps: number } => {
  const night = startNight(run, random);
  let taps = 0;
  while (!night.over) {
    // Play cards first (staff before an answer helps), then answer, then play again with what is left.
    for (let pass = 0; pass < 2; pass += 1) {
      for (;;) {
        let best = -1;
        let bestGain = 0;
        night.hand.forEach((id, i) => {
          if (cannotPlay(night, run, i) !== null) return;
          const tryNight = clone(night);
          const tryRun = clone(run);
          playCard(tryNight, tryRun, i, () => 1);
          const card = cardById(id);
          const lasting = card?.type === 'venue' ? 300 : card?.type === 'staff' ? 25 * (night.rounds.length - night.round) : 0;
          const gain = value(tryNight, tryRun) - value(night, run) + lasting;
          if (gain > bestGain) {
            bestGain = gain;
            best = i;
          }
        });
        if (best < 0) break;
        playCard(night, run, best, random);
        taps += 2;
      }
      while (night.door.length > 0) {
        const card = doorCard(night);
        if (!card) break;
        const scores = card.answers.map((answer, i) => {
          if (cannotAnswer(night, answer) !== null) return Number.NEGATIVE_INFINITY;
          const t = clone(night);
          answerDoor(t, i === 0 ? 0 : 1);
          return value(t, run);
        });
        answerDoor(night, (scores[0] ?? 0) >= (scores[1] ?? 0) ? 0 : 1);
        taps += 1;
      }
    }
    endRound(night, run, random);
    taps += 1;
  }
  return { run: closeNight(run, night), night, taps };
};

const shop = (run: Run): Run => {
  let current = run;
  const reserve = rentFor(current) + wagesFor(current.deck) + 150;
  for (;;) {
    const options = current.offers
      .map((id, i) => ({ card: cardById(id), i }))
      .filter((o) => o.card && o.card.price <= current.cash - reserve - (o.card.wages ?? 0) * 3)
      .filter((o) => o.card?.type !== 'venue' || current.table.length + current.deck.filter((id) => cardById(id)?.type === 'venue').length < 4)
      .sort((a, b) => (b.card?.price ?? 0) - (a.card?.price ?? 0));
    const pick = options[0];
    if (!pick) return current;
    const next = buyCard(current, pick.i);
    if (!next) return current;
    current = next;
  }
};

interface Tally {
  runs: number;
  bankrupt: number[];
  shutDown: number[];
  firstNights: number[];
  raids: number;
  nights: number;
  taps: number;
  rounds: number;
  cashAt10: number[];
  credAt10: number[];
}

const tally = (): Tally => ({ runs: 0, bankrupt: [], shutDown: [], firstNights: [], raids: 0, nights: 0, taps: 0, rounds: 0, cashAt10: [], credAt10: [] });

const results = new Map<string, Tally>();
const byClass = new Map<ClassId, Tally>();
let seed = SEED;

for (const location of LOCATIONS) {
  const t = tally();
  results.set(location.id, t);
  for (let r = 0; r < RUNS; r += 1) {
    const cls = CLASSES[r % CLASSES.length];
    if (!cls) continue;
    const c = byClass.get(cls.id) ?? tally();
    byClass.set(cls.id, c);
    seed += 1;
    const random = seeded(seed);
    let run = newRun(cls.id, location.id, 'house', seed);
    t.runs += 1;
    c.runs += 1;
    for (let n = 0; n < NIGHTS && run.over === null; n += 1) {
      const played = playNight(run, random);
      run = played.run;
      t.nights += 1;
      t.taps += played.taps;
      t.rounds += played.night.rounds.length;
      if (played.night.raided) t.raids += 1;
      if (n < 3) t.firstNights.push(run.last?.takings ?? 0);
      if (run.over === 'bankrupt') {
        t.bankrupt.push(run.nightsPlayed);
        c.bankrupt.push(run.nightsPlayed);
      }
      if (run.over === 'shut-down') {
        t.shutDown.push(run.nightsPlayed);
        c.shutDown.push(run.nightsPlayed);
      }
      if (run.over === null) run = shop(run);
      if (run.nightsPlayed === 10 && run.over === null) {
        t.cashAt10.push(run.cash);
        t.credAt10.push(run.credibility);
      }
    }
  }
}

const pct = (n: number, d: number): string => `${Math.round((100 * n) / Math.max(1, d))}%`;
const avg = (xs: readonly number[]): number => Math.round(xs.reduce((a, b) => a + b, 0) / Math.max(1, xs.length));
const endedBy = (xs: readonly number[], night: number): number => xs.filter((n) => n <= night).length;

console.log(`Card game: ${RUNS} runs a location, up to ${NIGHTS} nights, seed ${SEED}\n`);
console.log('| Location | Rent | Night 1–3 takings | Lost by night 3 | Lost by night 10 | Bankrupt | Shut down | Raids a night | Cash at 10 | Cred at 10 | Taps a night |');
console.log('| :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |');
for (const location of LOCATIONS) {
  const t = results.get(location.id);
  if (!t) continue;
  const lost = [...t.bankrupt, ...t.shutDown];
  console.log(
    `| ${location.name} | $${location.rent} | $${avg(t.firstNights)} | ${pct(endedBy(lost, 3), t.runs)} | ${pct(endedBy(lost, 10), t.runs)} | ${pct(t.bankrupt.length, t.runs)} | ${pct(t.shutDown.length, t.runs)} | ${pct(t.raids, t.nights)} | $${avg(t.cashAt10)} | ${avg(t.credAt10)} | ${Math.round(t.taps / Math.max(1, t.nights))} |`,
  );
}
console.log('\n| Class | Lost by night 10 | Lost in the run |');
console.log('| :--- | ---: | ---: |');
for (const cls of CLASSES) {
  const c = byClass.get(cls.id);
  if (!c) continue;
  const lost = [...c.bankrupt, ...c.shutDown];
  console.log(`| ${cls.name} | ${pct(endedBy(lost, 10), c.runs)} | ${pct(lost.length, c.runs)} |`);
}
