// Pixel art: Copyright (c) 2026 Daragh Kan. All rights reserved. Not covered by the AGPL; see TRADEMARKS.md.
// Who wears what: the seven classes, the staff, and the generated crowd (art bible draft 5,
// section 4). The crowd differs by hair and hat shape first, never puts two neighbours in the same
// hair colour and top colour, never wears a reserved colour (police blue, rival red, DJ teal) as a
// main colour, and holds nothing, a drink or a phone.

import type { ClassId } from '../../data/classes';
import { BASE_IDS } from './body';
import type { Person } from './compose';
import { BOTTOM_IDS, CROWD_PROPS, HAIR_IDS, HAT_IDS, TOP_IDS } from './parts';
import type { PropId } from './parts';
import type { OwnerId } from './ownerLook';
import { CROWD_CLOTH, HAIR_COLOUR_IDS, RESERVED, SHOE_IDS, SKINS } from './ramps';

const look = (parts: Partial<Person>): Person => ({
  base: 'medium',
  skin: 3,
  hair: 'crop',
  hairColour: 'black',
  hat: 'none',
  hatColour: 'black',
  top: 'tee',
  topColour: 'black',
  topColour2: 'white',
  bottom: 'trousers',
  bottomColour: 'black',
  shoes: 'white',
  prop: 'none',
  ...parts,
});

// Classes drawn as a designed owner, recoloured only. A class left out falls back to its generated
// look below; each owner drops in here and in OWNER_DEFS (ownerLook.ts).
export const CLASS_OWNER: Readonly<Partial<Record<ClassId, OwnerId>>> = {
  promoter: 'promoter',
  dj: 'dj',
  bouncer: 'ex-bouncer',
  bartender: 'bartender',
  trustfund: 'trust-fund-kid',
  raver: 'raver',
  influencer: 'influencer',
};

// Each class's signature look; its prop belongs to the player and crew of that class only.
const CLASS_GENERATED: Readonly<Record<ClassId, Person>> = {
  promoter: look({ base: 'slim', skin: 1, hair: 'long', hairColour: 'pink', top: 'jacket', topColour: 'pink', topColour2: 'black', bottomColour: 'black', prop: 'passes' }),
  dj: look({ base: 'medium', skin: 4, hair: 'spiky', hairColour: 'platinum', top: 'jacket', topColour: 'teal', topColour2: 'white', bottomColour: 'charcoal', prop: 'headphones' }),
  bouncer: look({ base: 'stocky', skin: 5, hair: 'buzz', hairColour: 'brown', top: 'highneck', topColour: 'black', topColour2: 'charcoal', bottomColour: 'charcoal', shoes: 'black', prop: 'earpiece' }),
  bartender: look({ base: 'medium', skin: 2, hair: 'curtains', hairColour: 'chestnut', top: 'waistcoat', topColour: 'black', topColour2: 'white', bottomColour: 'black', shoes: 'black', prop: 'bottle' }),
  trustfund: look({ base: 'slim', skin: 5, hair: 'bob', hairColour: 'blonde', top: 'jacket', topColour: 'cream', topColour2: 'black', bottom: 'skirt', bottomColour: 'black', shoes: 'gold', prop: 'card' }),
  raver: look({ base: 'slim', skin: 3, hair: 'buns', hairColour: 'green', top: 'tank', topColour: 'black', bottom: 'shorts', bottomColour: 'white', shoes: 'white', prop: 'glowstick' }),
  influencer: look({ base: 'medium', skin: 4, hair: 'ponytail', hairColour: 'violet', top: 'crop', topColour: 'rose', bottom: 'skirt', bottomColour: 'grey', shoes: 'white', prop: 'selfie' }),
};

export const CLASS_CAST: Readonly<Record<ClassId, Person>> = Object.fromEntries(
  Object.entries(CLASS_GENERATED).map(([id, p]) => {
    const owner = CLASS_OWNER[id as ClassId];
    return [id, owner ? { ...p, owner } : p];
  }),
) as Record<ClassId, Person>;

export const STAFF_CAST = {
  bouncer: look({ base: 'stocky', skin: 1, hair: 'buzz', top: 'jacket', topColour: 'black', topColour2: 'charcoal', shoes: 'black', prop: 'earpiece' }),
  bouncer2: look({ base: 'stocky', skin: 4, hair: 'crop', hairColour: 'brown', top: 'jacket', topColour: 'charcoal', topColour2: 'black', shoes: 'black', prop: 'earpiece' }),
  security: look({ base: 'stocky', skin: 2, hair: 'crop', hat: 'beanie', hatColour: 'black', top: 'jacket', topColour: 'charcoal', topColour2: 'black', shoes: 'black' }),
  bartender: look({ base: 'slim', skin: 3, hair: 'buns', hairColour: 'brown', top: 'waistcoat', topColour: 'black', topColour2: 'white', shoes: 'black' }),
  bartender2: look({ base: 'medium', skin: 1, hair: 'curtains', hairColour: 'black', top: 'waistcoat', topColour: 'black', topColour2: 'white', shoes: 'black' }),
  host: look({ base: 'slim', skin: 5, hair: 'long', hairColour: 'ginger', top: 'tank', topColour: 'plum', bottom: 'skirt', bottomColour: 'black' }),
  // The resident DJ wears the reserved teal.
  dj: look({ base: 'medium', skin: 2, hair: 'quiff', hairColour: 'black', top: 'tee', topColour: 'teal', topColour2: 'cyan', bottomColour: 'khaki', prop: 'headphones' }),
  police: look({ base: 'medium', skin: 3, hair: 'crop', hairColour: 'brown', hat: 'cap', hatColour: 'police', top: 'jacket', topColour: 'police', topColour2: 'white', bottomColour: 'police', shoes: 'black' }),
  rival: look({ base: 'slim', skin: 2, hair: 'quiff', hairColour: 'black', top: 'jacket', topColour: 'rival', topColour2: 'black', bottomColour: 'black', shoes: 'red' }),
  // The VIP guests: dressed up, holding a drink.
  vip1: look({ base: 'slim', skin: 4, hair: 'long', hairColour: 'blonde', top: 'tank', topColour: 'gold', bottom: 'skirt', bottomColour: 'black', shoes: 'gold', prop: 'drink' }),
  vip2: look({ base: 'medium', skin: 0, hair: 'afro', hairColour: 'black', top: 'jacket', topColour: 'black', topColour2: 'gold', bottomColour: 'black', shoes: 'black', prop: 'drink' }),
  cleaner: look({ base: 'medium', skin: 0, hair: 'bob', hairColour: 'grey', hat: 'beanie', hatColour: 'olive', top: 'tee', topColour: 'charcoal', topColour2: 'charcoal', bottomColour: 'khaki', shoes: 'black', prop: 'broom' }),
} as const satisfies Readonly<Record<string, Person>>;

// A small seeded random source, so a crowd is the same every time it is drawn.
export const rng = (seed: number): (() => number) => {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

const pick = <T>(rand: () => number, list: readonly T[]): T => {
  const item = list[Math.floor(rand() * list.length)];
  if (item === undefined) throw new Error('Empty list');
  return item;
};

// Hair and hat together make the silhouette.
const silhouette = (p: Person): string => `${p.hat === 'none' ? p.hair : 'hat'}|${p.hat}`;

export const isNeighbourOk = (a: Person, b: Person): boolean =>
  silhouette(a) !== silhouette(b) && !(a.hairColour === b.hairColour && a.topColour === b.topColour);

export const crowdPerson = (rand: () => number, props: readonly PropId[] = CROWD_PROPS): Person => {
  const topColour = pick(rand, CROWD_CLOTH);
  // The second colour (a tee under a jacket, stripes, a shirt under a waistcoat) stays neutral.
  let topColour2 = pick(rand, ['black', 'white', 'cream', 'grey', 'charcoal'] as const);
  if (topColour2 === topColour) topColour2 = topColour === 'black' ? 'white' : 'black';
  let bottomColour = pick(rand, ['black', 'charcoal', 'khaki', 'brown', 'olive', 'white', 'cream', 'plum', 'tan'] as const);
  if (bottomColour === topColour) bottomColour = topColour === 'black' ? 'charcoal' : 'black';
  return {
    base: pick(rand, BASE_IDS),
    skin: Math.floor(rand() * SKINS.length),
    hair: pick(rand, HAIR_IDS),
    hairColour: pick(rand, HAIR_COLOUR_IDS),
    hat: rand() < 0.2 ? pick(rand, HAT_IDS.filter((h) => h !== 'none')) : 'none',
    hatColour: pick(rand, CROWD_CLOTH),
    top: pick(rand, TOP_IDS),
    topColour,
    topColour2,
    bottom: pick(rand, BOTTOM_IDS),
    bottomColour,
    shoes: pick(rand, SHOE_IDS),
    prop: pick(rand, props),
  };
};

// A crowd in the order it stands, side by side: each person is redrawn until they differ from the
// one before in silhouette and in hair and top colour together.
export const crowd = (count: number, seed: number): Person[] => {
  const rand = rng(seed);
  const people: Person[] = [];
  for (let i = 0; i < count; i += 1) {
    const before = people[i - 1];
    let next = crowdPerson(rand);
    for (let tries = 0; before && !isNeighbourOk(before, next) && tries < 50; tries += 1) next = crowdPerson(rand);
    people.push(next);
  }
  return people;
};

export const usesReserved = (p: Person): boolean => [p.topColour, p.topColour2, p.bottomColour, p.hatColour].some((c) => RESERVED.includes(c));
