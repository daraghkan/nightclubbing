// The card game (a test mode beside the main game): every card, night card and location. Every
// number is here; src/cards/engine.ts applies them. Balance check: pnpm simulate-cards

import type { ClassId } from '../data/classes';
import type { IconKey } from '../ui/icons';
import type { Reaction } from '../scene/clubScene';
import type { DecorId } from '../scene/decor';

// What a card, an answer or a round does to tonight's numbers.
export interface Effect {
  crowd?: number;
  vibe?: number;
  trouble?: number;
  cash?: number;
  // Dollars for every guest in the room now.
  cashPerHead?: number;
  credibility?: number;
  // Extra room tonight.
  capacity?: number;
  energy?: number;
  // Guests who leave, as a share of the room (0 to 1).
  crowdShare?: number;
}

export type CardType = 'crew' | 'staff' | 'action' | 'dj' | 'venue';

export interface Card {
  id: string;
  type: CardType;
  name: string;
  // Up to 5 letters, on the card face in the hand.
  short: string;
  text: string;
  icon: IconKey;
  // Energy to play it.
  cost: number;
  // Shop price. 0: never in the shop (starting cards).
  price: number;
  // What it does when played.
  play: Effect;
  // Staff on shift and venue cards on the table: what they do at the end of every round.
  each?: Effect;
  // Staff: paid at every close while the card is in the deck.
  wages?: number;
  // Guest DJs: chance the set starts a round late (the effect lands at the start of the next round).
  late?: number;
  // The shop offers it only from this credibility.
  minCredibility?: number;
  // The club scene shows this add-on while the venue card is on the table.
  upgrade?: string;
  // A starting card of this class.
  classId?: ClassId;
}

const crew = (c: Omit<Card, 'type' | 'price'>): Card => ({ ...c, type: 'crew', price: 0 });

// The seven classes' own cards: two copies go in that class's starting deck.
export const CREW_CARDS: readonly Card[] = [
  crew({ id: 'work-the-phones', classId: 'promoter', name: 'Work the phones', short: 'Phone', text: '+7 guests.', icon: 'phone', cost: 1, play: { crowd: 7 } }),
  crew({ id: 'own-set', classId: 'dj', name: 'Your own set', short: 'Set', text: '+2 vibe and +1 credibility.', icon: 'mic', cost: 1, play: { vibe: 2, credibility: 1 } }),
  crew({ id: 'hard-stare', classId: 'bouncer', name: 'Hard stare', short: 'Stare', text: '−3 trouble.', icon: 'shield', cost: 1, play: { trouble: -3 } }),
  crew({ id: 'pour-fast', classId: 'bartender', name: 'Pour fast', short: 'Pour', text: '+$2 for every guest in the room.', icon: 'shaker', cost: 1, play: { cashPerHead: 2 } }),
  crew({ id: 'card-on-the-bar', classId: 'trustfund', name: 'Card on the bar', short: 'Card', text: '+$90 and +1 vibe. Dad pays.', icon: 'card', cost: 1, play: { cash: 90, vibe: 1 } }),
  crew({ id: 'front-of-floor', classId: 'raver', name: 'Front of the floor', short: 'Front', text: '+2 vibe and +3 guests.', icon: 'heart', cost: 1, play: { vibe: 2, crowd: 3 } }),
  crew({ id: 'story-post', classId: 'influencer', name: 'Story post', short: 'Post', text: '+5 guests and +1 credibility.', icon: 'camera', cost: 1, play: { crowd: 5, credibility: 1 } }),
];

// The starting deck every class gets, before its two class cards.
export const BASIC_CARDS: readonly Card[] = [
  { id: 'open-doors', type: 'action', name: 'Open the doors', short: 'Doors', text: '+5 guests.', icon: 'door', cost: 1, price: 0, play: { crowd: 5 } },
  { id: 'pour-a-round', type: 'action', name: 'Pour a round', short: 'Round', text: '+$1 for every guest in the room.', icon: 'pint', cost: 1, price: 0, play: { cashPerHead: 1 } },
  { id: 'calm-it-down', type: 'action', name: 'Calm it down', short: 'Calm', text: '−2 trouble.', icon: 'cool', cost: 1, price: 0, play: { trouble: -2 } },
];

export const STARTING_DECK: readonly string[] = ['open-doors', 'open-doors', 'open-doors', 'pour-a-round', 'pour-a-round', 'calm-it-down', 'calm-it-down', 'laneway-lou'];

export const STAFF_CARDS: readonly Card[] = [
  {
    id: 'bouncer',
    type: 'staff',
    name: 'Bouncer',
    short: 'Guard',
    text: 'On shift tonight: −1 trouble every round. Fights and drunks are handled free.',
    icon: 'shield',
    cost: 1,
    price: 120,
    play: {},
    each: { trouble: -1 },
    wages: 40,
  },
  {
    id: 'bartender',
    type: 'staff',
    name: 'Bartender',
    short: 'Bar',
    text: 'On shift tonight: +$1 for every guest, every round.',
    icon: 'bar',
    cost: 1,
    price: 140,
    play: {},
    each: { cashPerHead: 1 },
    wages: 50,
  },
  {
    id: 'cleaner',
    type: 'staff',
    name: 'Cleaner',
    short: 'Clean',
    text: 'On shift tonight: the vibe holds instead of dropping at the end of each round. Spills are handled free.',
    icon: 'spill',
    cost: 1,
    price: 90,
    play: {},
    each: { vibe: 1 },
    wages: 30,
  },
  {
    id: 'photographer',
    type: 'staff',
    name: 'Photographer',
    short: 'Photo',
    text: 'On shift tonight: +1 credibility every round.',
    icon: 'camera',
    cost: 1,
    price: 150,
    play: {},
    each: { credibility: 1 },
    wages: 45,
    minCredibility: 4,
  },
  {
    id: 'coat-check',
    type: 'staff',
    name: 'Coat check',
    short: 'Coats',
    text: 'On shift tonight: +$30 every round.',
    icon: 'hanger',
    cost: 0,
    price: 100,
    play: {},
    each: { cash: 30 },
    wages: 25,
  },
];

export const ACTION_CARDS: readonly Card[] = [
  { id: 'guest-list', type: 'action', name: 'Guest list', short: 'List', text: '+9 guests and +1 credibility.', icon: 'ticket', cost: 1, price: 110, play: { crowd: 9, credibility: 1 } },
  {
    id: 'two-for-one',
    type: 'action',
    name: 'Two-for-one drinks',
    short: '2for1',
    text: '+6 guests, +$1 for every guest, +2 trouble.',
    icon: 'cocktail',
    cost: 1,
    price: 120,
    play: { crowd: 6, cashPerHead: 1, trouble: 2 },
  },
  { id: 'free-water', type: 'action', name: 'Free water', short: 'Water', text: '−2 trouble and +1 vibe. Costs no energy.', icon: 'water', cost: 0, price: 90, play: { trouble: -2, vibe: 1 } },
  {
    id: 'open-rooftop',
    type: 'action',
    name: 'Open the rooftop',
    short: 'Roof',
    text: '+20 room tonight, +2 vibe and +4 guests.',
    icon: 'rooftop',
    cost: 2,
    price: 160,
    play: { capacity: 20, vibe: 2, crowd: 4 },
  },
  { id: 'happy-hour', type: 'action', name: 'Happy hour', short: 'Happy', text: '+$3 for every guest, +2 trouble.', icon: 'bottle', cost: 2, price: 150, play: { cashPerHead: 3, trouble: 2 } },
  { id: 'lights-down', type: 'action', name: 'Lights down', short: 'Dim', text: '+3 vibe.', icon: 'bulb', cost: 1, price: 120, play: { vibe: 3 } },
  {
    id: 'flyer-the-tram',
    type: 'action',
    name: 'Flyer the tram stop',
    short: 'Flyer',
    text: '+8 guests.',
    icon: 'megaphone',
    cost: 1,
    price: 100,
    play: { crowd: 8 },
  },
  {
    id: 'second-wind',
    type: 'action',
    name: 'Second wind',
    short: 'Wind',
    text: '+2 energy this round.',
    icon: 'ice',
    cost: 0,
    price: 140,
    play: { energy: 2 },
    minCredibility: 3,
  },
];

// Residents are cheap and reliable; guests (pun names from src/data/djs.ts) are strong and can be late.
export const DJ_CARDS: readonly Card[] = [
  { id: 'laneway-lou', type: 'dj', name: 'Laneway Lou', short: 'Lou', text: 'Resident. +2 vibe.', icon: 'booth', cost: 1, price: 0, play: { vibe: 2 } },
  { id: 'hook-turn', type: 'dj', name: 'Hook Turn', short: 'Hook', text: 'Resident. +1 vibe and +4 guests.', icon: 'booth', cost: 1, price: 90, play: { vibe: 1, crowd: 4 } },
  { id: 'night-tram', type: 'dj', name: 'Night Tram', short: 'Tram', text: 'Resident. +3 vibe.', icon: 'booth', cost: 1, price: 130, play: { vibe: 3 } },
  {
    id: 'five-tet',
    type: 'dj',
    name: 'Five Tet',
    short: '5 Tet',
    text: 'Guest. +4 vibe and +2 credibility. May be late.',
    icon: 'mic',
    cost: 2,
    price: 220,
    play: { vibe: 4, credibility: 2 },
    late: 0.25,
    minCredibility: 3,
  },
  {
    id: 'floating-pints',
    type: 'dj',
    name: 'Floating Pints',
    short: 'Pints',
    text: 'Guest. +3 vibe and +10 guests. May be late.',
    icon: 'mic',
    cost: 2,
    price: 240,
    play: { vibe: 3, crowd: 10 },
    late: 0.25,
    minCredibility: 5,
  },
  {
    id: 'peggy-gouda',
    type: 'dj',
    name: 'Peggy Gouda',
    short: 'Peggy',
    text: 'Guest. +4 vibe and +$2 for every guest. May be late.',
    icon: 'mic',
    cost: 2,
    price: 260,
    play: { vibe: 4, cashPerHead: 2 },
    late: 0.25,
    minCredibility: 8,
  },
  {
    id: 'armin-van-burger',
    type: 'dj',
    name: 'Armin van Burger',
    short: 'Armin',
    text: 'Guest. +3 vibe, +14 guests, +2 trouble. May be late.',
    icon: 'mic',
    cost: 2,
    price: 280,
    play: { vibe: 3, crowd: 14, trouble: 2 },
    late: 0.3,
    minCredibility: 12,
  },
];

// Venue cards go on the table for good once played, one a slot, and leave the deck.
export const VENUE_CARDS: readonly Card[] = [
  { id: 'sound-system', type: 'venue', name: 'Sound system', short: 'Sound', text: 'On the table: +1 vibe every round.', icon: 'sound', cost: 2, price: 260, play: {}, each: { vibe: 1 }, upgrade: 'sound' },
  { id: 'mirror-ball', type: 'venue', name: 'Mirror ball', short: 'Ball', text: 'On the table: +1 vibe every round.', icon: 'ball', cost: 1, price: 280, play: {}, each: { vibe: 1 }, upgrade: 'mirrorball' },
  { id: 'neon-sign', type: 'venue', name: 'Neon sign', short: 'Neon', text: 'On the table: +3 guests every round.', icon: 'neon', cost: 1, price: 200, play: {}, each: { crowd: 3 }, upgrade: 'sign' },
  {
    id: 'light-floor',
    type: 'venue',
    name: 'Light-up dance floor',
    short: 'Floor',
    text: 'On the table: +1 vibe and +2 guests every round.',
    icon: 'tiles',
    cost: 2,
    price: 340,
    play: {},
    each: { vibe: 1, crowd: 2 },
    upgrade: 'ledfloor',
    minCredibility: 4,
  },
  { id: 'vip-area', type: 'venue', name: 'VIP area', short: 'VIP', text: 'On the table: +$50 every round.', icon: 'vip', cost: 2, price: 320, play: {}, each: { cash: 50 }, upgrade: 'vip', minCredibility: 6 },
  { id: 'courtyard', type: 'venue', name: 'Smoking courtyard', short: 'Yard', text: 'On the table: −1 trouble every round.', icon: 'plant', cost: 1, price: 220, play: {}, each: { trouble: -1 }, upgrade: 'courtyard' },
  { id: 'cloakroom', type: 'venue', name: 'Cloakroom', short: 'Cloak', text: 'On the table: +$25 every round.', icon: 'hanger', cost: 1, price: 180, play: {}, each: { cash: 25 }, upgrade: 'cloakroom' },
  { id: 'air-con', type: 'venue', name: 'Air conditioning', short: 'Air', text: 'On the table: +25 room every night.', icon: 'cool', cost: 1, price: 240, play: { capacity: 25 }, each: {}, upgrade: 'aircon' },
];

export const CARDS: readonly Card[] = [...CREW_CARDS, ...BASIC_CARDS, ...STAFF_CARDS, ...ACTION_CARDS, ...DJ_CARDS, ...VENUE_CARDS];

const CARD_MAP: ReadonlyMap<string, Card> = new Map(CARDS.map((c) => [c.id, c]));
export const cardById = (id: string): Card | undefined => CARD_MAP.get(id);

// ---------- The night deck: punters at the door and events ----------

export interface Answer {
  label: string;
  effect: Effect;
  // Energy it takes; free when one of these staff is on shift.
  energy?: number;
  freeWith?: string;
  // A licence strike if trouble is at least this when chosen.
  strikeAt?: number;
}

export interface NightCard {
  id: string;
  kind: 'punter' | 'event';
  name: string;
  text: string;
  // A portrait from src/scene/portraits.ts.
  portrait: string;
  reaction?: Reaction;
  answers: readonly [Answer, Answer];
}

const punter = (id: string, name: string, text: string, portrait: string, letIn: Effect, away: Effect = {}): NightCard => ({
  id,
  kind: 'punter',
  name,
  text,
  portrait,
  answers: [
    { label: 'Let them in', effect: letIn },
    { label: 'Turn them away', effect: away },
  ],
});

export const PUNTERS: readonly NightCard[] = [
  punter('students', 'Uni students', 'A dozen students who pooled for one round. Loud, happy, broke.', 'birthday', { crowd: 10, vibe: 1 }),
  punter('hens', "Hens' party", 'Eight in matching sashes. They will spend, and they will sing.', 'hens', { crowd: 8, cash: 80, trouble: 1 }),
  punter('ravers', 'Ravers', 'Bum bags, glow sticks, here for the music and nothing else.', 'influencer', { crowd: 6, vibe: 2 }),
  punter('suits', 'After-work suits', 'Ties off, company card out.', 'vip-door', { crowd: 5, cash: 120 }),
  punter('locals', 'Locals', 'Live around the corner and came last week too.', 'lost-phone', { crowd: 6, credibility: 1 }, { credibility: -1 }),
  punter('footy-crowd', 'Footy crowd', 'Fresh from the game, still in scarves, already loud.', 'rowdy-regulars', { crowd: 12, cash: 60, trouble: 3 }, { credibility: 1 }),
  punter('industry', 'Industry crowd', 'Bar staff and DJs on their night off. They know a good room.', 'blogger', { crowd: 4, credibility: 2, vibe: 1 }),
  punter('tourists', 'Backpackers', 'Found you on a map. Will tell the hostel.', 'surprise-guest', { crowd: 9, cash: 40 }),
];

const event = (e: NightCard): NightCard => e;

export const EVENTS: readonly NightCard[] = [
  event({
    id: 'fight',
    kind: 'event',
    name: 'Fight on the floor',
    text: 'Two blokes, one spilt drink. It is about to go off.',
    portrait: 'fight',
    reaction: 'fight',
    answers: [
      { label: 'Throw them out', effect: { trouble: -1, crowd: -2 }, energy: 1, freeWith: 'bouncer' },
      { label: 'Let it settle', effect: { trouble: 3 } },
    ],
  }),
  event({
    id: 'drunk',
    kind: 'event',
    name: 'Too drunk at the door',
    text: 'He says he has only had two. He cannot find the door handle.',
    portrait: 'underage',
    answers: [
      { label: 'Send him home', effect: {}, energy: 1, freeWith: 'bouncer' },
      { label: 'Wave him in', effect: { crowd: 1, trouble: 2 } },
    ],
  }),
  event({
    id: 'dealer',
    kind: 'event',
    name: 'Trouble in the toilets',
    text: 'Someone is selling more than chewing gum in the toilets.',
    portrait: 'fire-door',
    answers: [
      { label: 'Clear them out', effect: { vibe: -1 }, energy: 1, freeWith: 'bouncer' },
      { label: 'Look away', effect: { trouble: 4 } },
    ],
  }),
  event({
    id: 'noise',
    kind: 'event',
    name: 'Noise complaint',
    text: 'The neighbours are on the phone again. They want it down now.',
    portrait: 'noise',
    answers: [
      { label: 'Turn it down', effect: { vibe: -2 } },
      { label: 'Keep it loud', effect: { trouble: 2 } },
    ],
  }),
  event({
    id: 'police',
    kind: 'event',
    name: 'Police walk-through',
    text: 'Two officers at the rope. They want a look around.',
    portrait: 'cops-walkthrough',
    reaction: 'police',
    answers: [
      { label: 'Walk them round', effect: { trouble: -2 }, energy: 1 },
      { label: 'Let them look', effect: {}, strikeAt: 7 },
    ],
  }),
  event({
    id: 'power-cut',
    kind: 'event',
    name: 'Power cut',
    text: 'Everything goes dark and quiet. Phone torches come out.',
    portrait: 'power-flicker',
    reaction: 'flicker',
    answers: [
      { label: 'Reset the board', effect: { cash: -40 }, energy: 1 },
      { label: 'Wait it out', effect: { vibe: -2, crowd: -4 } },
    ],
  }),
  event({
    id: 'spill',
    kind: 'event',
    name: 'Spill on the floor',
    text: 'A whole tray of drinks, right in front of the booth.',
    portrait: 'spill',
    answers: [
      { label: 'Mop it now', effect: {}, energy: 1, freeWith: 'cleaner' },
      { label: 'Leave it', effect: { vibe: -1, trouble: 1 } },
    ],
  }),
  event({
    id: 'rival-promo',
    kind: 'event',
    name: 'Rival promo',
    text: 'The club down the street is handing out free entry on your corner.',
    portrait: 'rival-promo',
    answers: [
      { label: 'Match it', effect: { cash: -60 } },
      { label: 'Let them go', effect: { crowd: -6 } },
    ],
  }),
];

export const NIGHT_CARDS: readonly NightCard[] = [...PUNTERS, ...EVENTS];
const NIGHT_MAP: ReadonlyMap<string, NightCard> = new Map(NIGHT_CARDS.map((c) => [c.id, c]));
export const nightCardById = (id: string): NightCard | undefined => NIGHT_MAP.get(id);

// ---------- Locations ----------

export type Building = 'basement' | 'warehouse' | 'old-pub' | 'heritage';

export interface Trend {
  // Every this many nights the area changes.
  every: number;
  rent: number;
  // Extra punters in the night deck.
  traffic: number;
  // Extra noise complaints (new apartments next door).
  neighbours: number;
  note: string;
}

export interface Location {
  id: string;
  name: string;
  area: string;
  blurb: string;
  building: Building;
  decor: DecorId;
  // Venue card slots on the table (block size).
  slots: number;
  // Room for guests.
  capacity: number;
  // Trouble cards in the night deck (area safety: more is less safe).
  trouble: number;
  // Punter cards in the night deck (foot traffic).
  traffic: number;
  // Guests who wander in every round.
  passers: number;
  rent: number;
  // Noise complaint cards.
  neighbours: number;
  // A late licence: an extra round, Last call.
  lateLicence: boolean;
  // Without a late train or tram, part of the crowd leaves at the start of the Late round.
  transport: boolean;
  // Who turns up: punter ids from PUNTERS, picked from in this order of likelihood.
  scene: readonly string[];
  sceneName: string;
  // Rival clubs nearby: more passers-by each, and a rival promo card each.
  rivals: number;
  trend: Trend;
}

export const LOCATIONS: readonly Location[] = [
  {
    id: 'bluestone-lane',
    name: 'Bluestone Lane',
    area: 'City laneway',
    blurb: 'A basement off a city laneway. Packed with people, tight on space, and the rent shows it.',
    building: 'basement',
    decor: 'bunker',
    slots: 2,
    capacity: 70,
    trouble: 2,
    traffic: 5,
    passers: 5,
    rent: 420,
    neighbours: 0,
    lateLicence: true,
    transport: true,
    scene: ['suits', 'tourists', 'hens', 'industry', 'students'],
    sceneName: 'Suits, tourists',
    rivals: 2,
    trend: { every: 4, rent: 30, traffic: 0, neighbours: 0, note: 'City rents creep up.' },
  },
  {
    id: 'rope-works',
    name: 'The Rope Works',
    area: 'Northside warehouses',
    blurb: 'A huge old warehouse in a quiet industrial street. Cheap, rough, and the last tram has gone by midnight.',
    building: 'warehouse',
    decor: 'warehouse',
    slots: 4,
    capacity: 120,
    trouble: 3,
    traffic: 3,
    passers: 3,
    rent: 150,
    neighbours: 0,
    lateLicence: false,
    transport: false,
    scene: ['ravers', 'industry', 'students', 'locals'],
    sceneName: 'Ravers, industry',
    rivals: 0,
    trend: { every: 3, rent: 40, traffic: 1, neighbours: 1, note: 'The area is getting trendy: more people, new apartments, higher rent.' },
  },
  {
    id: 'tin-kettle',
    name: 'The Tin Kettle Hotel',
    area: 'Southside high street',
    blurb: 'An old corner pub on a tram line. Safe and friendly, but the flats upstairs hear everything.',
    building: 'old-pub',
    decor: 'velvet',
    slots: 3,
    capacity: 80,
    trouble: 1,
    traffic: 4,
    passers: 4,
    rent: 240,
    neighbours: 3,
    lateLicence: false,
    transport: true,
    scene: ['locals', 'footy-crowd', 'hens', 'students'],
    sceneName: 'Locals, footy',
    rivals: 1,
    trend: { every: 5, rent: 20, traffic: 0, neighbours: 0, note: 'The street stays the same. Rent edges up.' },
  },
  {
    id: 'esplanade-ballroom',
    name: 'Esplanade Ballroom',
    area: 'Bayside',
    blurb: 'A heritage ballroom by the beach with a late licence. Tourists everywhere, rivals next door, the rent of a palace.',
    building: 'heritage',
    decor: 'deco',
    slots: 3,
    capacity: 100,
    trouble: 2,
    traffic: 5,
    passers: 4,
    rent: 380,
    neighbours: 2,
    lateLicence: true,
    transport: true,
    scene: ['tourists', 'hens', 'suits', 'locals', 'footy-crowd'],
    sceneName: 'Tourists, hens',
    rivals: 3,
    trend: { every: 3, rent: 30, traffic: 0, neighbours: 0, note: 'Summer is coming: the landlord puts the rent up.' },
  },
  {
    id: 'wharf-shed',
    name: 'Shed 9',
    area: 'Westside docks',
    blurb: 'A cargo shed on the docks. Lots of room, no neighbours, a late licence, and almost nobody walks past. Yet.',
    building: 'warehouse',
    decor: 'neon',
    slots: 4,
    capacity: 110,
    trouble: 1,
    traffic: 2,
    passers: 2,
    rent: 170,
    neighbours: 0,
    lateLicence: true,
    transport: false,
    scene: ['ravers', 'suits', 'students', 'industry'],
    sceneName: 'Ravers, suits',
    rivals: 0,
    trend: { every: 2, rent: 30, traffic: 1, neighbours: 0, note: 'Word is out about the docks: more people come, and the rent rises.' },
  },
];

export const locationById = (id: string): Location | undefined => LOCATIONS.find((l) => l.id === id);

export const BUILDING_NAMES: Readonly<Record<Building, string>> = {
  basement: 'Basement',
  warehouse: 'Warehouse',
  'old-pub': 'Old pub',
  heritage: 'Heritage hall',
};

// What each building adds: a basement holds the sound, an old pub sells more at the bar, a
// heritage hall earns credibility but the council watches it, a warehouse is cold until full.
export const BUILDING_TRAITS: Readonly<Record<Building, { text: string; startVibe: number; spend: number; credibility: number; startTrouble: number }>> = {
  basement: { text: 'Starts each night with +1 vibe.', startVibe: 1, spend: 0, credibility: 0, startTrouble: 0 },
  warehouse: { text: 'Lots of room, but nights start cold: −1 vibe.', startVibe: -1, spend: 0, credibility: 0, startTrouble: 0 },
  'old-pub': { text: 'Locals know the bar: +$1 a guest every round.', startVibe: 0, spend: 1, credibility: 0, startTrouble: 0 },
  heritage: { text: '+1 credibility a night. The council watches: an extra police walk-through.', startVibe: 0, spend: 0, credibility: 1, startTrouble: 0 },
};

// ---------- Rules ----------

export const RULES = {
  startCash: 400,
  energy: 3,
  handSize: 5,
  // Night cards flipped at the start of each round.
  doorPerRound: 2,
  // Trouble at this level brings a police raid: the night ends and the club gets a strike.
  troubleMax: 10,
  strikesToClose: 3,
  cleanNights: 4,
  vibeMax: 10,
  // Each guest spends this every round, plus spendPerVibe for each point of vibe.
  spendBase: 1.5,
  spendPerVibe: 0.25,
  // A point of trouble at the end of each round for every this many guests.
  guestsPerTrouble: 40,
  // The floor cools by this much at the end of each round.
  vibeDrop: 1,
  // Without transport, this share of the crowd leaves to catch the last train.
  lastTrainShare: 0.35,
  // Credibility at closing: one point for every this much vibe.
  vibePerCredibility: 3,
  raidCredibility: -3,
  // Passers-by: +1 for every this much credibility.
  credibilityPerPasser: 15,
  rivalPassers: 1,
  // Shop.
  offers: 5,
  removeCost: 60,
  removeCostStep: 30,
} as const;
