// Pixel art: Copyright (c) 2026 Daragh Kan. All rights reserved.
// This file is artwork drawn in code. It is not covered by the AGPL-3.0 licence of the rest of
// the code; see TRADEMARKS.md.

// Builds the chunky 16-bit people of the club scene from parts: hair, face, body, arms, legs and
// trainers. Each part gets its own dark outline and a four-step shade, lit from the top left.

import {
  BODIES,
  CLOTH,
  EYE_COLOURS,
  HAIR_BACK,
  HAIR_COLOURS,
  HAIR_FRONT,
  HAIR_STYLES,
  HATS,
  INK,
  OVERLAYS,
  PALETTE,
  PERSON_HEIGHT,
  PERSON_WIDTH,
  SHOE_COLOURS,
  SKIN_TONES,
} from './sprites';
import type { Bottom, ClothKey, Hat, HairStyle, Look, OverlayKey, Shades, Sprite, Top } from './sprites';

export type TorsoKey = 'idle' | 'armsUp' | 'point' | 'clap' | 'crossed' | 'shake' | 'roof' | 'fist';
export type LegsKey = 'stand' | 'bend' | 'step';

const W = PERSON_WIDTH;
const H = PERSON_HEIGHT;
// Frame row of the top of the head, leaving room above it for big hair, hats and raised hands.
const Y0 = 2;

type Material = 'skin' | 'top' | 'bottom' | 'shoe' | 'mesh';
type Part = Map<number, string>;
type Mask = Map<number, Material>;
type Outline = 'full' | 'outer';

const LETTERS: Readonly<Record<Exclude<Material, 'mesh'>, readonly [string, string, string, string]>> = {
  skin: ['g', 'f', 'F', 'l'],
  top: ['q', 's', 'S', 'T'],
  bottom: ['o', 'p', 'P', 'Q'],
  shoe: ['z', 'n', 'N', 'V'],
};

const cell = (x: number, r: number): number | null => {
  const y = r + Y0;
  return x >= 0 && x < W && y >= 0 && y < H ? y * W + x : null;
};

const put = <T>(map: Map<number, T>, x: number, r: number, value: T): void => {
  const i = cell(x, r);
  if (i !== null) map.set(i, value);
};

const rect = (mask: Mask, x0: number, x1: number, r0: number, r1: number, material: Material): void => {
  for (let r = r0; r <= r1; r += 1) for (let x = x0; x <= x1; x += 1) put(mask, x, r, material);
};

const fromGrid = (top: number, grid: Sprite): Part => {
  const part: Part = new Map();
  grid.forEach((row, r) => {
    for (let x = 0; x < row.length; x += 1) {
      const ch = row.charAt(x);
      if (ch !== '.') put(part, x, top + r, ch);
    }
  });
  return part;
};

// Four-step shading: deep in the bottom-right corner, shade on the right and bottom edges,
// light on the left and top edges, base inside. Mesh is a checker of dark net and skin.
const shade = (mask: Mask): Part => {
  const part: Part = new Map();
  mask.forEach((material, i) => {
    const x = i % W;
    const y = (i - x) / W;
    const right = x === W - 1 || !mask.has(i + 1);
    const left = x === 0 || !mask.has(i - 1);
    const below = !mask.has(i + W);
    const above = !mask.has(i - W);
    const level = right && below ? 0 : right || below ? 1 : left || above ? 3 : 2;
    if (material === 'mesh') part.set(i, (x + y) % 2 === 0 ? 'q' : (LETTERS.skin[level] ?? 'F'));
    else part.set(i, LETTERS[material][level] ?? 'K');
  });
  return part;
};

const paint = (cells: (string | null)[], part: Part, outline: Outline): void => {
  part.forEach((_, i) => {
    const x = i % W;
    const neighbours = [x < W - 1 ? i + 1 : -1, x > 0 ? i - 1 : -1, i + W, i - W];
    neighbours.forEach((j) => {
      if (j < 0 || j >= W * H || part.has(j)) return;
      if (outline === 'full' || cells[j] === null) cells[j] = 'K';
    });
  });
  part.forEach((ch, i) => {
    cells[i] = ch;
  });
};

// ---------- Body geometry ----------

// Left and right edge columns of the chest for each body shape.
const CHEST: Readonly<Record<Look['body'], readonly [number, number]>> = {
  slim: [6, 11],
  mid: [5, 12],
  broad: [4, 13],
};

// Face, with ears, in head rows 2 to 10.
const FACE: Sprite = [
  '.....xxxxxxxx.....',
  '....xxxxxxxxxx....',
  '...xxxxxxxxxxxx...',
  '...xxxxxxxxxxxx...',
  '..xxxxxxxxxxxxxx..',
  '..xxxxxxxxxxxxxx..',
  '...xxxxxxxxxxxx...',
  '....xxxxxxxxxx....',
  '.....xxxxxxxx.....',
];

// Arm paths, as waypoints for a 2 x 2 brush, for the arm on the left of the frame. x is
// relative to the shoulder unless the point is marked absolute. The last stamp is the hand.
type Waypoint = readonly [number, number] | readonly [number, number, 'abs'];
interface ArmPose {
  left: readonly Waypoint[];
  // The arm on the right, written as if it were on the left, then mirrored.
  right: readonly Waypoint[];
}

const DOWN: readonly Waypoint[] = [
  [0, 12],
  [0, 18],
];
const UP: readonly Waypoint[] = [
  [0, 12],
  [-1, 10],
  [-2, 7],
  [-2, 0],
  [-1, -1],
];

const ARMS: Readonly<Record<TorsoKey, ArmPose>> = {
  idle: { left: DOWN, right: DOWN },
  armsUp: { left: UP, right: UP },
  point: {
    left: DOWN,
    right: [
      [0, 12],
      [-1, 10],
      [-2, 6],
      [-3, 2],
    ],
  },
  clap: {
    left: [
      [0, 12],
      [0, 14],
      [2, 16],
      [7, 15, 'abs'],
    ],
    right: [
      [0, 12],
      [0, 14],
      [2, 16],
      [7, 15, 'abs'],
    ],
  },
  crossed: {
    left: [
      [0, 12],
      [0, 14],
      [12, 15, 'abs'],
    ],
    right: [
      [0, 12],
      [0, 15],
      [12, 16, 'abs'],
    ],
  },
  shake: {
    left: DOWN,
    right: [
      [0, 12],
      [-1, 10],
      [-1, 6],
    ],
  },
  roof: {
    left: [
      [0, 12],
      [-2, 10],
      [-2, 6],
      [-1, 3],
    ],
    right: [
      [0, 12],
      [-2, 10],
      [-2, 6],
      [-1, 3],
    ],
  },
  fist: {
    left: [
      [0, 12],
      [-1, 15],
      [1, 17],
    ],
    right: [
      [0, 12],
      [-2, 11],
      [-2, 7],
    ],
  },
};

// Sleeve stamps per top: the rest of the arm is bare. -1 means a long sleeve.
const SLEEVES: Readonly<Record<Top, number>> = {
  tee: 3,
  mesh: -1,
  slip: 0,
  tank: 0,
  crop: 2,
  jacket: -1,
  shirt: -1,
};

const stamps = (path: readonly Waypoint[], shoulder: number): [number, number][] => {
  const points = path.map((p): [number, number] => [p[2] === 'abs' ? p[0] : shoulder + p[0], p[1]]);
  const out: [number, number][] = [];
  points.forEach((p, i) => {
    const prev = points[i - 1];
    if (!prev) {
      out.push(p);
      return;
    }
    const steps = Math.max(Math.abs(p[0] - prev[0]), Math.abs(p[1] - prev[1]));
    for (let s = 1; s <= steps; s += 1) {
      out.push([Math.round(prev[0] + ((p[0] - prev[0]) * s) / steps), Math.round(prev[1] + ((p[1] - prev[1]) * s) / steps)]);
    }
  });
  return out.map(([x, r]) => [Math.min(W - 2, Math.max(0, x)), r]);
};

const arm = (look: Look, path: readonly Waypoint[], shoulder: number, mirror: boolean): Part => {
  const mask: Mask = new Map();
  const points = stamps(path, shoulder);
  const sleeve = SLEEVES[look.top] < 0 ? points.length - 1 : SLEEVES[look.top];
  const sleeveMaterial: Material = look.top === 'mesh' ? 'mesh' : 'top';
  points.forEach(([x, r], i) => {
    const material: Material = i < sleeve ? sleeveMaterial : 'skin';
    for (let dy = 0; dy < 2; dy += 1) {
      for (let dx = 0; dx < 2; dx += 1) {
        const px = mirror ? W - 1 - (x + dx) : x + dx;
        put(mask, px, r + dy, material);
      }
    }
  });
  return shade(mask);
};

const LEG_SWING: Readonly<Record<LegsKey, { left: readonly number[]; right: readonly number[] }>> = {
  stand: { left: [0, 0, 0, 0], right: [0, 0, 0, 0] },
  bend: { left: [0, -1, -1, 0], right: [0, 1, 1, 0] },
  step: { left: [0, -1, -2, -2], right: [0, 0, 0, 0] },
};

// Rows of the lower body that each bottom covers; bare legs below.
const COVER: Readonly<Record<Bottom, number>> = { cargo: 24, trousers: 24, shorts: 22, skirt: 20, dress: 20 };

const lowerBody = (look: Look, legs: LegsKey, chest: readonly [number, number]): Part => {
  const [left, right] = chest;
  const mask: Mask = new Map();
  const cover = COVER[look.bottom];
  rect(mask, left, right, 20, 20, look.bottom === 'dress' ? 'top' : 'bottom');
  const swing = LEG_SWING[legs];
  const baggy = look.bottom === 'cargo' ? 1 : 0;
  for (let row = 0; row < 4; row += 1) {
    const r = 21 + row;
    const material: Material = r <= cover ? 'bottom' : 'skin';
    // Bare legs are a pixel thinner than trousers.
    const inset = material === 'skin' ? 1 : 0;
    const flare = r >= 23 ? baggy : 0;
    const l = swing.left[row] ?? 0;
    const rr = swing.right[row] ?? 0;
    rect(mask, left + l - flare + inset, 7 + l - inset, r, r, material);
    rect(mask, 10 + rr + inset, right + rr + flare - inset, r, r, material);
  }
  const part = shade(mask);
  if (look.bottom === 'cargo') {
    // Thigh pockets with flaps.
    const l = swing.left[1] ?? 0;
    const rr = swing.right[1] ?? 0;
    [
      [left + l, 22],
      [right + rr, 22],
    ].forEach(([x = 0, r = 0]) => {
      put(part, x, r, 'Q');
      put(part, x, r + 1, 'o');
    });
  }
  return part;
};

const shoes = (legs: LegsKey, chest: readonly [number, number]): Part => {
  const [left, right] = chest;
  const swing = LEG_SWING[legs];
  const l = swing.left[3] ?? 0;
  const rr = swing.right[3] ?? 0;
  const mask: Mask = new Map();
  rect(mask, left - 1 + l, 7 + l, 25, 25, 'shoe');
  rect(mask, 10 + rr, right + 1 + rr, 25, 25, 'shoe');
  const part = shade(mask);
  // Chunky white soles.
  for (let x = left - 1 + l; x <= 7 + l; x += 1) put(part, x, 26, x === 7 + l ? 'G' : 'W');
  for (let x = 10 + rr; x <= right + 1 + rr; x += 1) put(part, x, 26, x === right + 1 + rr ? 'G' : 'W');
  put(part, left - 1 + l, 25, 'V');
  put(part, 10 + rr, 25, 'V');
  return part;
};

const trunk = (look: Look, chest: readonly [number, number]): Part => {
  const [left, right] = chest;
  const mask: Mask = new Map();
  const body: Material = look.top === 'mesh' ? 'mesh' : 'top';
  rect(mask, left, right, 12, 19, body);
  switch (look.top) {
    case 'tee':
    case 'crop':
      put(mask, 8, 12, 'skin');
      put(mask, 9, 12, 'skin');
      if (look.top === 'crop') rect(mask, left, right, 17, 19, 'skin');
      break;
    case 'mesh':
      rect(mask, 8, 9, 12, 12, 'skin');
      break;
    case 'slip':
      rect(mask, left, right, 12, 12, 'skin');
      put(mask, left + 1, 12, 'top');
      put(mask, right - 1, 12, 'top');
      break;
    case 'tank':
      rect(mask, left, right, 12, 12, 'skin');
      rect(mask, left + 1, left + 2, 12, 12, 'top');
      rect(mask, right - 2, right - 1, 12, 12, 'top');
      break;
    case 'jacket':
    case 'shirt':
      break;
  }
  const part = shade(mask);
  if (look.top === 'slip') for (let r = 14; r <= 18; r += 1) put(part, left + 2, r, 'T');
  if (look.top === 'jacket') {
    for (let r = 13; r <= 19; r += 1) put(part, 8, r, 'q');
    put(part, 7, 12, 'T');
    put(part, 10, 12, 'T');
  }
  if (look.top === 'shirt') {
    put(part, 7, 12, 'T');
    put(part, 10, 12, 'T');
    [14, 16, 18].forEach((r) => put(part, 8, r, 'q'));
  }
  if (look.vest) {
    for (let r = 13; r <= 19; r += 1) {
      put(part, left, r, 'p');
      put(part, left + 1, r, 'P');
      put(part, right - 1, r, 'P');
      put(part, right, r, 'o');
    }
  }
  if (look.print && (look.top === 'tee' || look.top === 'crop')) {
    for (let x = left + 1; x <= right - 1; x += 1) {
      put(part, x, 14, 'q');
      put(part, x, 15, x % 2 === 0 ? 'T' : 'q');
    }
  }
  if (look.harness) {
    for (let r = 12; r <= 19; r += 1) {
      put(part, left + 2, r, 'K');
      put(part, right - 2, r, 'K');
    }
    for (let x = left; x <= right; x += 1) put(part, x, 15, 'K');
    put(part, 8, 15, 'W');
    put(part, 9, 15, 'G');
  }
  return part;
};

const skirt = (look: Look, chest: readonly [number, number]): Part | null => {
  if (look.bottom !== 'skirt' && look.bottom !== 'dress') return null;
  const [left, right] = chest;
  const material: Material = look.bottom === 'dress' ? 'top' : 'bottom';
  const mask: Mask = new Map();
  const hem = look.bottom === 'dress' ? 23 : 22;
  rect(mask, left, right, 20, 20, material);
  rect(mask, left - 1, right + 1, 21, hem, material);
  const part = shade(mask);
  // Pleats or folds.
  for (let r = 21; r <= hem; r += 1) {
    put(part, left + 2, r, LETTERS[material][1] ?? 'K');
    put(part, right - 1, r, LETTERS[material][1] ?? 'K');
  }
  return part;
};

const face = (): Part => {
  const mask: Mask = new Map();
  FACE.forEach((row, i) => {
    for (let x = 0; x < row.length; x += 1) if (row.charAt(x) === 'x') put(mask, x, 2 + i, 'skin');
  });
  const part = shade(mask);
  // Big eyes: a lash line, then a 2 x 2 eye with a white glint.
  [6, 10].forEach((x) => {
    put(part, x, 6, 'K');
    put(part, x + 1, 6, 'K');
    put(part, x, 7, 'W');
    put(part, x + 1, 7, 'E');
    put(part, x, 8, 'E');
    put(part, x + 1, 8, 'E');
  });
  put(part, 8, 9, 'm');
  put(part, 9, 9, 'm');
  return part;
};

const SHAKER: Sprite = ['.WG.', '.GD.', '.GD.'];

// ---------- Colours ----------

const lookColour = (look: Look, ch: string): string | null => {
  const ramp = (shades: Shades, step: number): string => shades[step] ?? PALETTE.outline;
  switch (ch) {
    case 'g':
    case 'm':
      return ramp(look.skin, 0);
    case 'f':
      return ramp(look.skin, 1);
    case 'F':
      return ramp(look.skin, 2);
    case 'l':
      return ramp(look.skin, 3);
    case 'q':
      return ramp(look.topColour, 0);
    case 's':
      return ramp(look.topColour, 1);
    case 'S':
      return ramp(look.topColour, 2);
    case 'T':
      return ramp(look.topColour, 3);
    case 'o':
      return ramp(look.bottomColour, 0);
    case 'p':
      return ramp(look.bottomColour, 1);
    case 'P':
      return ramp(look.bottomColour, 2);
    case 'Q':
      return ramp(look.bottomColour, 3);
    case 'z':
      return ramp(look.shoes, 0);
    case 'n':
      return ramp(look.shoes, 1);
    case 'N':
      return ramp(look.shoes, 2);
    case 'V':
      return ramp(look.shoes, 3);
    case 'd':
      return ramp(look.hairColour, 0);
    case 'h':
      return ramp(look.hairColour, 1);
    case 'H':
      return ramp(look.hairColour, 2);
    case 'i':
      return ramp(look.hairColour, 3);
    case 'x':
      return ramp(look.hatColour, 0);
    case 'a':
      return ramp(look.hatColour, 1);
    case 'A':
      return ramp(look.hatColour, 2);
    case 'Z':
      return ramp(look.hatColour, 3);
    case 'E':
      return look.eyes;
    default: {
      const key = INK[ch];
      return key === undefined ? null : PALETTE[key];
    }
  }
};

// One frame of a person, as a colour (or null for clear) per pixel, row by row.
export const personPixels = (
  look: Look,
  torso: TorsoKey,
  legs: LegsKey,
  flip: boolean,
  overlays: readonly OverlayKey[],
): (string | null)[] => {
  const cells: (string | null)[] = Array.from({ length: W * H }, () => null);
  const chest = CHEST[look.body];
  const shoulder = chest[0] - 2;
  const back = HAIR_BACK[look.hair];
  if (back && look.hat === 'none') paint(cells, fromGrid(back[0], back[1]), 'outer');
  paint(cells, lowerBody(look, legs, chest), 'full');
  paint(cells, shoes(legs, chest), 'outer');
  paint(cells, trunk(look, chest), 'full');
  const dress = skirt(look, chest);
  if (dress) paint(cells, dress, 'outer');
  paint(cells, face(), 'full');
  if (look.hat === 'none' || look.hat === 'bucket') {
    const [top, grid] = HAIR_FRONT[look.hat === 'bucket' && look.hair === 'afro' ? 'bob' : look.hair];
    paint(cells, fromGrid(top, grid), 'outer');
  }
  if (look.hat !== 'none') {
    const [top, grid] = HATS[look.hat];
    paint(cells, fromGrid(top, grid), 'full');
  }
  const pose = ARMS[torso];
  paint(cells, arm(look, pose.left, shoulder, false), 'full');
  paint(cells, arm(look, pose.right, shoulder, true), 'full');
  if (torso === 'shake') paint(cells, fromGrid(3, SHAKER.map((row) => '.'.repeat(W - shoulder - 2) + row)), 'full');
  if (look.sunglasses && !overlays.includes('shades')) paint(cells, fromGrid(...OVERLAYS.shades), 'outer');
  overlays.forEach((o) => {
    const [top, grid] = OVERLAYS[o];
    fromGrid(top, grid).forEach((ch, i) => {
      cells[i] = ch;
    });
  });
  const colours = cells.map((ch) => (ch === null ? null : lookColour(look, ch)));
  if (!flip) return colours;
  return colours.map((_, i) => {
    const x = i % W;
    return colours[i - x + (W - 1 - x)] ?? null;
  });
};

// ---------- Looks ----------

const hash = (id: number, salt: number): number => {
  let h = Math.imul(id + 0x9e37, 0x85ebca6b) ^ Math.imul(salt + 0x632b, 0xc2b2ae35);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
  return (h ^ (h >>> 15)) >>> 0;
};

const choose = <T>(items: readonly T[], id: number, salt: number): T => {
  const item = items[hash(id, salt) % items.length];
  if (item === undefined) throw new Error('Cannot choose from an empty list');
  return item;
};

const DANCER_TOPS: readonly Top[] = ['tee', 'tee', 'tee', 'mesh', 'mesh', 'slip', 'slip', 'tank', 'tank', 'crop', 'crop'];
const TOP_COLOURS: Readonly<Record<Top, readonly ClothKey[]>> = {
  tee: ['black', 'white', 'charcoal', 'lime', 'orange', 'purple', 'pink', 'cyan', 'olive'],
  mesh: ['black', 'black', 'purple'],
  slip: ['silver', 'champagne', 'black', 'pink', 'red', 'lime', 'cyan'],
  tank: ['black', 'white', 'red', 'lime', 'cyan', 'orange'],
  crop: ['black', 'white', 'pink', 'purple', 'silver', 'lime'],
  jacket: ['black'],
  shirt: ['white'],
};
const DANCER_BOTTOMS: readonly Bottom[] = ['cargo', 'cargo', 'cargo', 'trousers', 'trousers', 'shorts', 'skirt', 'skirt'];
const BOTTOM_COLOURS: Readonly<Record<Bottom, readonly ClothKey[]>> = {
  cargo: ['khaki', 'olive', 'black', 'charcoal', 'white'],
  trousers: ['black', 'denim', 'charcoal', 'white'],
  shorts: ['denim', 'black', 'khaki'],
  skirt: ['black', 'silver', 'pink', 'red', 'denim'],
  dress: ['black'],
};
const HAT_COLOURS: readonly ClothKey[] = ['black', 'khaki', 'denim', 'white', 'pink', 'lime', 'orange'];
const SHOE_PICKS: readonly number[] = [0, 0, 0, 1, 1, 2, 3];

export const lookFor = (id: number): Look => {
  const top = choose(DANCER_TOPS, id, 5);
  const bottom: Bottom = top === 'slip' ? 'dress' : choose(DANCER_BOTTOMS, id, 6);
  const hair: HairStyle = choose(HAIR_STYLES, id, 4);
  const dyed = hash(id, 9) % 4 === 0;
  const hairColour = dyed ? choose(HAIR_COLOURS.slice(6), id, 10) : choose(HAIR_COLOURS.slice(0, 6), id, 10);
  const hat: Hat = hair !== 'afro' && hair !== 'buns' && hash(id, 11) % 6 === 0 ? 'bucket' : 'none';
  const topColour = TOP_COLOURS[top];
  return {
    key: `d${id % 997}`,
    body: choose(BODIES, id, 1),
    skin: choose(SKIN_TONES, id, 2),
    eyes: choose(EYE_COLOURS, id, 3),
    hair,
    hairColour,
    hat,
    hatColour: CLOTH[choose(HAT_COLOURS, id, 12)],
    top,
    topColour: CLOTH[choose(topColour, id, 7)],
    bottom,
    bottomColour: CLOTH[choose(BOTTOM_COLOURS[bottom], id, 8)],
    shoes: SHOE_COLOURS[choose(SHOE_PICKS, id, 13)] ?? CLOTH.white,
    harness: top === 'tank' && hash(id, 14) % 2 === 0,
    vest: false,
    sunglasses: hash(id, 15) % 5 === 0,
    print: top === 'tee' && hash(id, 16) % 2 === 0,
  };
};

const skin = (n: number): Shades => SKIN_TONES[n] ?? CLOTH.white;
const hairOf = (n: number): Shades => HAIR_COLOURS[n] ?? CLOTH.black;

const staff = (key: string, parts: Partial<Omit<Look, 'key'>>): Look => ({
  key,
  body: 'mid',
  skin: skin(2),
  eyes: EYE_COLOURS[0] ?? PALETTE.outline,
  hair: 'crop',
  hairColour: hairOf(0),
  hat: 'none',
  hatColour: CLOTH.black,
  top: 'tee',
  topColour: CLOTH.black,
  bottom: 'trousers',
  bottomColour: CLOTH.black,
  shoes: SHOE_COLOURS[1] ?? CLOTH.black,
  harness: false,
  vest: false,
  sunglasses: false,
  print: false,
  ...parts,
});

export const STAFF = {
  bouncer: staff('bouncer', { body: 'broad', skin: skin(4), hair: 'buzz', top: 'jacket', topColour: CLOTH.charcoal }),
  bouncer2: staff('bouncer2', { body: 'broad', skin: skin(1), hair: 'crop', hairColour: hairOf(1), top: 'jacket', topColour: CLOTH.charcoal }),
  bartender: staff('bartender', { skin: skin(2), hair: 'curtains', hairColour: hairOf(2), top: 'shirt', topColour: CLOTH.white, vest: true }),
  bartender2: staff('bartender2', { body: 'slim', skin: skin(3), hair: 'buns', hairColour: hairOf(0), top: 'shirt', topColour: CLOTH.white, vest: true }),
  dj: staff('dj', { skin: skin(3), hair: 'crop', hairColour: hairOf(6), top: 'tee', print: true, bottom: 'cargo', bottomColour: CLOTH.khaki, shoes: SHOE_COLOURS[0] ?? CLOTH.white }),
  host: staff('host', { body: 'slim', skin: skin(0), hair: 'long', hairColour: hairOf(5), top: 'tank', topColour: CLOTH.red }),
  police: staff('police', { skin: skin(1), hair: 'crop', hat: 'police', hatColour: CLOTH.police, top: 'jacket', topColour: CLOTH.police, bottomColour: CLOTH.police }),
  security: staff('security', { body: 'broad', skin: skin(2), hair: 'buzz', top: 'jacket', topColour: CLOTH.charcoal, hat: 'beanie', hatColour: CLOTH.black }),
  vip1: staff('vip1', { body: 'slim', skin: skin(1), hair: 'long', hairColour: hairOf(3), top: 'slip', topColour: CLOTH.gold, bottom: 'dress', shoes: SHOE_COLOURS[3] ?? CLOTH.white }),
  vip2: staff('vip2', { skin: skin(5), hair: 'afro', hairColour: hairOf(0), top: 'shirt', topColour: CLOTH.black, sunglasses: true }),
} as const satisfies Record<string, Look>;

// Staff outfits bought in the shop recolour the door and bar staff.
export const dressed = (look: Look, topColour: Shades | null, level: number): Look =>
  topColour ? { ...look, key: `${look.key}-outfit${level}`, topColour } : look;
