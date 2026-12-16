// The card game's rules, with no screen code: a run (class, location, deck, cash, credibility),
// its nights of rounds, and the shop between nights. Every number comes from src/cards/data.ts.

import type { ClassId } from '../data/classes';
import type { StyleId } from '../data/styles';
import { BUILDING_TRAITS, CARDS, CREW_CARDS, EVENTS, PUNTERS, RULES, STARTING_DECK, cardById, locationById, nightCardById } from './data';
import type { Answer, Card, Effect, Location, NightCard } from './data';

export type Random = () => number;

// A small seeded generator, so a run can be saved and the simulation repeated.
export const seeded = (seed: number): Random => {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

const shuffle = <T>(items: readonly T[], random: Random): T[] => {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    const a = out[i];
    const b = out[j];
    if (a !== undefined && b !== undefined) {
      out[i] = b;
      out[j] = a;
    }
  }
  return out;
};

export type RoundName = 'Doors' | 'Peak' | 'Late' | 'Close' | 'Last call';

export interface Report {
  night: number;
  takings: number;
  wages: number;
  rent: number;
  credibility: number;
  raided: boolean;
  peakCrowd: number;
  trend: string | null;
}

export interface Run {
  v: 1;
  classId: ClassId;
  locationId: string;
  style: StyleId;
  deck: string[];
  // Venue cards on the table, one a slot. They stay from night to night.
  table: string[];
  cash: number;
  credibility: number;
  strikes: number;
  // Nights in a row with no strike; a strike wears off after RULES.cleanNights of them.
  cleanNights: number;
  nightsPlayed: number;
  // The area changing over time.
  rentRise: number;
  trafficRise: number;
  neighboursRise: number;
  removeCost: number;
  offers: string[];
  // The shop offers only the cards it has not sold or been refreshed past.
  seed: number;
  over: 'bankrupt' | 'shut-down' | null;
  last: Report | null;
  bestTakings: number;
}

export interface NightState {
  rounds: RoundName[];
  round: number;
  energy: number;
  crowd: number;
  capacity: number;
  vibe: number;
  trouble: number;
  takings: number;
  credibility: number;
  peakCrowd: number;
  draw: string[];
  hand: string[];
  discard: string[];
  // Staff played tonight: they work every round until closing.
  onShift: string[];
  nightDeck: string[];
  // Night cards waiting for an answer this round; the first is on show.
  door: string[];
  // Guest DJs running late: what they do when they arrive next round.
  late: { id: string; effect: Effect }[];
  // What just happened, newest first, a few lines.
  log: string[];
  raided: boolean;
  over: boolean;
  strike: boolean;
}

export const locationOf = (run: Run): Location => {
  const location = locationById(run.locationId);
  if (!location) throw new Error(`Unknown location ${run.locationId}`);
  return location;
};

export const rentFor = (run: Run): number => locationOf(run).rent + run.rentRise;

export const wagesFor = (deck: readonly string[]): number => deck.reduce((sum, id) => sum + (cardById(id)?.wages ?? 0), 0);

export const startingDeck = (classId: ClassId): string[] => {
  const own = CREW_CARDS.find((c) => c.classId === classId);
  return own ? [...STARTING_DECK, own.id, own.id] : [...STARTING_DECK];
};

export const newRun = (classId: ClassId, locationId: string, style: StyleId, seed: number): Run => {
  const run: Run = {
    v: 1,
    classId,
    locationId,
    style,
    deck: startingDeck(classId),
    table: [],
    cash: RULES.startCash,
    credibility: 0,
    strikes: 0,
    cleanNights: 0,
    nightsPlayed: 0,
    rentRise: 0,
    trafficRise: 0,
    neighboursRise: 0,
    removeCost: RULES.removeCost,
    offers: [],
    seed,
    over: null,
    last: null,
    bestTakings: 0,
  };
  return { ...run, offers: rollOffers(run, seeded(seed)) };
};

// ---------- The night ----------

const roundsFor = (location: Location): RoundName[] =>
  location.lateLicence ? ['Doors', 'Peak', 'Late', 'Close', 'Last call'] : ['Doors', 'Peak', 'Late', 'Close'];

// Built fresh every night from the location: punters from its scene, trouble, neighbours and rivals.
export const buildNightDeck = (run: Run, random: Random): string[] => {
  const location = locationOf(run);
  const punters = Array.from({ length: location.traffic + run.trafficRise }, () => {
    // The first punters in the scene list turn up most.
    const index = Math.floor(random() * random() * location.scene.length);
    return location.scene[index] ?? 'locals';
  });
  const troubleIds = ['fight', 'drunk', 'dealer'];
  const trouble = Array.from({ length: location.trouble }, (_, i) => troubleIds[i % troubleIds.length] ?? 'fight');
  const noise = Array.from({ length: location.neighbours + run.neighboursRise }, () => 'noise');
  const rivals = Array.from({ length: Math.min(2, location.rivals) }, () => 'rival-promo');
  const police = location.building === 'heritage' ? ['police', 'police'] : ['police'];
  return shuffle([...punters, ...trouble, ...noise, ...rivals, ...police, 'power-cut', 'spill'], random);
};

const clamp = (value: number, min: number, max: number): number => Math.max(min, Math.min(max, value));

const say = (night: NightState, line: string): void => {
  night.log = [line, ...night.log].slice(0, 3);
};

// Applies an effect to tonight's numbers.
export const applyEffect = (night: NightState, effect: Effect): void => {
  if (effect.capacity) night.capacity += effect.capacity;
  if (effect.crowdShare) night.crowd = Math.round(night.crowd * (1 - effect.crowdShare));
  if (effect.crowd) night.crowd = clamp(night.crowd + effect.crowd, 0, night.capacity);
  if (effect.vibe) night.vibe = clamp(night.vibe + effect.vibe, 0, RULES.vibeMax);
  if (effect.trouble) night.trouble = clamp(night.trouble + effect.trouble, 0, RULES.troubleMax);
  if (effect.cash) night.takings += effect.cash;
  if (effect.cashPerHead) night.takings += Math.round(effect.cashPerHead * night.crowd);
  if (effect.credibility) night.credibility += effect.credibility;
  if (effect.energy) night.energy += effect.energy;
  night.peakCrowd = Math.max(night.peakCrowd, night.crowd);
};

const drawCards = (night: NightState, count: number, random: Random): void => {
  for (let i = 0; i < count; i += 1) {
    if (night.draw.length === 0) {
      if (night.discard.length === 0) return;
      night.draw = shuffle(night.discard, random);
      night.discard = [];
    }
    const next = night.draw.shift();
    if (next !== undefined) night.hand.push(next);
  }
};

const startRound = (night: NightState, run: Run, random: Random): void => {
  const location = locationOf(run);
  night.energy = RULES.energy;
  const name = night.rounds[night.round];
  if (name === 'Late' && !location.transport && night.crowd > 0) {
    const before = night.crowd;
    applyEffect(night, { crowdShare: RULES.lastTrainShare });
    say(night, `No late trains here: ${before - night.crowd} guests leave for the last one.`);
  }
  for (const set of night.late) {
    applyEffect(night, set.effect);
    say(night, `${cardById(set.id)?.name ?? 'The DJ'} finally arrives and plays.`);
  }
  night.late = [];
  drawCards(night, RULES.handSize - night.hand.length, random);
  night.door = night.nightDeck.splice(0, RULES.doorPerRound);
};

export const startNight = (run: Run, random: Random): NightState => {
  const location = locationOf(run);
  const trait = BUILDING_TRAITS[location.building];
  const capacity = location.capacity + run.table.reduce((sum, id) => sum + (cardById(id)?.play.capacity ?? 0), 0);
  const night: NightState = {
    rounds: roundsFor(location),
    round: 0,
    energy: RULES.energy,
    crowd: 0,
    capacity,
    vibe: Math.max(0, 2 + trait.startVibe),
    trouble: trait.startTrouble,
    takings: 0,
    credibility: 0,
    peakCrowd: 0,
    draw: shuffle(run.deck, random),
    hand: [],
    discard: [],
    onShift: [],
    nightDeck: buildNightDeck(run, random),
    door: [],
    late: [],
    log: [],
    raided: false,
    over: false,
    strike: false,
  };
  startRound(night, run, random);
  return night;
};

export const roundName = (night: NightState): RoundName => night.rounds[night.round] ?? 'Close';

// Why a card in the hand cannot be played now, or null when it can.
export const cannotPlay = (night: NightState, run: Run, index: number): string | null => {
  const card = cardById(night.hand[index] ?? '');
  if (!card) return 'No card';
  if (night.over) return 'The night is over';
  if (card.cost > night.energy) return `Needs ${card.cost} energy`;
  if (card.type === 'venue' && run.table.length >= locationOf(run).slots) return 'The table is full';
  return null;
};

export interface Played {
  card: Card;
  late: boolean;
}

// Plays a card from the hand. Venue cards go on the run's table for good (the caller saves the run).
export const playCard = (night: NightState, run: Run, index: number, random: Random): Played | null => {
  if (cannotPlay(night, run, index) !== null) return null;
  const id = night.hand[index];
  const card = cardById(id ?? '');
  if (!card || id === undefined) return null;
  night.hand.splice(index, 1);
  night.energy -= card.cost;
  if (card.type === 'venue') {
    run.table.push(id);
    run.deck.splice(run.deck.indexOf(id), 1);
    applyEffect(night, card.play);
    say(night, `${card.name} is in. It stays for good.`);
    return { card, late: false };
  }
  if (card.type === 'staff') {
    night.onShift.push(id);
    night.discard.push(id);
    say(night, `${card.name} is on shift.`);
    return { card, late: false };
  }
  night.discard.push(id);
  if (card.late !== undefined && random() < card.late && night.round < night.rounds.length - 1) {
    night.late.push({ id, effect: card.play });
    say(night, `${card.name} is running late. Next round.`);
    return { card, late: true };
  }
  applyEffect(night, card.play);
  say(night, `${card.name}: ${card.text.replace(/ May be late\.$/, '')}`);
  return { card, late: false };
};

export const doorCard = (night: NightState): NightCard | null => nightCardById(night.door[0] ?? '') ?? null;

// The energy an answer takes tonight: free when the right staff is on shift.
export const answerEnergy = (night: NightState, answer: Answer): number =>
  answer.freeWith !== undefined && night.onShift.includes(answer.freeWith) ? 0 : (answer.energy ?? 0);

export const cannotAnswer = (night: NightState, answer: Answer): string | null => {
  const energy = answerEnergy(night, answer);
  return energy > night.energy ? `Needs ${energy} energy` : null;
};

// Answers the night card on show.
export const answerDoor = (night: NightState, choice: 0 | 1): boolean => {
  const card = doorCard(night);
  if (!card) return false;
  const answer = card.answers[choice];
  if (cannotAnswer(night, answer) !== null) return false;
  night.energy -= answerEnergy(night, answer);
  night.door.shift();
  applyEffect(night, answer.effect);
  if (answer.strikeAt !== undefined && night.trouble >= answer.strikeAt) {
    night.strike = true;
    say(night, 'The police write you up. A strike on your licence.');
  } else {
    say(night, `${card.name}: ${answer.label.toLowerCase()}.`);
  }
  return true;
};

// Guests spend every round: more with a better vibe.
export const spendPerHead = (night: NightState, run: Run): number =>
  RULES.spendBase + RULES.spendPerVibe * night.vibe + BUILDING_TRAITS[locationOf(run).building].spend;

export const passersFor = (run: Run): number => {
  const location = locationOf(run);
  return location.passers + location.rivals * RULES.rivalPassers + Math.floor(run.credibility / RULES.credibilityPerPasser);
};

// Ends the round: staff and the table work, passers-by come in, guests spend, the crowd stirs up
// trouble and the floor cools. Answer every night card first.
export const endRound = (night: NightState, run: Run, random: Random): boolean => {
  if (night.door.length > 0 || night.over) return false;
  for (const id of night.onShift) applyEffect(night, cardById(id)?.each ?? {});
  for (const id of run.table) applyEffect(night, cardById(id)?.each ?? {});
  applyEffect(night, { crowd: passersFor(run) });
  const takings = Math.round(night.crowd * spendPerHead(night, run));
  night.takings += takings;
  const trouble = Math.floor(night.crowd / RULES.guestsPerTrouble);
  applyEffect(night, { trouble, vibe: -RULES.vibeDrop });
  say(night, `${roundName(night)} done: ${night.crowd} guests spent $${takings}.`);
  night.discard.push(...night.hand);
  night.hand = [];
  if (night.trouble >= RULES.troubleMax) {
    night.raided = true;
    night.over = true;
    say(night, 'Trouble boils over. The police shut the night down.');
    return true;
  }
  night.round += 1;
  if (night.round >= night.rounds.length) {
    night.over = true;
    return true;
  }
  startRound(night, run, random);
  return true;
};

// ---------- Closing ----------

// Pays out, takes rent and wages, moves the area along, and ends the run if the club cannot pay or
// has lost its licence. Returns the run after tonight.
export const closeNight = (run: Run, night: NightState): Run => {
  const location = locationOf(run);
  const trait = BUILDING_TRAITS[location.building];
  const takings = night.raided ? Math.round(night.takings / 2) : night.takings;
  const wages = wagesFor(run.deck);
  const rent = rentFor(run);
  const credibility =
    night.credibility + (night.raided ? RULES.raidCredibility : Math.floor(night.vibe / RULES.vibePerCredibility) + trait.credibility);
  const newStrikes = (night.raided ? 1 : 0) + (night.strike ? 1 : 0);
  const clean = newStrikes > 0 ? 0 : run.cleanNights + 1;
  const wearsOff = run.strikes > 0 && clean >= RULES.cleanNights;
  const strikes = run.strikes + newStrikes - (wearsOff ? 1 : 0);
  const nightsPlayed = run.nightsPlayed + 1;
  const changes = nightsPlayed % location.trend.every === 0;
  const cash = run.cash + takings - wages - rent;
  const over = strikes >= RULES.strikesToClose ? 'shut-down' : cash < 0 ? 'bankrupt' : null;
  const next: Run = {
    ...run,
    cash,
    credibility: Math.max(0, run.credibility + credibility),
    strikes,
    cleanNights: wearsOff ? 0 : clean,
    nightsPlayed,
    rentRise: run.rentRise + (changes ? location.trend.rent : 0),
    trafficRise: run.trafficRise + (changes ? location.trend.traffic : 0),
    neighboursRise: run.neighboursRise + (changes ? location.trend.neighbours : 0),
    seed: (run.seed * 1103515245 + 12345) >>> 0,
    over,
    bestTakings: Math.max(run.bestTakings, takings),
    last: { night: nightsPlayed, takings, wages, rent, credibility, raided: night.raided, peakCrowd: night.peakCrowd, trend: changes ? location.trend.note : null },
  };
  return { ...next, offers: rollOffers(next, seeded(next.seed)) };
};

// ---------- The shop ----------

const SHOP_POOL: readonly Card[] = CARDS.filter((c) => c.price > 0);

export const unlocked = (card: Card, credibility: number): boolean => (card.minCredibility ?? 0) <= credibility;

// Five cards the player can buy tonight: at least one staff and one venue when there are any.
export const rollOffers = (run: Run, random: Random): string[] => {
  const open = SHOP_POOL.filter((c) => unlocked(c, run.credibility));
  const pick = (cards: readonly Card[]): Card | undefined => cards[Math.floor(random() * cards.length)];
  const chosen: string[] = [];
  const staff = pick(open.filter((c) => c.type === 'staff'));
  const venue = pick(open.filter((c) => c.type === 'venue' && !run.table.includes(c.id)));
  if (staff) chosen.push(staff.id);
  if (venue) chosen.push(venue.id);
  for (const card of shuffle(open, random)) {
    if (chosen.length >= RULES.offers) break;
    if (!chosen.includes(card.id)) chosen.push(card.id);
  }
  return shuffle(chosen, random);
};

export const buyCard = (run: Run, index: number): Run | null => {
  const id = run.offers[index];
  const card = cardById(id ?? '');
  if (!card || id === undefined || card.price > run.cash) return null;
  return { ...run, cash: run.cash - card.price, deck: [...run.deck, id], offers: run.offers.filter((_, i) => i !== index) };
};

export const removeCard = (run: Run, index: number): Run | null => {
  if (run.removeCost > run.cash || run.deck.length <= 5 || index < 0 || index >= run.deck.length) return null;
  return {
    ...run,
    cash: run.cash - run.removeCost,
    removeCost: run.removeCost + RULES.removeCostStep,
    deck: run.deck.filter((_, i) => i !== index),
  };
};

// Takes a venue off the table, freeing its slot. It goes back in the deck.
export const clearSlot = (run: Run, index: number): Run => {
  const id = run.table[index];
  return id === undefined ? run : { ...run, table: run.table.filter((_, i) => i !== index), deck: [...run.deck, id] };
};

export const NIGHT_CARD_COUNT = PUNTERS.length + EVENTS.length;
