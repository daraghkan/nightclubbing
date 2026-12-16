// Pixel art: Copyright (c) 2026 Daragh Kan. All rights reserved. Not covered by the AGPL; see TRADEMARKS.md.
// The owner sprites as canvases, recoloured into the 64-colour palette. Recolours swap the pack's
// clothes, hair and skin colours for other ramps, so the three owners also make the moment portraits.

import { OWNER_FRAMES, OWNER_KEYS, OWNER_PALETTE } from './ownerFrames';
import type { OwnerAnim, OwnerId } from './ownerFrames';
import { nearest } from '../ui/palette';

export type { OwnerAnim, OwnerId };
export type Facing = 'SE' | 'SW' | 'NE' | 'NW';

export const OWNER_SIZE = 32;
// The feet pivot in every frame.
export const PIVOT = { x: 16, y: 30 } as const;

// Frame times in milliseconds (art bible, section 4).
export const OWNER_TIMES: Readonly<Record<OwnerAnim, readonly number[]>> = {
  idle: [380, 160, 380, 240],
  walk: [140, 140, 140, 140],
  dance: [180, 180, 180, 180],
  select: [260, 180, 440, 220],
};

export const frameAt = (anim: OwnerAnim, ms: number): number => {
  const times = OWNER_TIMES[anim];
  const loop = times.reduce((a, b) => a + b, 0);
  let t = ((ms % loop) + loop) % loop;
  for (let i = 0; i < times.length; i += 1) {
    t -= times[i] ?? 0;
    if (t < 0) return i;
  }
  return 0;
};

// Outfit colours: each owner's main clothing ramp (dark, mid, light) swapped for another.
const OUTFITS = {
  pink: ['#b33272', '#fa4eaa', '#ff9bce'],
  red: ['#a8303a', '#e5484d', '#ff8f7a'],
  blue: ['#16204f', '#2a4cb0', '#4f86f7'],
  teal: ['#143947', '#216576', '#34afbd'],
  gold: ['#a96922', '#edb42e', '#ffe681'],
  green: ['#31462e', '#62813b', '#8fbf3f'],
  violet: ['#2e2463', '#5140a0', '#8d66e8'],
  orange: ['#7a3418', '#e8803a', '#ffb36b'],
  black: ['#4c3668', '#685080', '#9383a8'],
  brown: ['#3b2420', '#804530', '#c98b66'],
  grey: ['#685080', '#9383a8', '#c5bddb'],
  cream: ['#a69eac', '#e6dcbc', '#f6ebef'],
} as const satisfies Readonly<Record<string, readonly [string, string, string]>>;

export type Outfit = keyof typeof OUTFITS;

// The ramp each owner wears most, and the keys that carry its skin.
const MAIN: Readonly<Record<OwnerId, readonly [string, string, string]>> = {
  promoter: ['pinkdark', 'pink', 'pinklight'],
  dj: ['tealdark', 'teal', 'teallight'],
  'ex-bouncer': ['purpledark', 'purple', 'purplelight'],
};

const SKIN_KEYS: Readonly<Record<OwnerId, readonly [string, string, string]>> = {
  promoter: ['brownshadow', 'brown', 'brownlight'],
  dj: ['skinshadow', 'skin', 'skinlight'],
  'ex-bouncer': ['skinshadow', 'skin', 'skinlight'],
};

const SKINS = {
  light: ['#93604c', '#c98b66', '#f2bd8c'],
  deep: ['#3b2420', '#532d2b', '#804530'],
} as const satisfies Readonly<Record<string, readonly [string, string, string]>>;

export interface OwnerLook {
  owner: OwnerId;
  outfit?: Outfit;
  skin?: keyof typeof SKINS;
}

const colourMap = (look: OwnerLook): Map<string, string> => {
  const map = new Map<string, string>();
  for (const key of Object.values(OWNER_KEYS)) map.set(key, nearest(OWNER_PALETTE[key] ?? '#090d20'));
  const swap = (names: readonly string[], colours: readonly string[]): void =>
    names.forEach((name, i) => {
      const key = OWNER_KEYS[name];
      const colour = colours[i];
      if (key && colour) map.set(key, colour);
    });
  if (look.outfit) swap(MAIN[look.owner], OUTFITS[look.outfit]);
  if (look.skin) swap(SKIN_KEYS[look.owner], SKINS[look.skin]);
  return map;
};

const cache = new Map<string, HTMLCanvasElement>();

export const ownerFrame = (look: OwnerLook, anim: OwnerAnim, index: number, facing: Facing): HTMLCanvasElement => {
  const key = `${look.owner}|${look.outfit ?? ''}|${look.skin ?? ''}|${anim}|${index}|${facing}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const back = facing === 'NE' || facing === 'NW';
  const mirror = facing === 'SW' || facing === 'NW';
  const rows = OWNER_FRAMES[look.owner][back ? 'NE' : 'SE'][anim][index % 4] ?? [];
  const colours = colourMap(look);
  const canvas = document.createElement('canvas');
  canvas.width = OWNER_SIZE;
  canvas.height = OWNER_SIZE;
  const g = canvas.getContext('2d');
  if (!g) throw new Error('Canvas 2D is not available');
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x += 1) {
      const colour = colours.get(row[x] ?? '.');
      if (!colour) continue;
      g.fillStyle = colour;
      g.fillRect(mirror ? OWNER_SIZE - 1 - x : x, y, 1, 1);
    }
  });
  cache.set(key, canvas);
  return canvas;
};

// Draws a frame with its feet pivot at (feetX, feetY).
export const drawOwner = (
  g: CanvasRenderingContext2D,
  look: OwnerLook,
  anim: OwnerAnim,
  index: number,
  facing: Facing,
  feetX: number,
  feetY: number,
): void => {
  const mirror = facing === 'SW' || facing === 'NW';
  const pivotX = mirror ? OWNER_SIZE - 1 - PIVOT.x : PIVOT.x;
  g.drawImage(ownerFrame(look, anim, index, facing), Math.round(feetX) - pivotX, Math.round(feetY) - PIVOT.y);
};
