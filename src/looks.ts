// A look as plain choices (option keys, list positions and base colours), so it can be saved and
// edited. toLook turns it into the scene's Look, working out each colour ramp from its base colour.

import type { ClassId } from './data/classes';
import { CLASS_LOOKS } from './scene/people';
import {
  BODIES,
  BOTTOMS,
  CLOTH,
  EYE_COLOURS,
  FOOTWEAR,
  HAIR_COLOURS,
  HAIR_STYLES,
  HAT_STYLES,
  PRINT_COLOURS,
  SKIN_TONES,
  TOPS,
  ramp,
} from './scene/sprites';
import type { Body, Bottom, Footwear, HairStyle, Hat, Look, Outer, Top } from './scene/sprites';

// The editor offers a waistcoat as a fourth outer layer; the scene draws it as Look.vest.
export type OuterChoice = Outer | 'waistcoat';
export const OUTER_CHOICES: readonly OuterChoice[] = ['none', 'bomber', 'blazer', 'waistcoat'];

export interface LookSpec {
  body: Body;
  // Positions in SKIN_TONES and EYE_COLOURS.
  skin: number;
  eyes: number;
  hair: HairStyle;
  hairColour: string;
  hat: Hat;
  hatColour: string;
  top: Top;
  topColour: string;
  bottom: Bottom;
  bottomColour: string;
  outer: OuterChoice;
  outerColour: string;
  footwear: Footwear;
  shoeColour: string;
  // Chest print colour on a tee or crop top, or null for none.
  print: string | null;
  sunglasses: boolean;
  earrings: boolean;
  chain: boolean;
  harness: boolean;
  belt: boolean;
}

// Colours offered in the editor, as base colours. A ramp's base is its fourth step.
export const HAIR_SWATCHES: readonly string[] = HAIR_COLOURS.map((r) => r[3]);
export const CLOTH_SWATCHES: readonly string[] = (
  ['black', 'charcoal', 'white', 'silver', 'khaki', 'olive', 'denim', 'police', 'purple', 'pink', 'red', 'orange', 'gold', 'champagne', 'lime', 'cyan'] as const
).map((k) => CLOTH[k][3]);
export const PRINT_SWATCHES: readonly string[] = PRINT_COLOURS;

export const NAMES = {
  body: { slim: 'Slim', mid: 'Medium', broad: 'Broad' },
  hair: { crop: 'Crop', bob: 'Bob', afro: 'Afro', buns: 'Space buns', long: 'Long', buzz: 'Buzz cut', curtains: 'Curtains', braids: 'Braids' },
  hat: { none: 'No hat', bucket: 'Bucket hat', police: 'Peaked cap', beanie: 'Beanie' },
  top: { tee: 'T-shirt', mesh: 'Mesh top', slip: 'Slip top', tank: 'Tank top', crop: 'Crop top', jacket: 'Track jacket', shirt: 'Shirt' },
  bottom: { cargo: 'Cargo pants', trousers: 'Trousers', shorts: 'Shorts', skirt: 'Skirt', dress: 'Slip dress' },
  outer: { none: 'None', bomber: 'Bomber', blazer: 'Blazer', waistcoat: 'Waistcoat' },
  footwear: { trainer: 'Trainers', boot: 'Boots' },
} as const satisfies {
  body: Record<Body, string>;
  hair: Record<HairStyle, string>;
  hat: Record<Hat, string>;
  top: Record<Top, string>;
  bottom: Record<Bottom, string>;
  outer: Record<OuterChoice, string>;
  footwear: Record<Footwear, string>;
};

const HEX = /^#[0-9a-f]{6}$/i;

// A short stable hash of the spec, so each different look gets its own sprite cache key.
const keyFor = (spec: LookSpec): string => {
  const text = JSON.stringify(spec);
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);
  return `p${(h >>> 0).toString(36)}`;
};

export const toLook = (spec: LookSpec): Look => ({
  key: keyFor(spec),
  body: spec.body,
  skin: SKIN_TONES[spec.skin] ?? SKIN_TONES[0] ?? CLOTH.white,
  eyes: EYE_COLOURS[spec.eyes] ?? EYE_COLOURS[0] ?? '#3a2418',
  hair: spec.hair,
  hairColour: ramp(spec.hairColour),
  hat: spec.hat,
  hatColour: ramp(spec.hatColour),
  top: spec.top,
  topColour: ramp(spec.topColour),
  bottom: spec.bottom,
  bottomColour: ramp(spec.bottomColour),
  shoes: ramp(spec.shoeColour),
  footwear: spec.footwear,
  outer: spec.outer === 'waistcoat' ? 'none' : spec.outer,
  outerColour: ramp(spec.outerColour),
  harness: spec.harness,
  vest: spec.outer === 'waistcoat',
  sunglasses: spec.sunglasses,
  print: spec.print,
  chain: spec.chain,
  earrings: spec.earrings,
  belt: spec.belt,
});

export const specFromLook = (look: Look): LookSpec => ({
  body: look.body,
  skin: Math.max(0, SKIN_TONES.indexOf(look.skin)),
  eyes: Math.max(0, EYE_COLOURS.indexOf(look.eyes)),
  hair: look.hair,
  hairColour: look.hairColour[3],
  hat: look.hat,
  hatColour: look.hatColour[3],
  top: look.top,
  topColour: look.topColour[3],
  bottom: look.bottom,
  bottomColour: look.bottomColour[3],
  outer: look.vest ? 'waistcoat' : look.outer,
  outerColour: look.outerColour[3],
  footwear: look.footwear,
  shoeColour: look.shoes[3],
  print: look.print,
  sunglasses: look.sunglasses,
  earrings: look.earrings,
  chain: look.chain,
  harness: look.harness,
  belt: look.belt,
});

export const classSpec = (id: ClassId): LookSpec => specFromLook(CLASS_LOOKS[id]);

export const classLook = (id: ClassId): Look => CLASS_LOOKS[id];

// Reads a saved spec. Any field that is missing or wrong takes the class look's value, so an
// older or damaged save still shows a person.
export const parseSpec = (value: unknown, fallback: LookSpec): LookSpec => {
  if (typeof value !== 'object' || value === null) return fallback;
  const v = value as Record<string, unknown>;
  const pick = <T>(list: readonly T[], x: unknown, d: T): T => (list.includes(x as T) ? (x as T) : d);
  const index = (length: number, x: unknown, d: number): number =>
    typeof x === 'number' && Number.isInteger(x) && x >= 0 && x < length ? x : d;
  const colour = (x: unknown, d: string): string => (typeof x === 'string' && HEX.test(x) ? x : d);
  const flag = (x: unknown, d: boolean): boolean => (typeof x === 'boolean' ? x : d);
  return {
    body: pick(BODIES, v.body, fallback.body),
    skin: index(SKIN_TONES.length, v.skin, fallback.skin),
    eyes: index(EYE_COLOURS.length, v.eyes, fallback.eyes),
    hair: pick(HAIR_STYLES, v.hair, fallback.hair),
    hairColour: colour(v.hairColour, fallback.hairColour),
    hat: pick(HAT_STYLES, v.hat, fallback.hat),
    hatColour: colour(v.hatColour, fallback.hatColour),
    top: pick(TOPS, v.top, fallback.top),
    topColour: colour(v.topColour, fallback.topColour),
    bottom: pick(BOTTOMS, v.bottom, fallback.bottom),
    bottomColour: colour(v.bottomColour, fallback.bottomColour),
    outer: pick(OUTER_CHOICES, v.outer, fallback.outer),
    outerColour: colour(v.outerColour, fallback.outerColour),
    footwear: pick(FOOTWEAR, v.footwear, fallback.footwear),
    shoeColour: colour(v.shoeColour, fallback.shoeColour),
    print: v.print === null ? null : v.print === undefined ? fallback.print : colour(v.print, fallback.print ?? PRINT_SWATCHES[0] ?? '#ffffff'),
    sunglasses: flag(v.sunglasses, fallback.sunglasses),
    earrings: flag(v.earrings, fallback.earrings),
    chain: flag(v.chain, fallback.chain),
    harness: flag(v.harness, fallback.harness),
    belt: flag(v.belt, fallback.belt),
  };
};

const any = <T>(items: readonly T[], random: () => number): T => {
  const item = items[Math.floor(random() * items.length)];
  if (item === undefined) throw new Error('Cannot pick from an empty list');
  return item;
};

export const randomSpec = (random: () => number = Math.random): LookSpec => {
  const top = any(TOPS, random);
  const bottom: Bottom = top === 'slip' && random() < 0.5 ? 'dress' : any(BOTTOMS.filter((b) => b !== 'dress'), random);
  const outer: OuterChoice = top === 'jacket' ? 'none' : random() < 0.3 ? any(OUTER_CHOICES.slice(1), random) : 'none';
  return {
    body: any(BODIES, random),
    skin: Math.floor(random() * SKIN_TONES.length),
    eyes: Math.floor(random() * EYE_COLOURS.length),
    hair: any(HAIR_STYLES, random),
    hairColour: any(HAIR_SWATCHES, random),
    hat: random() < 0.25 ? any(HAT_STYLES.filter((h) => h !== 'none'), random) : 'none',
    hatColour: any(CLOTH_SWATCHES, random),
    top,
    topColour: any(CLOTH_SWATCHES, random),
    bottom,
    bottomColour: any(CLOTH_SWATCHES, random),
    outer,
    outerColour: any(CLOTH_SWATCHES, random),
    footwear: any(FOOTWEAR, random),
    shoeColour: any(CLOTH_SWATCHES, random),
    print: (top === 'tee' || top === 'crop') && random() < 0.5 ? any(PRINT_SWATCHES, random) : null,
    sunglasses: random() < 0.25,
    earrings: random() < 0.35,
    chain: random() < 0.25,
    harness: random() < 0.15,
    belt: random() < 0.25,
  };
};
