// Pixel art: Copyright (c) 2026 Daragh Kan. All rights reserved.
// This file is artwork drawn in code. It is not covered by the AGPL-3.0 licence of the rest of
// the code; see TRADEMARKS.md.

// Builds the club's people as 16-bit console RPG sprites from parts: hair, face, body, arms,
// legs and trainers. Each material has a six-step ramp lit from the top left, and each part is
// outlined in the darkest colour of its own ramp rather than flat black.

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
  PRINT_COLOURS,
  PROPS,
  SHOE_COLOURS,
  SKIN_TONES,
} from './sprites';
import type { ClassId } from '../data/classes';
import { capColours, nearest } from '../ui/palette';
import type { Bottom, ClothKey, Hat, HairStyle, Look, Outer, OverlayKey, PropKey, Shades, Sprite, Top } from './sprites';

export type TorsoKey =
  | 'idle'
  | 'armsUp'
  | 'point'
  | 'clap'
  | 'crossed'
  | 'shake'
  | 'roof'
  | 'fist'
  | 'ear'
  | 'selfie'
  | 'photo'
  | 'wave'
  | 'sweep'
  | 'sweepIn';
export type LegsKey = 'stand' | 'bend' | 'step' | 'run' | 'heels' | 'toes';

// One frame of a person: arms, legs, a mirror, rows to drop the whole person (a bounce), an
// optional prop, and an optional nudge of the head in pixels (a nod or a shake).
export interface Pose {
  torso: TorsoKey;
  legs: LegsKey;
  flip: boolean;
  bob: number;
  prop?: PropKey | null;
  head?: readonly [number, number];
}

const W = PERSON_WIDTH;
const H = PERSON_HEIGHT;
// Frame row of the top of the head, leaving room above it for big hair, hats and raised hands.
const Y0 = 2;

// A cell of a part: its ramp and the step of the ramp it shows.
interface Px {
  ramp: Shades;
  step: number;
}
type Part = Map<number, Px>;
type Mask = Map<number, Shades>;
type Outline = 'full' | 'outer';

const cell = (x: number, r: number): number | null => {
  const y = r + Y0;
  return x >= 0 && x < W && y >= 0 && y < H ? y * W + x : null;
};

const put = <T>(map: Map<number, T>, x: number, r: number, value: T): void => {
  const i = cell(x, r);
  if (i !== null) map.set(i, value);
};

const rect = (mask: Mask, x0: number, x1: number, r0: number, r1: number, ramp: Shades): void => {
  for (let r = r0; r <= r1; r += 1) for (let x = x0; x <= x1; x += 1) put(mask, x, r, ramp);
};

// Recolours a cell already in a part, keeping its ramp unless another is given.
const tint = (part: Part, x: number, r: number, step: number, ramp?: Shades): void => {
  const i = cell(x, r);
  if (i === null) return;
  const px = part.get(i);
  if (px) part.set(i, { ramp: ramp ?? px.ramp, step });
};

// How many cells of the mask run on from cell i in direction d, up to a limit.
const run = (mask: Mask, i: number, d: number, limit: number): number => {
  let n = 0;
  let j = i;
  while (n < limit) {
    const x = j % W;
    if ((d === 1 && x === W - 1) || (d === -1 && x === 0)) break;
    j += d;
    if (!mask.has(j)) break;
    n += 1;
  }
  return n;
};

// Shading lit from the top left: deep in the bottom-right corner, a shade band down the right
// and along the bottom, light on the left and top edges, and sheen on shiny materials.
const shade = (mask: Mask, sheen = false): Part => {
  const part: Part = new Map();
  mask.forEach((ramp, i) => {
    const toRight = run(mask, i, 1, 4);
    const toLeft = run(mask, i, -1, 4);
    const below = run(mask, i, W, 4);
    const above = run(mask, i, -W, 4);
    const wide = toLeft + toRight >= 4;
    let step = 3;
    if (toRight === 0 && below === 0) step = 1;
    else if (toRight === 0 || below === 0) step = 2;
    else if (wide && toRight === 1) step = 2;
    else if (toLeft === 0 || above === 0) step = 4;
    else if (sheen && toLeft === 1 && above <= 2) step = 5;
    part.set(i, { ramp, step });
  });
  return part;
};

const fromGrid = (top: number, grid: Sprite, letters: Readonly<Record<string, Px>>): Part => {
  const part: Part = new Map();
  grid.forEach((row, r) => {
    for (let x = 0; x < row.length; x += 1) {
      const px = letters[row.charAt(x)];
      if (px) put(part, x, top + r, px);
    }
  });
  return part;
};

// Fixed colours for overlays and trims, as a one-colour ramp.
const solid = (colour: string): Shades => [colour, colour, colour, colour, colour, colour];

const mix = (a: string, b: string, t: number): string => {
  const ch = (h: string, i: number): number => Number.parseInt(h.slice(i, i + 2), 16);
  const out = [1, 3, 5].map((i) => Math.round(ch(a, i) * (1 - t) + ch(b, i) * t).toString(16).padStart(2, '0'));
  return nearest(`#${out.join('')}`);
};

// The layers a person is drawn in, bottom first. Each layer takes its colours from fields of the
// look: skin (head, arms, bare legs, face), eyes (face), hairColour (hairBack, hair, brows on the
// face), topColour (top, sleeves on the arms), bottomColour (legs, skirt), shoes and footwear,
// hatColour, outerColour (outer, and the sleeves when an outer layer is on), and the belt, chain and
// earrings in fixed colours.
export type LayerKey =
  | 'hairBack'
  | 'legs'
  | 'shoes'
  | 'top'
  | 'skirt'
  | 'belt'
  | 'outer'
  | 'head'
  | 'hair'
  | 'hat'
  | 'face'
  | 'arms'
  | 'prop'
  | 'accessories';
export const LAYER_ORDER: readonly LayerKey[] = [
  'hairBack',
  'legs',
  'shoes',
  'top',
  'skirt',
  'belt',
  'outer',
  'head',
  'hair',
  'hat',
  'face',
  'arms',
  'prop',
  'accessories',
];

// One layer of one frame: a colour, or null where the layer leaves the pixel alone.
export interface Layer {
  key: LayerKey;
  pixels: (string | null)[];
}

interface Canvas {
  colour: (string | null)[];
  // Ramp of the part that drew each pixel, so details can tell skin from cloth and hair.
  owner: (Shades | null)[];
  layers: Layer[];
}

const write = (canvas: Canvas, i: number, colour: string, owner: Shades | null): void => {
  canvas.colour[i] = colour;
  canvas.owner[i] = owner;
  const layer = canvas.layers[canvas.layers.length - 1];
  if (layer) layer.pixels[i] = colour;
};

const begin = (canvas: Canvas, key: LayerKey): void => {
  canvas.layers.push({ key, pixels: Array.from({ length: W * H }, () => null) });
};

const paint = (canvas: Canvas, part: Part, outline: Outline): void => {
  part.forEach((px, i) => {
    const x = i % W;
    const neighbours = [x < W - 1 ? i + 1 : -1, x > 0 ? i - 1 : -1, i + W, i - W];
    neighbours.forEach((j) => {
      if (j < 0 || j >= W * H || part.has(j)) return;
      if (outline === 'full' || canvas.colour[j] === null) write(canvas, j, px.ramp[0], null);
    });
  });
  part.forEach((px, i) => write(canvas, i, px.ramp[px.step] ?? px.ramp[0], px.ramp));
};

// ---------- Body geometry ----------

// Left and right edge columns of the chest for each body shape.
const CHEST: Readonly<Record<Look['body'], readonly [number, number]>> = {
  slim: [7, 12],
  mid: [6, 13],
  broad: [5, 14],
};

// Head in rows 0 to 12, with ears on rows 7 and 8.
const HEAD: Sprite = [
  '.......xxxxxx.......',
  '.....xxxxxxxxxx.....',
  '....xxxxxxxxxxxx....',
  '....xxxxxxxxxxxx....',
  '....xxxxxxxxxxxx....',
  '....xxxxxxxxxxxx....',
  '....xxxxxxxxxxxx....',
  '...xxxxxxxxxxxxxx...',
  '...xxxxxxxxxxxxxx...',
  '....xxxxxxxxxxxx....',
  '.....xxxxxxxxxx.....',
  '......xxxxxxxx......',
  '.......xxxxxx.......',
];

// Arm paths, as waypoints for the brush, for the arm on the left of the frame. x is relative to
// the shoulder unless the point is marked absolute. The last stamp is the hand.
type Waypoint = readonly [number, number] | readonly [number, number, 'abs'];
interface ArmPose {
  left: readonly Waypoint[];
  // The arm on the right, written as if it were on the left, then mirrored.
  right: readonly Waypoint[];
}

const DOWN: readonly Waypoint[] = [
  [0, 14],
  [0, 21],
];
const UP: readonly Waypoint[] = [
  [0, 14],
  [-1, 12],
  [-2, 9],
  [-2, 1],
  [-1, -1],
];

const ARMS: Readonly<Record<TorsoKey, ArmPose>> = {
  idle: { left: DOWN, right: DOWN },
  armsUp: { left: UP, right: UP },
  point: {
    left: DOWN,
    right: [
      [0, 14],
      [-1, 12],
      [-2, 8],
      [-3, 3],
    ],
  },
  clap: {
    left: [
      [0, 14],
      [0, 17],
      [2, 19],
      [8, 17, 'abs'],
    ],
    right: [
      [0, 14],
      [0, 17],
      [2, 19],
      [8, 17, 'abs'],
    ],
  },
  crossed: {
    left: [
      [0, 14],
      [0, 17],
      [13, 18, 'abs'],
    ],
    right: [
      [0, 14],
      [0, 18],
      [13, 19, 'abs'],
    ],
  },
  shake: {
    left: DOWN,
    right: [
      [0, 14],
      [-1, 12],
      [-1, 7],
    ],
  },
  roof: {
    left: [
      [0, 14],
      [-2, 12],
      [-2, 7],
      [-1, 3],
    ],
    right: [
      [0, 14],
      [-2, 12],
      [-2, 7],
      [-1, 3],
    ],
  },
  fist: {
    left: [
      [0, 14],
      [-1, 17],
      [1, 20],
    ],
    right: [
      [0, 14],
      [-2, 12],
      [-2, 7],
    ],
  },
  // A hand up at the ear: on the phone, or cupping a headphone.
  ear: {
    left: DOWN,
    right: [
      [0, 14],
      [-1, 12],
      [-1, 7],
    ],
  },
  // A phone held up beside the head.
  selfie: {
    left: DOWN,
    right: [
      [0, 14],
      [-1, 12],
      [-2, 9],
      [-2, 5],
    ],
  },
  // Both hands up over the head, holding a phone to the crowd.
  photo: {
    left: [
      [0, 14],
      [-1, 11],
      [-1, 6],
      [1, 2],
      [7, -1, 'abs'],
    ],
    right: [
      [0, 14],
      [-1, 11],
      [-1, 6],
      [1, 2],
      [7, -1, 'abs'],
    ],
  },
  // A hand up by the shoulder, the other half of a wave with point.
  wave: {
    left: DOWN,
    right: [
      [0, 14],
      [-2, 11],
      [-2, 7],
      [0, 3],
    ],
  },
  // Both hands on a broom handle at the right hip, the top hand across the body. sweepIn holds it
  // as the bristles swing back in across the feet.
  sweep: {
    left: [
      [0, 14],
      [2, 16],
      [14, 15, 'abs'],
    ],
    right: [
      [0, 14],
      [0, 18],
      [3, 20, 'abs'],
    ],
  },
  sweepIn: {
    left: [
      [0, 14],
      [2, 16],
      [15, 15, 'abs'],
    ],
    right: [
      [0, 14],
      [0, 18],
      [4, 20, 'abs'],
    ],
  },
};

// Sleeve stamps per top: the rest of the arm is bare. -1 means a long sleeve.
const SLEEVES: Readonly<Record<Top, number>> = {
  tee: 4,
  mesh: -1,
  slip: 0,
  tank: 0,
  crop: 3,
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

// Skin seen through a mesh top, dimmed by the net.
const meshHoles = (look: Look): Shades => {
  const net = (c: string): string => mix(c, look.topColour[2], 0.4);
  const [a, b, c, d, e, f] = look.skin;
  return [net(a), net(b), net(c), net(d), net(e), net(f)];
};

const arm = (look: Look, path: readonly Waypoint[], shoulder: number, mirror: boolean): Part => {
  const mask: Mask = new Map();
  const points = stamps(path, shoulder);
  // An outer layer has full-length sleeves in its own colour.
  const outer = look.outer !== 'none';
  const sleeve = outer || SLEEVES[look.top] < 0 ? points.length - 2 : SLEEVES[look.top];
  const sleeveRamp = outer ? look.outerColour : look.topColour;
  const mesh = look.top === 'mesh' && !outer;
  const meshCells: number[] = [];
  points.forEach(([x, r], i) => {
    const sleeved = i < sleeve;
    const ramp = sleeved ? sleeveRamp : look.skin;
    // Sleeves are a pixel wider than the bare arm, on the outside.
    const size = sleeved && !mesh ? 3 : 2;
    for (let dy = 0; dy < 2; dy += 1) {
      for (let dx = 0; dx < size; dx += 1) {
        const bx = size === 3 ? x + dx - 1 : x + dx;
        const px = mirror ? W - 1 - bx : bx;
        const at = cell(px, r + dy);
        if (at === null || (!sleeved && mask.has(at))) continue;
        mask.set(at, ramp);
        if (mesh && sleeved) meshCells.push(at);
      }
    }
  });
  const part = shade(mask);
  // Mesh sleeves show skin through the net.
  meshCells.forEach((i) => {
    const px = part.get(i);
    if (!px) return;
    const x = i % W;
    const y = (i - x) / W;
    if ((x + y) % 2 === 1) part.set(i, { ramp: meshHoles(look), step: Math.min(3, Math.max(2, px.step)) });
  });
  return part;
};

// Sideways offset of each leg, per row from the top of the thigh to the ankle, and rows each foot
// is lifted off the floor (the leg is drawn shorter, so the knee reads as raised).
interface LegShape {
  left: readonly number[];
  right: readonly number[];
  lift?: readonly [number, number];
}
const LEG_SWING: Readonly<Record<LegsKey, LegShape>> = {
  stand: { left: [0, 0, 0, 0, 0, 0, 0], right: [0, 0, 0, 0, 0, 0, 0] },
  bend: { left: [0, -1, -1, -1, -1, 0, 0], right: [0, 1, 1, 1, 1, 0, 0] },
  step: { left: [0, 0, -1, -1, -2, -2, -2], right: [0, 0, 0, 0, 0, 0, 0] },
  // Running man: one heel slides out while the other knee comes up.
  run: { left: [0, 0, -1, -1, -2, -3, -3], right: [0, 0, 0, 1, 1, 1, 1], lift: [0, 2] },
  // Heel-toe: heels swung out, then toes swung in.
  heels: { left: [0, 0, 0, -1, -1, -2, -2], right: [0, 0, 0, 1, 1, 2, 2] },
  toes: { left: [0, 0, 0, 0, 0, 1, 1], right: [0, 0, 0, 0, 0, -1, -1] },
};

const liftOf = (legs: LegsKey): readonly [number, number] => LEG_SWING[legs].lift ?? [0, 0];

// The last row of the lower body each bottom covers; bare legs below.
const COVER: Readonly<Record<Bottom, number>> = { cargo: 29, trousers: 29, shorts: 25, skirt: 24, dress: 24 };
const LEG_TOP = 23;

type Span = readonly [number, number];

const legRows = (look: Look, legs: LegsKey, chest: readonly [number, number]): { l: Span[]; r: Span[] } => {
  const [left, right] = chest;
  const swing = LEG_SWING[legs];
  const baggy = look.bottom === 'cargo' ? 1 : 0;
  const l: Span[] = [];
  const r: Span[] = [];
  for (let row = 0; row < 7; row += 1) {
    const y = LEG_TOP + row;
    const inset = y > COVER[look.bottom] ? 1 : 0;
    const flare = y >= 27 ? baggy : 0;
    const ls = swing.left[row] ?? 0;
    const rs = swing.right[row] ?? 0;
    l.push([left + ls - flare + inset, 9 + ls - inset]);
    r.push([10 + rs + inset, right + rs + flare - inset]);
  }
  return { l, r };
};

const lowerBody = (look: Look, legs: LegsKey, chest: readonly [number, number]): Part => {
  const [left, right] = chest;
  const mask: Mask = new Map();
  const cloth = look.bottom === 'dress' ? look.topColour : look.bottomColour;
  rect(mask, left, right, 22, 22, cloth);
  const rows = legRows(look, legs, chest);
  const [liftL, liftR] = liftOf(legs);
  rows.l.forEach(([x0, x1], row) => {
    if (row >= 7 - liftL) return;
    const y = LEG_TOP + row;
    // A one-pixel gap between the legs below the crotch.
    rect(mask, x0, row === 0 ? x1 : x1 - 1, y, y, y > COVER[look.bottom] ? look.skin : cloth);
  });
  rows.r.forEach(([x0, x1], row) => {
    if (row >= 7 - liftR) return;
    const y = LEG_TOP + row;
    rect(mask, x0, x1, y, y, y > COVER[look.bottom] ? look.skin : cloth);
  });
  const part = shade(mask);
  // Waistband.
  for (let x = left; x <= right; x += 1) tint(part, x, 22, x === right ? 1 : 2);
  const lMid = rows.l[3];
  const rMid = rows.r[3];
  const lAnkle = liftL === 0 ? rows.l[6] : undefined;
  const rAnkle = liftR === 0 ? rows.r[6] : undefined;
  if (look.bottom === 'cargo' && lMid && rMid && lAnkle && rAnkle) {
    // Thigh pockets with flaps, and gathered cuffs.
    [lMid[0], lMid[0] + 1].forEach((x) => {
      tint(part, x, 25, 4);
      tint(part, x, 26, 2);
    });
    [rMid[1] - 1, rMid[1]].forEach((x) => {
      tint(part, x, 25, 3);
      tint(part, x, 26, 1);
    });
    for (let x = lAnkle[0]; x < lAnkle[1]; x += 1) tint(part, x, 29, 2);
    for (let x = rAnkle[0]; x <= rAnkle[1]; x += 1) tint(part, x, 29, 2);
  }
  if (look.bottom === 'trousers') {
    // Pressed creases.
    rows.l.forEach(([x0], row) => tint(part, x0 + 1, LEG_TOP + row, 4));
    rows.r.forEach(([x0], row) => tint(part, x0 + 1, LEG_TOP + row, 4));
  }
  if (look.bottom === 'shorts' && lAnkle && rAnkle) {
    // White sports socks.
    for (let x = lAnkle[0]; x < lAnkle[1]; x += 1) tint(part, x, 29, x === lAnkle[1] - 1 ? 2 : 4, CLOTH.white);
    for (let x = rAnkle[0]; x <= rAnkle[1]; x += 1) tint(part, x, 29, x === rAnkle[1] ? 2 : 4, CLOTH.white);
  }
  return part;
};

const shoes = (look: Look, legs: LegsKey, chest: readonly [number, number]): Part => {
  const rows = legRows(look, legs, chest);
  const [liftL, liftR] = liftOf(legs);
  const lAnkle = rows.l[6 - liftL] ?? [chest[0], 8];
  const rAnkle = rows.r[6 - liftR] ?? [11, chest[1]];
  const mask: Mask = new Map();
  const boot = look.footwear === 'boot';
  // Chunky trainers: an upper, then a white midsole. Boots come up over the ankle on a dark sole.
  // A lifted foot is drawn higher up.
  const foot = (x0: number, x1: number, up: number): void => {
    rect(mask, x0 + (boot ? 1 : 0), x1 - (boot ? 1 : 0), (boot ? 28 : 30) - up, 29 - up, look.shoes);
    rect(mask, x0, x1, 30 - up, 31 - up, look.shoes);
    rect(mask, x0, x1, 32 - up, 32 - up, boot ? CLOTH.leather : CLOTH.sole);
  };
  const l0 = lAnkle[0] - 1;
  const l1 = Math.max(lAnkle[1] - 1, lAnkle[0] + 2);
  const r0 = Math.min(rAnkle[0], rAnkle[1] - 2);
  const r1 = rAnkle[1] + 1;
  foot(l0, l1, liftL);
  foot(r0, r1, liftR);
  const part = shade(mask, true);
  if (boot) {
    // A strap across each boot.
    for (let x = l0 + 1; x < l1; x += 1) tint(part, x, 29 - liftL, 1);
    for (let x = r0 + 1; x < r1; x += 1) tint(part, x, 29 - liftR, 1);
    return part;
  }
  // Laces catching the light.
  tint(part, l0 + 2, 30 - liftL, 5);
  tint(part, r1 - 2, 30 - liftR, 5);
  return part;
};

// A belt across the waist, with a gold buckle in the middle.
const belt = (look: Look, chest: readonly [number, number]): Part | null => {
  if (!look.belt || look.bottom === 'dress') return null;
  const [left, right] = chest;
  const part: Part = new Map();
  for (let x = left; x <= right; x += 1) put(part, x, 22, { ramp: CLOTH.leather, step: x === right ? 1 : 3 });
  put(part, 9, 22, { ramp: CLOTH.gold, step: 5 });
  put(part, 10, 22, { ramp: CLOTH.gold, step: 3 });
  return part;
};

// The outer layer's length: a bomber stops at the waist with a ribbed hem, a blazer runs past the hips.
const OUTER_HEM: Readonly<Record<Exclude<Outer, 'none'>, number>> = { bomber: 22, blazer: 25 };

// An open jacket over the top: two front panels, so the top shows down the middle.
const outerLayer = (look: Look, chest: readonly [number, number]): Part | null => {
  if (look.outer === 'none') return null;
  const [left, right] = chest;
  const hem = OUTER_HEM[look.outer];
  const ramp = look.outerColour;
  const mask: Mask = new Map();
  rect(mask, left - 1, left + 1, 14, hem, ramp);
  rect(mask, right - 1, right + 1, 14, hem, ramp);
  const part = shade(mask, look.outer === 'bomber');
  for (let r = 14; r <= hem; r += 1) {
    // The inside edges of the panels, in shadow.
    tint(part, left + 1, r, 2);
    tint(part, right - 1, r, 1);
  }
  if (look.outer === 'bomber') {
    for (let x = left - 1; x <= right + 1; x += 1) tint(part, x, hem, x <= left + 1 ? 2 : 1);
  } else {
    // Lapels catching the light, and a button.
    [14, 15, 16].forEach((r) => tint(part, left + 1, r, 5));
    [14, 15, 16].forEach((r) => tint(part, right - 1, r, 4));
    tint(part, left + 1, 20, 1, CLOTH.metal);
  }
  return part;
};

const trunk = (look: Look, chest: readonly [number, number]): Part => {
  const [left, right] = chest;
  const mask: Mask = new Map();
  const cloth = look.topColour;
  // Neck, then the torso from the shoulders to the waist.
  rect(mask, 8, 11, 13, 13, look.skin);
  rect(mask, left, right, 14, 21, cloth);
  switch (look.top) {
    case 'tee':
      rect(mask, 9, 10, 14, 14, look.skin);
      break;
    case 'crop':
      rect(mask, 9, 10, 14, 14, look.skin);
      rect(mask, left, right, 19, 21, look.skin);
      break;
    case 'mesh':
      rect(mask, 8, 11, 14, 14, look.skin);
      break;
    case 'slip':
      rect(mask, left, right, 14, 15, look.skin);
      put(mask, left + 1, 14, cloth);
      put(mask, right - 1, 14, cloth);
      put(mask, left + 1, 15, cloth);
      put(mask, right - 1, 15, cloth);
      break;
    case 'tank':
      rect(mask, left, right, 14, 15, look.skin);
      rect(mask, left + 1, left + 2, 14, 15, cloth);
      rect(mask, right - 2, right - 1, 14, 15, cloth);
      break;
    case 'jacket':
    case 'shirt':
      break;
  }
  const part = shade(mask, look.top === 'slip' || look.top === 'jacket');
  // Shadow under the chin.
  for (let x = 8; x <= 11; x += 1) tint(part, x, 13, 2);
  switch (look.top) {
    case 'tee':
    case 'crop':
      // Ribbed collar and folds under the arms.
      tint(part, 8, 14, 1);
      tint(part, 11, 14, 1);
      tint(part, left + 1, 18, 2);
      tint(part, right - 2, 17, 2);
      tint(part, right - 2, 18, 2);
      if (look.top === 'tee') for (let x = left; x <= right; x += 1) tint(part, x, 21, x === right ? 1 : 2);
      break;
    case 'mesh':
      for (let r = 15; r <= 20; r += 1) {
        for (let x = left; x < right; x += 1) {
          const i = cell(x, r);
          if (i !== null && (x + r) % 2 === 1) part.set(i, { ramp: meshHoles(look), step: x >= right - 1 ? 2 : 3 });
        }
      }
      for (let x = left; x <= right; x += 1) tint(part, x, 21, 1, cloth);
      break;
    case 'slip':
      // Satin folds catching the light.
      for (let x = left + 2; x <= right - 2; x += 1) tint(part, x, 16, x % 2 === 0 ? 5 : 4);
      for (let r = 17; r <= 21; r += 1) tint(part, left + 2, r, 4);
      for (let r = 18; r <= 21; r += 1) tint(part, right - 2, r, 2);
      break;
    case 'tank':
      for (let r = 16; r <= 21; r += 1) tint(part, right - 1, r, 2);
      break;
    case 'jacket':
      // Zip, collar and pocket welts.
      for (let r = 15; r <= 21; r += 1) tint(part, 10, r, r % 2 === 0 ? 5 : 1);
      tint(part, 9, 14, 4);
      tint(part, 10, 14, 4);
      tint(part, 8, 14, 1);
      tint(part, 11, 14, 1);
      [left + 1, left + 2, right - 2, right - 1].forEach((x) => tint(part, x, 19, 1));
      break;
    case 'shirt':
      // Collar points and buttons.
      tint(part, 8, 14, 5);
      tint(part, 11, 14, 4);
      tint(part, 9, 14, 2);
      tint(part, 10, 14, 2);
      [16, 18, 20].forEach((r) => tint(part, 10, r, 1));
      for (let r = 15; r <= 21; r += 1) tint(part, right - 1, r, 2);
      break;
  }
  if (look.vest) {
    const v = CLOTH.black;
    for (let r = 15; r <= 21; r += 1) {
      tint(part, left, r, 4, v);
      tint(part, left + 1, r, 3, v);
      tint(part, left + 2, r, r >= 17 ? 3 : 4, v);
      tint(part, right - 2, r, r >= 17 ? 2 : 3, v);
      tint(part, right - 1, r, 2, v);
      tint(part, right, r, 1, v);
    }
  }
  if (look.print && (look.top === 'tee' || look.top === 'crop')) {
    // A small chest graphic of bars.
    const ink = solid(look.print);
    const dark = solid(mix(look.print, '#090d20', 0.45));
    [left + 2, left + 3, right - 3, right - 2].forEach((x, k) => tint(part, x, 16, 3, k % 2 === 0 ? ink : dark));
    for (let x = left + 2; x <= right - 2; x += 1) tint(part, x, 17, 3, x % 2 === 0 ? ink : dark);
  }
  if (look.harness) {
    const strap = CLOTH.leather;
    for (let r = 14; r <= 21; r += 1) {
      tint(part, left + 2, r, 3, strap);
      tint(part, right - 2, r, 2, strap);
    }
    for (let x = left; x <= right; x += 1) tint(part, x, 18, x <= left + 1 ? 4 : 3, strap);
    tint(part, 9, 18, 5, CLOTH.metal);
    tint(part, 10, 18, 2, CLOTH.metal);
  }
  return part;
};

const skirt = (look: Look, chest: readonly [number, number]): Part | null => {
  if (look.bottom !== 'skirt' && look.bottom !== 'dress') return null;
  const [left, right] = chest;
  const ramp = look.bottom === 'dress' ? look.topColour : look.bottomColour;
  const mask: Mask = new Map();
  const hem = look.bottom === 'dress' ? 27 : 25;
  rect(mask, left, right, 22, 22, ramp);
  rect(mask, left - 1, right + 1, 23, hem - 1, ramp);
  rect(mask, left - 2, right + 2, hem, hem, ramp);
  const part = shade(mask, look.bottom === 'dress');
  // Pleats or satin folds.
  if (look.bottom === 'skirt') {
    for (let r = 23; r <= hem; r += 1) {
      tint(part, left + 1, r, 4);
      tint(part, left + 3, r, 2);
      tint(part, right - 1, r, 2);
    }
  } else {
    for (let r = 24; r <= hem; r += 1) tint(part, left, r, 5);
    for (let r = 25; r <= hem; r += 1) tint(part, right - 1, r, 2);
  }
  return part;
};

const head = (look: Look): Part => {
  const mask: Mask = new Map();
  HEAD.forEach((row, r) => {
    for (let x = 0; x < row.length; x += 1) if (row.charAt(x) === 'x') put(mask, x, r, look.skin);
  });
  const part = shade(mask);
  tint(part, 3, 8, 2);
  tint(part, 16, 8, 1);
  return part;
};

// Eyes, brows, nose, mouth and blush, drawn after the hair onto any face pixel still showing.
const faceDetails = (look: Look, canvas: Canvas): void => {
  const set = (x: number, r: number, colour: string): void => {
    const i = cell(x, r);
    if (i === null || canvas.owner[i] !== look.skin) return;
    write(canvas, i, colour, look.skin);
  };
  const lash = mix(look.hairColour[0], '#090d20', 0.3);
  const irisDeep = mix(look.eyes, '#090d20', 0.55);
  // Cast shadow on the forehead under the fringe.
  for (let x = 4; x <= 15; x += 1) {
    for (let r = 1; r <= 8; r += 1) {
      const i = cell(x, r);
      const above = cell(x, r - 1);
      if (i === null || above === null) continue;
      if (canvas.owner[i] === look.skin && canvas.owner[above] === look.hairColour) write(canvas, i, look.skin[2], look.skin);
    }
  }
  // Brows, thick and expressive.
  [6, 7, 12, 13].forEach((x) => set(x, 6, look.hairColour[1]));
  set(5, 7, lash);
  set(14, 7, lash);
  // Eyes: a lash line, then a glint beside the iris, then the deep iris.
  [6, 12].forEach((x) => {
    set(x, 7, lash);
    set(x + 1, 7, lash);
    set(x, 8, PALETTE.white);
    set(x + 1, 8, look.eyes);
    set(x, 9, irisDeep);
    set(x + 1, 9, irisDeep);
  });
  // Nose shadow, mouth and blush.
  set(10, 10, look.skin[2]);
  set(9, 11, look.skin[1]);
  set(10, 11, look.skin[1]);
  const blush = mix(look.skin[3], '#d83b80', 0.3);
  set(5, 10, blush);
  set(14, 10, blush);
};

const SHAKER: Sprite = ['.WG.', '.GD.', '.GD.', '.DD.'];

// ---------- Hair, hats and overlays ----------

const hairLetters = (h: Shades): Record<string, Px> => ({
  d: { ramp: h, step: 1 },
  h: { ramp: h, step: 2 },
  H: { ramp: h, step: 3 },
  i: { ramp: h, step: 4 },
  s: { ramp: h, step: 5 },
});

const hatLetters = (h: Shades): Record<string, Px> => ({
  x: { ramp: h, step: 1 },
  a: { ramp: h, step: 2 },
  A: { ramp: h, step: 3 },
  Z: { ramp: h, step: 4 },
  k: { ramp: CLOTH.leather, step: 2 },
  Y: { ramp: CLOTH.gold, step: 4 },
});

// Letters from the fixed colour list (K, W, G, D, Y and so on), each drawn in its one colour.
const inkLetters = (grid: Sprite): Record<string, Px> => {
  const out: Record<string, Px> = {};
  grid.join('').split('').forEach((ch) => {
    const key = INK[ch];
    if (key !== undefined) out[ch] = { ramp: solid(PALETTE[key]), step: 3 };
  });
  return out;
};

// Layers that move with the head when it nods or shakes, above the neck only.
const HEAD_LAYERS: ReadonlySet<LayerKey> = new Set<LayerKey>(['head', 'hair', 'hat', 'face', 'accessories']);
const NECK_Y = 13 + Y0;

const nudge = (pixels: readonly (string | null)[], dx: number, dy: number): (string | null)[] => {
  const out = pixels.map((colour, i) => (Math.floor(i / W) < NECK_Y ? null : colour));
  pixels.forEach((colour, i) => {
    const y = Math.floor(i / W);
    if (colour === null || y >= NECK_Y) return;
    const x = i % W;
    const nx = x + dx;
    const ny = y + dy;
    if (nx >= 0 && nx < W && ny >= 0 && ny < H) out[ny * W + nx] = colour;
  });
  return out;
};

// Where a prop's anchor sits: the top-left pixel of a hand, or the top of the head.
const anchorFor = (anchor: 'right' | 'left' | 'head', pose: ArmPose, shoulder: number): readonly [number, number] => {
  if (anchor === 'head') return [0, 0];
  const points = stamps(anchor === 'right' ? pose.right : pose.left, shoulder);
  const [hx, hr] = points[points.length - 1] ?? [shoulder, 21];
  return anchor === 'right' ? [W - 2 - hx, hr] : [hx, hr];
};

const drawProp = (canvas: Canvas, prop: PropKey, pose: ArmPose, shoulder: number): void => {
  const art = PROPS[prop];
  const [ax, ar] = anchorFor(art.anchor, pose, shoulder);
  const letters = inkLetters(art.grid);
  art.grid.forEach((row, r) => {
    for (let c = 0; c < row.length; c += 1) {
      const px = letters[row.charAt(c)];
      const i = cell(ax + art.dx + c, ar + art.dy + r);
      if (px && i !== null) write(canvas, i, px.ramp[3], null);
    }
  });
};

// One frame of a person as separate layers, bottom first. Drawing them in order gives
// personPixels. A look editor can redraw one layer after changing only the fields it uses.
// A prop marked behind comes before the arms instead of after them.
export const personLayers = (
  look: Look,
  torso: TorsoKey,
  legs: LegsKey,
  flip: boolean,
  overlays: readonly OverlayKey[],
  prop: PropKey | null = null,
  headShift: readonly [number, number] = [0, 0],
): Layer[] => {
  const canvas: Canvas = {
    colour: Array.from({ length: W * H }, () => null),
    owner: Array.from({ length: W * H }, () => null),
    layers: [],
  };
  const chest = CHEST[look.body];
  const shoulder = chest[0] - 2;
  const hair = hairLetters(look.hairColour);
  const back = HAIR_BACK[look.hair];
  begin(canvas, 'hairBack');
  if (back && look.hat === 'none') paint(canvas, fromGrid(back[0], back[1], { ...hair, ...inkLetters(back[1]) }), 'outer');
  begin(canvas, 'legs');
  paint(canvas, lowerBody(look, legs, chest), 'full');
  begin(canvas, 'shoes');
  paint(canvas, shoes(look, legs, chest), 'outer');
  begin(canvas, 'top');
  paint(canvas, trunk(look, chest), 'full');
  begin(canvas, 'skirt');
  const dress = skirt(look, chest);
  if (dress) paint(canvas, dress, 'outer');
  begin(canvas, 'belt');
  const strap = belt(look, chest);
  if (strap) paint(canvas, strap, 'outer');
  begin(canvas, 'outer');
  const jacket = outerLayer(look, chest);
  if (jacket) paint(canvas, jacket, 'outer');
  begin(canvas, 'head');
  paint(canvas, head(look), 'full');
  begin(canvas, 'hair');
  if (look.hat === 'none' || look.hat === 'bucket') {
    const style: HairStyle = look.hat === 'bucket' && (look.hair === 'afro' || look.hair === 'buns') ? 'bob' : look.hair;
    const [top, grid] = HAIR_FRONT[style];
    paint(canvas, fromGrid(top, grid, hair), 'outer');
  }
  begin(canvas, 'hat');
  if (look.hat !== 'none') {
    const [top, grid] = HATS[look.hat];
    paint(canvas, fromGrid(top, grid, hatLetters(look.hatColour)), 'full');
  }
  begin(canvas, 'face');
  faceDetails(look, canvas);
  const pose = ARMS[torso];
  const behind = prop !== null && 'behind' in PROPS[prop];
  if (prop !== null && behind) {
    begin(canvas, 'prop');
    drawProp(canvas, prop, pose, shoulder);
  }
  begin(canvas, 'arms');
  paint(canvas, arm(look, pose.left, shoulder, false), 'full');
  paint(canvas, arm(look, pose.right, shoulder, true), 'full');
  if (!behind) begin(canvas, 'prop');
  if (prop !== null && !behind) drawProp(canvas, prop, pose, shoulder);
  else if (prop === null && torso === 'shake') {
    const grid = SHAKER.map((row) => '.'.repeat(W - shoulder - 3) + row);
    paint(canvas, fromGrid(4, grid, inkLetters(grid)), 'full');
  }
  begin(canvas, 'accessories');
  const drawOverlay = (o: OverlayKey): void => {
    const [top, grid] = OVERLAYS[o];
    fromGrid(top, grid, inkLetters(grid)).forEach((px, i) => write(canvas, i, px.ramp[3], null));
  };
  const gold = (x: number, r: number, step: number): void => {
    const i = cell(x, r);
    if (i !== null) write(canvas, i, CLOTH.gold[step] ?? PALETTE.gold, null);
  };
  if (look.chain) {
    gold(8, 14, 3);
    gold(9, 15, 4);
    gold(10, 15, 3);
    gold(11, 14, 2);
    gold(10, 16, 5);
  }
  if (look.earrings) {
    gold(3, 9, 4);
    gold(16, 9, 3);
  }
  if (look.sunglasses && !overlays.includes('shades')) drawOverlay('shades');
  overlays.forEach(drawOverlay);
  const [hx, hy] = headShift;
  const headProp = prop !== null && PROPS[prop].anchor === 'head';
  const layers =
    hx === 0 && hy === 0
      ? canvas.layers
      : canvas.layers.map((layer) =>
          HEAD_LAYERS.has(layer.key) || (layer.key === 'prop' && headProp) ? { key: layer.key, pixels: nudge(layer.pixels, hx, hy) } : layer,
        );
  if (!flip) return layers;
  return layers.map((layer) => ({
    key: layer.key,
    pixels: layer.pixels.map((_, i) => {
      const x = i % W;
      return layer.pixels[i - x + (W - 1 - x)] ?? null;
    }),
  }));
};

// Draws layers in order into one frame, as a colour (or null for clear) per pixel, row by row.
export const flatten = (layers: readonly Layer[]): (string | null)[] => {
  const out: (string | null)[] = Array.from({ length: W * H }, () => null);
  layers.forEach((layer) =>
    layer.pixels.forEach((colour, i) => {
      if (colour !== null) out[i] = colour;
    }),
  );
  return out;
};

// One frame of a person, as a colour (or null for clear) per pixel, row by row.
export const personPixels = (
  look: Look,
  torso: TorsoKey,
  legs: LegsKey,
  flip: boolean,
  overlays: readonly OverlayKey[],
  prop: PropKey | null = null,
  headShift: readonly [number, number] = [0, 0],
): (string | null)[] => capColours(flatten(personLayers(look, torso, legs, flip, overlays, prop, headShift)), MAX_COLOURS);

// The art bible allows 16 colours per character.
const MAX_COLOURS = 16;

// The same, from a Pose.
export const posePixels = (look: Look, pose: Pose, overlays: readonly OverlayKey[] = []): (string | null)[] =>
  personPixels(look, pose.torso, pose.legs, pose.flip, overlays, pose.prop ?? null, pose.head ?? [0, 0]);

// A cache key for a Pose, for the sprite caches.
export const poseKey = (pose: Pose): string =>
  `${pose.torso}|${pose.legs}|${pose.flip ? 1 : 0}|${pose.prop ?? '-'}|${pose.head?.[0] ?? 0},${pose.head?.[1] ?? 0}`;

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
const OUTER_COLOURS: readonly ClothKey[] = ['black', 'olive', 'silver', 'denim', 'orange'];
const SHOE_PICKS: readonly number[] = [0, 0, 0, 1, 1, 2, 3, 4];

export const lookFor = (id: number): Look => {
  const top = choose(DANCER_TOPS, id, 5);
  const bottom: Bottom = top === 'slip' ? 'dress' : choose(DANCER_BOTTOMS, id, 6);
  const hair: HairStyle = choose(HAIR_STYLES, id, 4);
  const dyed = hash(id, 9) % 4 === 0;
  const hairColour = dyed ? choose(HAIR_COLOURS.slice(6), id, 10) : choose(HAIR_COLOURS.slice(0, 6), id, 10);
  const hat: Hat = hair !== 'long' && hair !== 'braids' && hash(id, 11) % 6 === 0 ? 'bucket' : 'none';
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
    topColour: CLOTH[choose(TOP_COLOURS[top], id, 7)],
    bottom,
    bottomColour: CLOTH[choose(BOTTOM_COLOURS[bottom], id, 8)],
    shoes: SHOE_COLOURS[choose(SHOE_PICKS, id, 13)] ?? CLOTH.white,
    footwear: hash(id, 18) % 6 === 0 ? 'boot' : 'trainer',
    outer: top === 'tee' && hash(id, 19) % 5 === 0 ? 'bomber' : 'none',
    outerColour: CLOTH[choose(OUTER_COLOURS, id, 20)],
    harness: (top === 'tank' || top === 'mesh') && hash(id, 14) % 2 === 0,
    vest: false,
    sunglasses: hash(id, 15) % 5 === 0,
    print: (top === 'tee' || top === 'crop') && hash(id, 16) % 2 === 0 ? choose(PRINT_COLOURS, id, 17) : null,
    chain: hash(id, 21) % 7 === 0,
    earrings: hash(id, 22) % 4 === 0,
    belt: false,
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
  footwear: 'trainer',
  outer: 'none',
  outerColour: CLOTH.black,
  harness: false,
  vest: false,
  sunglasses: false,
  print: null,
  chain: false,
  earrings: false,
  belt: false,
  ...parts,
});

export const STAFF = {
  bouncer: staff('bouncer', { body: 'broad', skin: skin(4), hair: 'buzz', top: 'jacket', topColour: CLOTH.charcoal }),
  bouncer2: staff('bouncer2', { body: 'broad', skin: skin(1), hair: 'crop', hairColour: hairOf(1), top: 'jacket', topColour: CLOTH.charcoal }),
  bartender: staff('bartender', { skin: skin(2), hair: 'curtains', hairColour: hairOf(2), top: 'shirt', topColour: CLOTH.white, vest: true }),
  bartender2: staff('bartender2', { body: 'slim', skin: skin(3), hair: 'buns', hairColour: hairOf(0), top: 'shirt', topColour: CLOTH.white, vest: true }),
  dj: staff('dj', { skin: skin(3), hair: 'crop', hairColour: hairOf(6), top: 'tee', print: PALETTE.cyan, bottom: 'cargo', bottomColour: CLOTH.khaki, shoes: SHOE_COLOURS[0] ?? CLOTH.white }),
  host: staff('host', { body: 'slim', skin: skin(0), hair: 'long', hairColour: hairOf(5), top: 'tank', topColour: CLOTH.red }),
  police: staff('police', { skin: skin(1), hair: 'crop', hat: 'police', hatColour: CLOTH.police, top: 'jacket', topColour: CLOTH.police, bottomColour: CLOTH.police }),
  security: staff('security', { body: 'broad', skin: skin(2), hair: 'buzz', top: 'jacket', topColour: CLOTH.charcoal, hat: 'beanie', hatColour: CLOTH.black }),
  vip1: staff('vip1', { body: 'slim', skin: skin(1), hair: 'long', hairColour: hairOf(3), top: 'slip', topColour: CLOTH.gold, bottom: 'dress', shoes: SHOE_COLOURS[3] ?? CLOTH.white }),
  vip2: staff('vip2', { skin: skin(5), hair: 'afro', hairColour: hairOf(0), top: 'shirt', topColour: CLOTH.black, sunglasses: true }),
  // Sweeps the empty club between nights, in plain work clothes.
  cleaner: staff('cleaner', { skin: skin(4), hair: 'bob', hairColour: hairOf(1), hat: 'beanie', hatColour: CLOTH.olive, top: 'tee', topColour: CLOTH.charcoal, bottom: 'cargo', bottomColour: CLOTH.khaki, footwear: 'boot', shoes: SHOE_COLOURS[1] ?? CLOTH.black }),
} as const satisfies Record<string, Look>;

// Staff outfits bought in the shop recolour the door and bar staff.
export const dressed = (look: Look, topColour: Shades | null, level: number): Look =>
  topColour ? { ...look, key: `${look.key}-outfit${level}`, topColour } : look;

// Each owner class's signature look: the class pick shows it, and the look editor starts from it.
// Keys differ from the staff keys, so the scene's sprite cache never mixes them up.
export const CLASS_LOOKS = {
  promoter: staff('class-promoter', { skin: skin(3), hair: 'bob', hairColour: hairOf(6), top: 'tee', topColour: CLOTH.black, outer: 'bomber', outerColour: CLOTH.purple, bottom: 'cargo', bottomColour: CLOTH.black, shoes: SHOE_COLOURS[0] ?? CLOTH.white, chain: true }),
  dj: staff('class-dj', { skin: skin(4), hair: 'braids', hairColour: hairOf(7), top: 'tee', topColour: CLOTH.black, print: PALETTE.lime, bottom: 'cargo', bottomColour: CLOTH.olive, shoes: SHOE_COLOURS[4] ?? CLOTH.white, earrings: true }),
  bouncer: staff('class-bouncer', { body: 'broad', skin: skin(5), hair: 'buzz', top: 'jacket', topColour: CLOTH.black, bottom: 'trousers', bottomColour: CLOTH.charcoal, footwear: 'boot', sunglasses: true }),
  bartender: staff('class-bartender', { skin: skin(2), hair: 'curtains', hairColour: hairOf(2), top: 'shirt', topColour: CLOTH.white, vest: true, bottom: 'trousers', bottomColour: CLOTH.black, belt: true }),
  trustfund: staff('class-trustfund', { body: 'slim', skin: skin(0), hair: 'long', hairColour: hairOf(4), top: 'slip', topColour: CLOTH.black, outer: 'blazer', outerColour: CLOTH.champagne, bottom: 'dress', shoes: SHOE_COLOURS[3] ?? CLOTH.white, earrings: true }),
  raver: staff('class-raver', { body: 'slim', skin: skin(1), hair: 'buns', hairColour: hairOf(7), top: 'mesh', topColour: CLOTH.black, harness: true, bottom: 'cargo', bottomColour: CLOTH.white, shoes: SHOE_COLOURS[4] ?? CLOTH.white, footwear: 'boot' }),
  influencer: staff('class-influencer', { skin: skin(3), hair: 'long', hairColour: hairOf(8), top: 'crop', topColour: CLOTH.pink, print: PALETTE.white, bottom: 'skirt', bottomColour: CLOTH.silver, shoes: SHOE_COLOURS[0] ?? CLOTH.white, sunglasses: true, earrings: true, belt: true }),
} as const satisfies Record<ClassId, Look>;
