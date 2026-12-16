// Pixel art: Copyright (c) 2026 Daragh Kan. All rights reserved. Not covered by the AGPL; see TRADEMARKS.md.
// Colour ramps for generated people (art bible draft 5, section 4). Every ramp is shadow, base,
// light, then an optional single highlight, all from the 64-colour palette. Outfits swap whole
// ramps, never single pixels.

import { RAMPS } from '../../ui/palette';

export type Ramp = readonly [string, string, string] | readonly [string, string, string, string];

// The two outline colours the bible allows; the outer outline uses the first.
export const OUTLINE = RAMPS.night[0];
export const OUTLINE_SOFT = RAMPS.night[1];

// Six skin tones: a three-step window slid along the eight-colour skin ramp, deepest first.
export const SKINS: readonly Ramp[] = [0, 1, 2, 3, 4, 5].map((i) => {
  const s = RAMPS.skin;
  return [s[i] ?? s[0], s[i + 1] ?? s[1], s[i + 2] ?? s[2]] as const;
});

export const CLOTH = {
  black: ['#13152e', '#211c3e', '#34264f', '#4c3668'],
  charcoal: ['#34264f', '#4c3668', '#685080', '#9383a8'],
  grey: ['#685080', '#9383a8', '#c5bddb', '#f6ebef'],
  white: ['#9383a8', '#c5bddb', '#f6ebef'],
  cream: ['#a69eac', '#e6dcbc', '#f6ebef'],
  pink: ['#752750', '#b33272', '#d83b80', '#fa4eaa'],
  rose: ['#b33272', '#d83b80', '#fa4eaa', '#ff9bce'],
  plum: ['#431c45', '#752750', '#b33272'],
  violet: ['#2e2463', '#5140a0', '#8d66e8', '#bb9af7'],
  purple: ['#34264f', '#624175', '#81558e'],
  orange: ['#7a3418', '#e8803a', '#ffb36b'],
  gold: ['#a96922', '#c38b3c', '#edb42e', '#ffe681'],
  mustard: ['#7c532e', '#a96922', '#c38b3c'],
  olive: ['#1d2b1f', '#31462e', '#62813b'],
  green: ['#31462e', '#62813b', '#8fbf3f'],
  brown: ['#3b2420', '#532d2b', '#804530'],
  tan: ['#804530', '#93604c', '#c98b66'],
  khaki: ['#5a5560', '#a69eac', '#e6dcbc'],
  cyan: ['#007f9e', '#08bdd5', '#70f1e3'],
  // Reserved for their roles: police blue, rival red and DJ teal (bible section 4).
  police: ['#16204f', '#2a4cb0', '#4f86f7'],
  rival: ['#4a1a24', '#a8303a', '#e5484d', '#ff8f7a'],
  teal: ['#143947', '#216576', '#39818a', '#34afbd'],
} as const satisfies Readonly<Record<string, Ramp>>;

export type ClothId = keyof typeof CLOTH;
export const RESERVED: readonly ClothId[] = ['police', 'rival', 'teal'];
export const CLOTH_IDS = Object.keys(CLOTH) as ClothId[];
// The colours a crowd person may wear as a main colour.
export const CROWD_CLOTH: readonly ClothId[] = CLOTH_IDS.filter((id) => !RESERVED.includes(id));

export const HAIR = {
  black: ['#13152e', '#211c3e', '#34264f', '#685080'],
  brown: ['#3b2420', '#532d2b', '#804530', '#c98b66'],
  chestnut: ['#532d2b', '#804530', '#93604c', '#f2bd8c'],
  ginger: ['#7a3418', '#e8803a', '#ffb36b', '#ffe681'],
  blonde: ['#a96922', '#edb42e', '#ffe681', '#f6ebef'],
  platinum: ['#9383a8', '#c5bddb', '#f6ebef'],
  pink: ['#b33272', '#fa4eaa', '#ff9bce', '#ffd6ea'],
  violet: ['#5140a0', '#8d66e8', '#bb9af7', '#f6ebef'],
  green: ['#31462e', '#62813b', '#8fbf3f', '#c8fff6'],
  grey: ['#5a5560', '#a69eac', '#e6dcbc', '#f6ebef'],
} as const satisfies Readonly<Record<string, Ramp>>;

export type HairColourId = keyof typeof HAIR;
export const HAIR_COLOUR_IDS = Object.keys(HAIR) as HairColourId[];

// Shoes are two colours: the shoe and its light sole line.
export const SHOES = {
  black: ['#13152e', '#211c3e', '#c5bddb'],
  white: ['#9383a8', '#f6ebef', '#f6ebef'],
  brown: ['#3b2420', '#532d2b', '#c98b66'],
  red: ['#4a1a24', '#a8303a', '#f6ebef'],
  gold: ['#7c532e', '#edb42e', '#ffe681'],
} as const satisfies Readonly<Record<string, Ramp>>;

export type ShoeId = keyof typeof SHOES;
export const SHOE_IDS = Object.keys(SHOES) as ShoeId[];

// Step 0 shadow, 1 base, 2 light, 3 highlight (falls back to light when a ramp has none).
export const shade = (ramp: Ramp, step: number): string => {
  const i = Math.max(0, Math.min(step, ramp.length - 1));
  return ramp[i] ?? ramp[1];
};
