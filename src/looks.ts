// A look as plain choices (part ids, ramp ids and a skin position), so it can be saved and edited.
// It is the generated person itself (art bible draft 5, section 4), tagged v: 2. Saves from before
// the owner style are mapped to the nearest new parts and ramps when read.

import type { ClassId } from './data/classes';
import { BASE_IDS } from './scene/cast/body';
import { CLASS_CAST } from './scene/cast/cast';
import type { Person } from './scene/cast/compose';
import { BOTTOM_IDS, HAIR_IDS, HAT_IDS, PROPS, TOP_IDS } from './scene/cast/parts';
import type { BottomId, HairId, HatId, PropId, TopId } from './scene/cast/parts';
import { CLOTH, CROWD_CLOTH, HAIR, HAIR_COLOUR_IDS, SHOES, SHOE_IDS, SKINS } from './scene/cast/ramps';
import type { ClothId, HairColourId, Ramp, ShoeId } from './scene/cast/ramps';

export interface LookSpec extends Person {
  v: 2;
}

// The editor's colour choices. Police blue, rival red and DJ teal are reserved for those roles.
export const CLOTH_CHOICES: readonly ClothId[] = CROWD_CLOTH;
export const HAIR_COLOUR_CHOICES: readonly HairColourId[] = HAIR_COLOUR_IDS;
export const SHOE_CHOICES: readonly ShoeId[] = SHOE_IDS;

export const NAMES = {
  base: { slim: 'Slim', medium: 'Medium', stocky: 'Stocky' },
  hair: {
    buzz: 'Buzz cut',
    crop: 'Crop',
    spiky: 'Spiky',
    quiff: 'Quiff',
    curtains: 'Curtains',
    bob: 'Bob',
    long: 'Long',
    ponytail: 'Ponytail',
    afro: 'Afro',
    buns: 'Space buns',
  },
  hat: { none: 'No hat', beanie: 'Beanie', cap: 'Cap', bucket: 'Bucket hat', trilby: 'Trilby' },
  top: { tee: 'T-shirt', tank: 'Tank top', crop: 'Crop top', stripes: 'Stripes', jacket: 'Jacket', waistcoat: 'Waistcoat', highneck: 'High neck' },
  bottom: { trousers: 'Trousers', shorts: 'Shorts', skirt: 'Skirt' },
} as const satisfies {
  base: Record<Person['base'], string>;
  hair: Record<HairId, string>;
  hat: Record<HatId, string>;
  top: Record<TopId, string>;
  bottom: Record<BottomId, string>;
};

export const classSpec = (id: ClassId): LookSpec => ({ ...CLASS_CAST[id], v: 2 });

// A short stable key for a look, for sprite caches.
export const lookKey = (spec: Person): string => {
  const text = JSON.stringify([spec.base, spec.skin, spec.hair, spec.hairColour, spec.hat, spec.hatColour, spec.top, spec.topColour, spec.topColour2, spec.bottom, spec.bottomColour, spec.shoes, spec.prop]);
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);
  return `p${(h >>> 0).toString(36)}`;
};

const HEX = /^#[0-9a-f]{6}$/i;

const rgb = (hex: string): readonly [number, number, number] => [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];

// The ramp whose base step is closest to an old saved colour.
const nearestRamp = <K extends string>(hex: string, ramps: Readonly<Record<K, Ramp>>, ids: readonly K[], fallback: K): K => {
  if (!HEX.test(hex)) return fallback;
  const [r, g, b] = rgb(hex);
  let best = fallback;
  let bestScore = Number.POSITIVE_INFINITY;
  ids.forEach((id) => {
    const [pr, pg, pb] = rgb(ramps[id][1]);
    const score = (pr - r) ** 2 * 2 + (pg - g) ** 2 * 4 + (pb - b) ** 2 * 3;
    if (score < bestScore) {
      bestScore = score;
      best = id;
    }
  });
  return best;
};

const OLD_BODY: Readonly<Record<string, Person['base']>> = { slim: 'slim', mid: 'medium', broad: 'stocky' };
const OLD_HAIR: Readonly<Record<string, HairId>> = { crop: 'crop', bob: 'bob', afro: 'afro', buns: 'buns', long: 'long', buzz: 'buzz', curtains: 'curtains', braids: 'long' };
const OLD_HAT: Readonly<Record<string, HatId>> = { none: 'none', bucket: 'bucket', police: 'cap', beanie: 'beanie' };
const OLD_TOP: Readonly<Record<string, TopId>> = { tee: 'tee', mesh: 'tank', slip: 'tank', tank: 'tank', crop: 'crop', jacket: 'jacket', shirt: 'tee' };
const OLD_BOTTOM: Readonly<Record<string, BottomId>> = { cargo: 'trousers', trousers: 'trousers', shorts: 'shorts', skirt: 'skirt', dress: 'skirt' };

// A save from before the owner style: map each choice to the nearest new part and ramp. An outer
// layer becomes the top, with the old top showing under it in the second colour.
const fromOld = (v: Record<string, unknown>, fallback: LookSpec): LookSpec => {
  const text = (x: unknown): string => (typeof x === 'string' ? x : '');
  const cloth = (x: unknown, d: ClothId): ClothId => nearestRamp(text(x), CLOTH, CROWD_CLOTH, d);
  const outer = text(v.outer);
  const oldTop = OLD_TOP[text(v.top)] ?? fallback.top;
  const layered = outer === 'bomber' || outer === 'blazer' || outer === 'waistcoat';
  const top: TopId = outer === 'waistcoat' ? 'waistcoat' : layered ? 'jacket' : oldTop;
  const skin = typeof v.skin === 'number' && Number.isInteger(v.skin) ? 5 - v.skin : fallback.skin;
  return {
    ...fallback,
    base: OLD_BODY[text(v.body)] ?? fallback.base,
    skin: skin >= 0 && skin < SKINS.length ? skin : fallback.skin,
    hair: OLD_HAIR[text(v.hair)] ?? fallback.hair,
    hairColour: nearestRamp(text(v.hairColour), HAIR, HAIR_COLOUR_IDS, fallback.hairColour),
    hat: OLD_HAT[text(v.hat)] ?? fallback.hat,
    hatColour: cloth(v.hatColour, fallback.hatColour),
    top,
    topColour: layered ? cloth(v.outerColour, fallback.topColour) : cloth(v.topColour, fallback.topColour),
    topColour2: layered ? cloth(v.topColour, fallback.topColour2) : cloth(v.print, fallback.topColour2),
    bottom: OLD_BOTTOM[text(v.bottom)] ?? fallback.bottom,
    bottomColour: cloth(v.bottomColour, fallback.bottomColour),
    shoes: nearestRamp(text(v.shoeColour), SHOES, SHOE_IDS, fallback.shoes),
    v: 2,
  };
};

// Reads a saved look. Any field that is missing or wrong takes the fallback's value (the class
// look), so an older or damaged save still shows a person.
export const parseSpec = (value: unknown, fallback: LookSpec): LookSpec => {
  if (typeof value !== 'object' || value === null) return fallback;
  const v = value as Record<string, unknown>;
  if (v.v !== 2) return fromOld(v, fallback);
  const pick = <T>(list: readonly T[], x: unknown, d: T): T => (list.includes(x as T) ? (x as T) : d);
  const cloth = (x: unknown, d: ClothId): ClothId => pick(CLOTH_CHOICES, x, d);
  return {
    v: 2,
    base: pick(BASE_IDS, v.base, fallback.base),
    skin: typeof v.skin === 'number' && Number.isInteger(v.skin) && v.skin >= 0 && v.skin < SKINS.length ? v.skin : fallback.skin,
    hair: pick(HAIR_IDS, v.hair, fallback.hair),
    hairColour: pick(HAIR_COLOUR_IDS, v.hairColour, fallback.hairColour),
    hat: pick(HAT_IDS, v.hat, fallback.hat),
    hatColour: cloth(v.hatColour, fallback.hatColour),
    top: pick(TOP_IDS, v.top, fallback.top),
    topColour: cloth(v.topColour, fallback.topColour),
    topColour2: cloth(v.topColour2, fallback.topColour2),
    bottom: pick(BOTTOM_IDS, v.bottom, fallback.bottom),
    bottomColour: cloth(v.bottomColour, fallback.bottomColour),
    shoes: pick(SHOE_IDS, v.shoes, fallback.shoes),
    // The prop comes with the class; a save cannot give a person another class's prop.
    prop: fallback.prop,
  };
};

const any = <T>(items: readonly T[], random: () => number): T => {
  const item = items[Math.floor(random() * items.length)];
  if (item === undefined) throw new Error('Cannot pick from an empty list');
  return item;
};

// A random look that keeps the class's prop.
export const randomSpec = (prop: PropId, random: () => number = Math.random): LookSpec => ({
  v: 2,
  base: any(BASE_IDS, random),
  skin: Math.floor(random() * SKINS.length),
  hair: any(HAIR_IDS, random),
  hairColour: any(HAIR_COLOUR_IDS, random),
  hat: random() < 0.25 ? any(HAT_IDS.filter((h) => h !== 'none'), random) : 'none',
  hatColour: any(CLOTH_CHOICES, random),
  top: any(TOP_IDS, random),
  topColour: any(CLOTH_CHOICES, random),
  topColour2: any(CLOTH_CHOICES, random),
  bottom: any(BOTTOM_IDS, random),
  bottomColour: any(CLOTH_CHOICES, random),
  shoes: any(SHOE_IDS, random),
  prop: prop in PROPS ? prop : 'none',
});
