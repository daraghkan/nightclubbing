// Pixel art: Copyright (c) 2026 Daragh Kan. All rights reserved.
// This file is artwork drawn in code. It is not covered by the AGPL-3.0 licence of the rest of
// the code; see TRADEMARKS.md.

// Builds the club's people as 16-bit console RPG sprites from stacked layers: hair, head and
// face, top, jacket, bottoms, footwear and accessories. Each material has a six-step ramp lit
// from the top left, and each part is outlined in the darkest colour of its own ramp.

import {
  BODIES,
  CLOTH,
  EYE_COLOURS,
  HAIR_BACK,
  HAIR_COLOURS,
  HAIR_FRONT,
  HAIR_STYLES,
  HAIR_TEXTURE,
  HATS,
  INK,
  OVERLAYS,
  PALETTE,
  PERSON_HEIGHT,
  PERSON_WIDTH,
  PRINT_COLOURS,
  SHOE_COLOURS,
  SKIN_TONES,
} from './sprites';
import type { ClassId } from '../data/classes';
import type { Bottom, ClothKey, Hat, HairStyle, Look, OverlayKey, Shades, Sprite, Top } from './sprites';

export type TorsoKey = 'idle' | 'armsUp' | 'point' | 'clap' | 'crossed' | 'shake' | 'roof' | 'fist';
export type LegsKey = 'stand' | 'bend' | 'step';

const W = PERSON_WIDTH;
const H = PERSON_HEIGHT;

// Where everything sits, in rows from the top of the head and in frame columns. The figure is
// symmetrical about the line between columns 15 and 16.
const G = {
  // Frame row of the top of the head, leaving room above for big hair, hats and raised hands.
  y0: 4,
  neckRows: [15, 16],
  neckCols: [13, 18],
  shoulder: 17,
  hem: 28,
  waistband: 29,
  legTop: 30,
  legRows: 9,
  shoeTop: 39,
  sole: 41,
  tread: 42,
  brow: 7,
  eye: 8,
  nose: 12,
  mouth: 14,
} as const;

// Left and right edge columns of the chest for each body shape.
const CHEST: Readonly<Record<Look['body'], readonly [number, number]>> = {
  slim: [10, 21],
  mid: [9, 22],
  broad: [7, 24],
};

const mirrorX = (x: number): number => W - 1 - x;

// A cell of a part: its ramp and the step of the ramp it shows.
interface Px {
  ramp: Shades;
  step: number;
}
type Part = Map<number, Px>;
type Mask = Map<number, Shades>;
type Outline = 'full' | 'outer';

const cell = (x: number, r: number): number | null => {
  const y = r + G.y0;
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

// Adds or recolours a cell, whether or not the part covered it.
const stamp = (part: Part, x: number, r: number, step: number, ramp: Shades): void => {
  const i = cell(x, r);
  if (i !== null) part.set(i, { ramp, step });
};

const stepAt = (part: Part, x: number, r: number): number | null => part.get(cell(x, r) ?? -1)?.step ?? null;

// How many cells of the mask run on from cell i in direction d, up to a limit.
const run = (mask: ReadonlyMap<number, unknown>, i: number, d: number, limit: number): number => {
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
    const toRight = run(mask, i, 1, 5);
    const toLeft = run(mask, i, -1, 5);
    const below = run(mask, i, W, 5);
    const above = run(mask, i, -W, 5);
    const wide = toLeft + toRight >= 5;
    let step = 3;
    if (toRight === 0 && below === 0) step = 1;
    else if (toRight === 0 || below === 0) step = 2;
    else if (wide && toRight <= 1) step = 2;
    else if (toLeft === 0 || above === 0) step = 4;
    else if (sheen && toLeft === 1 && above <= 2) step = 5;
    part.set(i, { ramp, step });
  });
  return part;
};

// Reads a half silhouette (16 columns) and mirrors it to the full width.
const halfMask = (top: number, grid: Sprite, ramp: Shades, ch = 'x'): Mask => {
  const mask: Mask = new Map();
  grid.forEach((row, r) => {
    for (let x = 0; x < row.length; x += 1) {
      if (row.charAt(x) !== ch) continue;
      put(mask, x, top + r, ramp);
      put(mask, mirrorX(x), top + r, ramp);
    }
  });
  return mask;
};

// Fixed colours for overlays and trims, as a one-colour ramp.
const solid = (colour: string): Shades => [colour, colour, colour, colour, colour, colour];

const mix = (a: string, b: string, t: number): string => {
  const ch = (h: string, i: number): number => Number.parseInt(h.slice(i, i + 2), 16);
  const out = [1, 3, 5].map((i) => Math.round(ch(a, i) * (1 - t) + ch(b, i) * t).toString(16).padStart(2, '0'));
  return `#${out.join('')}`;
};

const inkLetters = (grid: Sprite): Record<string, Px> => {
  const out: Record<string, Px> = {};
  grid.join('').split('').forEach((ch) => {
    const key = INK[ch];
    if (key !== undefined) out[ch] = { ramp: solid(PALETTE[key]), step: 3 };
  });
  return out;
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

// ---------- Layers ----------

// The layers a person is drawn in, bottom first, and the look fields each one uses:
// hairBack and hair (hair, hairColour), legs (bottom, bottomColour, skin), shoes (footwear,
// shoes, shoeTrim), top (top, topColour, print, vest, harness), skirt (bottom, bottomColour or
// topColour for a dress), belt (belt, chain), outer (outer, outerColour), head (skin), hat (hat,
// hatColour), face (eyes, skin, hairColour), arms (skin, and the sleeves of the top or jacket),
// prop (what the hands hold) and accessories (sunglasses, neck, earrings, overlays).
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

// ---------- Head and face ----------

const HEAD: Sprite = [
  '............xxxxxxxx............',
  '..........xxxxxxxxxxxx..........',
  '.........xxxxxxxxxxxxxx.........',
  '........xxxxxxxxxxxxxxxx........',
  '........xxxxxxxxxxxxxxxx........',
  '........xxxxxxxxxxxxxxxx........',
  '........xxxxxxxxxxxxxxxx........',
  '........xxxxxxxxxxxxxxxx........',
  '........xxxxxxxxxxxxxxxx........',
  '.......xxxxxxxxxxxxxxxxxx.......',
  '.......xxxxxxxxxxxxxxxxxx.......',
  '.......xxxxxxxxxxxxxxxxxx.......',
  '........xxxxxxxxxxxxxxxx........',
  '.........xxxxxxxxxxxxxx.........',
  '..........xxxxxxxxxxxx..........',
  '............xxxxxxxx............',
];

const head = (look: Look): Part => {
  const mask: Mask = new Map();
  HEAD.forEach((row, r) => {
    for (let x = 0; x < row.length; x += 1) if (row.charAt(x) === 'x') put(mask, x, r, look.skin);
  });
  const part = shade(mask);
  // Ears: an inner fold.
  tint(part, 7, 10, 2);
  tint(part, 24, 10, 1);
  // Cheek modelling on the shadow side.
  [10, 11, 12].forEach((r) => tint(part, 22, r, 2));
  return part;
};

// Eyes, brows, nose, mouth and blush, drawn after the hair onto any face pixel still showing.
const faceDetails = (look: Look, canvas: Canvas, open: boolean): void => {
  const set = (x: number, r: number, colour: string): void => {
    const i = cell(x, r);
    if (i === null || canvas.owner[i] !== look.skin) return;
    write(canvas, i, colour, look.skin);
  };
  // Cast shadow on the forehead and temples under the hair.
  for (let x = 7; x <= 24; x += 1) {
    for (let r = 0; r <= 12; r += 1) {
      const i = cell(x, r);
      const above = cell(x, r - 1);
      if (i === null || above === null) continue;
      if (canvas.owner[i] === look.skin && canvas.owner[above] === look.hairColour) write(canvas, i, look.skin[2], look.skin);
    }
  }
  const lash = mix(look.hairColour[0], '#000000', 0.4);
  const brow = mix(look.hairColour[1], '#000000', 0.2);
  const irisDeep = mix(look.eyes, '#000000', 0.55);
  const irisLight = mix(look.eyes, '#ffffff', 0.25);
  // Brows, with a lit brow bone above the inner end.
  [10, 11, 12, 19, 20, 21].forEach((x) => set(x, G.brow, brow));
  set(12, G.brow - 1, look.skin[4]);
  set(19, G.brow - 1, look.skin[4]);
  // Eyes: a lash line with a flick at the outer corner, a glint on the side nearer the light,
  // the iris, then the deep iris and a soft lower lid.
  const eye = (x0: number, flick: number): void => {
    [x0, x0 + 1, x0 + 2, flick].forEach((x) => set(x, G.eye, lash));
    set(x0, G.eye + 1, PALETTE.white);
    set(x0 + 1, G.eye + 1, look.eyes);
    set(x0 + 2, G.eye + 1, irisDeep);
    set(x0, G.eye + 2, irisLight);
    set(x0 + 1, G.eye + 2, irisDeep);
    set(x0 + 2, G.eye + 2, irisDeep);
    set(x0 + 1, G.eye + 3, look.skin[2]);
  };
  eye(10, 9);
  eye(19, 22);
  // Nose: a highlight on the bridge and a shadow beside the tip.
  set(15, G.nose - 1, look.skin[4]);
  set(16, G.nose, look.skin[2]);
  set(16, G.nose + 1, look.skin[1]);
  // Mouth: a small smile, or open when dancing hard.
  if (open) {
    set(14, G.mouth, look.skin[1]);
    set(15, G.mouth, '#4a1428');
    set(16, G.mouth, '#4a1428');
    set(17, G.mouth, look.skin[1]);
    set(15, G.mouth + 1, '#c8506a');
    set(16, G.mouth + 1, '#a83a58');
  } else {
    set(14, G.mouth - 1, look.skin[2]);
    set(15, G.mouth, look.skin[1]);
    set(16, G.mouth, look.skin[1]);
    set(17, G.mouth - 1, look.skin[2]);
  }
  const blush = mix(look.skin[3], '#e8507a', 0.3);
  [9, 10, 21, 22].forEach((x) => set(x, G.nose, blush));
};

// ---------- Hair and hats ----------

const hairPart = (look: Look, top: number, grid: Sprite, back: boolean): Part => {
  const ramp = look.hairColour;
  const part = shade(halfMask(top, grid, ramp));
  const crown = new Map<number, number>();
  part.forEach((_, i) => {
    const x = i % W;
    const r = (i - x) / W - G.y0;
    const seen = crown.get(x);
    if (seen === undefined || r < seen) crown.set(x, r);
  });
  const texture = HAIR_TEXTURE[look.hair];
  part.forEach((px, i) => {
    const x = i % W;
    const r = (i - x) / W - G.y0;
    const depth = r - (crown.get(x) ?? r);
    let step = px.step;
    if (texture === 'straight') {
      // Locks separated by darker strands, and a glossy highlight band across the crown.
      if (x % 3 === 0 && depth >= 4 && step >= 3) step = 2;
      if (!back && (depth === 2 || depth === 3) && x >= 7 && x <= 19 && step >= 2) step = x <= 14 && depth === 2 ? 5 : 4;
    } else if (texture === 'curls') {
      // Tight curls: clusters with a lit top-left pixel and a shadowed lower edge.
      const row = Math.floor((r + 12) / 3);
      const lx = (x + ([0, 2, 1, 3][row % 4] ?? 0)) % 4;
      const ly = (r + 12) % 3;
      if (lx === 0 && ly === 0 && step >= 2) step = Math.min(5, step + 1);
      else if ((lx === 3 || ly === 2) && step >= 2) step -= 1;
      if (!back && depth <= 3 && x >= 6 && x <= 15 && lx === 1 && ly === 0) step = 5;
    } else if (texture === 'stubble') {
      if ((x + r) % 2 === 0 && step >= 3) step = 2;
      if (depth === 1 && x >= 9 && x <= 14) step = 4;
    } else {
      // Box braids: cornrow lines on the scalp, then twisted braids.
      if (!back && r < 6) {
        if (x % 2 === 0 && step >= 3) step = 2;
        if (depth === 1 && x >= 8 && x <= 13) step = 4;
      } else {
        const twist = (x + r + 12) % 3;
        step = twist === 0 ? 2 : twist === 1 ? 3 : 4;
        if (x % 2 === 1 && twist === 0) step = 1;
      }
    }
    part.set(i, { ramp, step });
  });
  if (back) {
    // Braid ties.
    grid.forEach((row, r) => {
      for (let x = 0; x < row.length; x += 1) {
        if (row.charAt(x) !== 'Y') continue;
        stamp(part, x, top + r, 4, CLOTH.gold);
        stamp(part, mirrorX(x), top + r, 4, CLOTH.gold);
      }
    });
  }
  return part;
};

const hatPart = (look: Look, hat: Exclude<Hat, 'none'>): Part => {
  const [top, grid] = HATS[hat];
  const ramp = look.hatColour;
  const part = shade(halfMask(top, grid, ramp, 'c'), true);
  shade(halfMask(top, grid, ramp, 'b')).forEach((px, i) => {
    const x = i % W;
    // A ribbed cuff on a beanie, a darker band on the other hats.
    const step = hat === 'beanie' && x % 2 === 1 ? px.step : Math.max(1, px.step - 1);
    part.set(i, { ramp, step });
  });
  shade(halfMask(top, grid, ramp, 'r')).forEach((px, i) => part.set(i, px));
  shade(halfMask(top, grid, CLOTH.leather, 'k'), true).forEach((px, i) => part.set(i, px));
  if (hat === 'bucket') {
    // Stitching round the brim.
    for (let x = 5; x <= 26; x += 2) tint(part, x, top + 7, 4);
  }
  if (hat === 'police') {
    // Cap badge and a sheen along the peak.
    stamp(part, 15, top + 4, 5, CLOTH.gold);
    stamp(part, 16, top + 4, 3, CLOTH.gold);
    stamp(part, 15, top + 5, 3, CLOTH.gold);
    stamp(part, 16, top + 5, 2, CLOTH.gold);
    for (let x = 9; x <= 14; x += 1) tint(part, x, top + 6, 5);
  }
  if (hat === 'beanie') {
    // A small label on the cuff.
    stamp(part, 9, top + 7, 5, CLOTH.white);
    stamp(part, 10, top + 7, 4, CLOTH.white);
  }
  return part;
};

// ---------- Arms ----------

// Arm paths, as waypoints for the brush, for the arm on the left of the frame. x is relative to
// the shoulder unless the point is marked absolute. The last stamps are the hand.
type Waypoint = readonly [number, number] | readonly [number, number, 'abs'];
interface ArmPose {
  left: readonly Waypoint[];
  // The arm on the right, written as if it were on the left, then mirrored.
  right: readonly Waypoint[];
}

const DOWN: readonly Waypoint[] = [
  [0, 17],
  [0, 27],
];
const UP: readonly Waypoint[] = [
  [0, 17],
  [-1, 15],
  [-2, 11],
  [-2, 1],
  [-1, -2],
];

const ARMS: Readonly<Record<TorsoKey, ArmPose>> = {
  idle: { left: DOWN, right: DOWN },
  armsUp: { left: UP, right: UP },
  point: {
    left: DOWN,
    right: [
      [0, 17],
      [-1, 15],
      [-3, 10],
      [-4, 3],
    ],
  },
  clap: {
    left: [
      [0, 17],
      [0, 21],
      [3, 24],
      [13, 22, 'abs'],
    ],
    right: [
      [0, 17],
      [0, 21],
      [3, 24],
      [13, 22, 'abs'],
    ],
  },
  crossed: {
    left: [
      [0, 17],
      [0, 21],
      [19, 22, 'abs'],
    ],
    right: [
      [0, 17],
      [0, 22],
      [19, 23, 'abs'],
    ],
  },
  shake: {
    left: DOWN,
    right: [
      [0, 17],
      [-1, 15],
      [-1, 9],
    ],
  },
  roof: {
    left: [
      [0, 17],
      [-3, 15],
      [-3, 9],
      [-1, 3],
    ],
    right: [
      [0, 17],
      [-3, 15],
      [-3, 9],
      [-1, 3],
    ],
  },
  fist: {
    left: [
      [0, 17],
      [-1, 21],
      [2, 25],
    ],
    right: [
      [0, 17],
      [-3, 15],
      [-3, 8],
    ],
  },
};

// Sleeve stamps per top: the rest of the arm is bare. -1 means a long sleeve.
const SLEEVES: Readonly<Record<Top, number>> = {
  tee: 5,
  mesh: -1,
  slip: 0,
  tank: 0,
  crop: 4,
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
  return out.map(([x, r]) => [Math.min(W - 3, Math.max(0, x)), r]);
};

// A diamond fishnet: the cords of the net, with skin showing through the holes between them.
const net = (x: number, r: number): boolean => (x + r) % 3 === 0 || (x - r + 30) % 3 === 0;

// Skin seen through a mesh top, dimmed by the net.
const meshHoles = (look: Look): Shades => {
  const net = (c: string): string => mix(c, look.topColour[2], 0.4);
  const [a, b, c, d, e, f] = look.skin;
  return [net(a), net(b), net(c), net(d), net(e), net(f)];
};

const arm = (look: Look, path: readonly Waypoint[], shoulder: number, mirror: boolean): Part => {
  const mask: Mask = new Map();
  const points = stamps(path, shoulder);
  const jacket = look.outer !== 'none';
  const sleeveCount = jacket || SLEEVES[look.top] < 0 ? points.length - 3 : SLEEVES[look.top];
  const sleeveRamp = jacket ? look.outerColour : look.topColour;
  const mesh = !jacket && look.top === 'mesh';
  const meshCells: number[] = [];
  const cuffs: number[] = [];
  points.forEach(([x, r], i) => {
    const sleeved = i < sleeveCount;
    const ramp = sleeved ? sleeveRamp : look.skin;
    // Sleeves are a pixel wider than the bare arm, on the outside.
    const size = sleeved && !mesh ? 4 : 3;
    for (let dy = 0; dy < 3; dy += 1) {
      for (let dx = 0; dx < size; dx += 1) {
        const bx = size === 4 ? x + dx - 1 : x + dx;
        const at = cell(mirror ? mirrorX(bx) : bx, r + dy);
        if (at === null || (!sleeved && mask.has(at))) continue;
        mask.set(at, ramp);
        if (mesh && sleeved) meshCells.push(at);
        if (sleeved && i === sleeveCount - 1) cuffs.push(at);
      }
    }
  });
  const part = shade(mask, jacket && look.outer === 'bomber');
  meshCells.forEach((i) => {
    const px = part.get(i);
    if (!px) return;
    const x = i % W;
    const y = (i - x) / W;
    if (!net(x, y)) part.set(i, { ramp: meshHoles(look), step: Math.min(3, Math.max(2, px.step)) });
  });
  // Cuffs and hems at the end of the sleeve.
  cuffs.forEach((i) => {
    const px = part.get(i);
    if (px && px.ramp === sleeveRamp) part.set(i, { ramp: px.ramp, step: Math.max(1, px.step - 1) });
  });
  // Knuckles on the hand.
  const hand = points[points.length - 1];
  if (hand) {
    tint(part, mirror ? mirrorX(hand[0] + 2) : hand[0] + 2, hand[1] + 2, 1);
    tint(part, mirror ? mirrorX(hand[0]) : hand[0], hand[1], 4);
  }
  return part;
};

// ---------- Legs and footwear ----------

// Sideways offset of each leg, per row from the top of the thigh to the ankle.
const LEG_SWING: Readonly<Record<LegsKey, { left: readonly number[]; right: readonly number[] }>> = {
  stand: { left: [0, 0, 0, 0, 0, 0, 0, 0, 0], right: [0, 0, 0, 0, 0, 0, 0, 0, 0] },
  bend: { left: [0, -1, -1, -2, -2, -2, -1, -1, 0], right: [0, 1, 1, 2, 2, 2, 1, 1, 0] },
  step: { left: [0, 0, -1, -1, -2, -2, -3, -3, -3], right: [0, 0, 0, 0, 0, 0, 0, 0, 0] },
};

// The last row of the lower body each bottom covers; bare legs below.
const COVER: Readonly<Record<Bottom, number>> = { cargo: 38, trousers: 38, shorts: 33, skirt: 32, dress: 32 };

type Span = readonly [number, number];

const legRows = (look: Look, legs: LegsKey, chest: readonly [number, number]): { l: Span[]; r: Span[] } => {
  const [left, right] = chest;
  const swing = LEG_SWING[legs];
  const baggy = look.bottom === 'cargo' ? 1 : 0;
  const l: Span[] = [];
  const r: Span[] = [];
  for (let row = 0; row < G.legRows; row += 1) {
    const y = G.legTop + row;
    const inset = y > COVER[look.bottom] ? 1 : 0;
    const flare = y >= 34 ? baggy : 0;
    const ls = swing.left[row] ?? 0;
    const rs = swing.right[row] ?? 0;
    l.push([left + ls - flare + inset, 15 + ls - inset]);
    r.push([16 + rs + inset, right + rs + flare - inset]);
  }
  return { l, r };
};

const lowerBody = (look: Look, legs: LegsKey, chest: readonly [number, number]): Part => {
  const [left, right] = chest;
  const mask: Mask = new Map();
  const cloth = look.bottom === 'dress' ? look.topColour : look.bottomColour;
  rect(mask, left, right, G.waistband, G.waistband, cloth);
  const rows = legRows(look, legs, chest);
  rows.l.forEach(([x0, x1], row) => {
    const y = G.legTop + row;
    // A one-pixel gap between the legs below the crotch.
    rect(mask, x0, row === 0 ? x1 : x1 - 1, y, y, y > COVER[look.bottom] ? look.skin : cloth);
  });
  rows.r.forEach(([x0, x1], row) => {
    const y = G.legTop + row;
    rect(mask, x0, x1, y, y, y > COVER[look.bottom] ? look.skin : cloth);
  });
  const part = shade(mask);
  for (let x = left; x <= right; x += 1) tint(part, x, G.waistband, x >= right - 1 ? 1 : 2);
  const at = (side: Span[], row: number): Span => side[row] ?? [left, right];
  if (look.bottom === 'cargo') {
    // Thigh pockets with flaps and a button, knee creases, and gathered cuffs.
    const lp = at(rows.l, 3)[0];
    const rp = at(rows.r, 3)[1];
    for (let x = lp; x <= lp + 2; x += 1) {
      tint(part, x, 33, 4);
      tint(part, x, 34, 2);
      tint(part, x, 36, 2);
    }
    tint(part, lp + 1, 34, 4);
    for (let x = rp - 2; x <= rp; x += 1) {
      tint(part, x, 33, 3);
      tint(part, x, 34, 1);
      tint(part, x, 36, 1);
    }
    tint(part, at(rows.l, 5)[0] + 2, 35, 2);
    tint(part, at(rows.r, 5)[0] + 1, 35, 2);
    for (let x = at(rows.l, 8)[0]; x < at(rows.l, 8)[1]; x += 1) tint(part, x, 38, x % 2 === 0 ? 2 : 1);
    for (let x = at(rows.r, 8)[0]; x <= at(rows.r, 8)[1]; x += 1) tint(part, x, 38, x % 2 === 0 ? 2 : 1);
    tint(part, 15, G.legTop, 2);
  }
  if (look.bottom === 'trousers') {
    // Pressed creases and a fly seam.
    rows.l.forEach(([x0], row) => tint(part, x0 + 2, G.legTop + row, 4));
    rows.r.forEach(([x0], row) => tint(part, x0 + 2, G.legTop + row, 4));
    tint(part, 15, G.legTop, 2);
  }
  if (look.bottom === 'shorts') {
    // Turned-up hems and white sports socks.
    for (let x = at(rows.l, 3)[0]; x < at(rows.l, 3)[1]; x += 1) tint(part, x, 33, 4);
    for (let x = at(rows.r, 3)[0]; x <= at(rows.r, 3)[1]; x += 1) tint(part, x, 33, 2);
    [37, 38].forEach((y) => {
      const ls = at(rows.l, y - G.legTop);
      const rs = at(rows.r, y - G.legTop);
      for (let x = ls[0]; x < ls[1]; x += 1) tint(part, x, y, x === ls[1] - 1 ? 2 : 4, CLOTH.white);
      for (let x = rs[0]; x <= rs[1]; x += 1) tint(part, x, y, x === rs[1] ? 2 : 4, CLOTH.white);
    });
  }
  return part;
};

const shoes = (look: Look, legs: LegsKey, chest: readonly [number, number]): Part => {
  const rows = legRows(look, legs, chest);
  const lAnkle = rows.l[G.legRows - 1] ?? [chest[0], 14];
  const rAnkle = rows.r[G.legRows - 1] ?? [17, chest[1]];
  const mask: Mask = new Map();
  const l0 = lAnkle[0] - 2;
  const l1 = Math.max(lAnkle[1] - 1, lAnkle[0] + 3);
  const r0 = Math.min(rAnkle[0], rAnkle[1] - 3);
  const r1 = rAnkle[1] + 2;
  const boot = look.footwear === 'boot';
  const upper = boot ? CLOTH.leather : look.shoes;
  const sole = boot ? CLOTH.black : CLOTH.sole;
  const foot = (x0: number, x1: number, toeLeft: boolean): void => {
    // The upper rises at the heel and slopes to the toe.
    rect(mask, toeLeft ? x0 + 2 : x0, toeLeft ? x1 : x1 - 2, G.shoeTop, G.shoeTop, upper);
    rect(mask, x0, x1, G.shoeTop + 1, G.sole - 1, upper);
    rect(mask, x0, x1, G.sole, G.sole, sole);
    rect(mask, x0, x1, G.tread, G.tread, boot ? CLOTH.black : CLOTH.silver);
  };
  if (boot) {
    // Boot shafts up the shin.
    rect(mask, lAnkle[0] - 1, lAnkle[1], 35, G.shoeTop - 1, upper);
    rect(mask, rAnkle[0], rAnkle[1] + 1, 35, G.shoeTop - 1, upper);
  }
  foot(l0, l1, true);
  foot(r0, r1, false);
  const part = shade(mask, true);
  if (boot) {
    // Lacing up the front, and chunky tread notches.
    for (let r = 35; r <= G.shoeTop; r += 2) {
      stamp(part, lAnkle[0] + 1, r, 5, CLOTH.metal);
      stamp(part, rAnkle[1] - 1, r, 4, CLOTH.metal);
    }
    for (let x = l0; x <= l1; x += 2) tint(part, x, G.tread, 1);
    for (let x = r0 + 1; x <= r1; x += 2) tint(part, x, G.tread, 1);
  } else {
    const trim = look.shoeTrim;
    // Heel counter and toe cap in the trim colour, laces catching the light, and stitching on
    // the midsole.
    stamp(part, l1, G.shoeTop + 1, 3, trim);
    stamp(part, l1, G.shoeTop + 2, 2, trim);
    stamp(part, r0, G.shoeTop + 1, 4, trim);
    stamp(part, r0, G.shoeTop + 2, 3, trim);
    stamp(part, l0, G.sole - 1, 4, trim);
    stamp(part, l0 + 1, G.sole - 1, 3, trim);
    stamp(part, r1, G.sole - 1, 2, trim);
    stamp(part, r1 - 1, G.sole - 1, 3, trim);
    [l0 + 3, l0 + 4].forEach((x) => tint(part, x, G.shoeTop, 5));
    [r1 - 4, r1 - 3].forEach((x) => tint(part, x, G.shoeTop, 5));
    for (let x = l0 + 1; x < l1; x += 2) tint(part, x, G.sole, 3);
    for (let x = r0 + 1; x < r1; x += 2) tint(part, x, G.sole, 3);
  }
  return part;
};

// ---------- Torso ----------

// A small original chest logo: a diamond with a bar through it.
const LOGO: Sprite = ['..XX..', '.X..X.', 'XXXXXX', '.X..X.', '..XX..'];

const trunk = (look: Look, chest: readonly [number, number]): Part => {
  const [left, right] = chest;
  const mask: Mask = new Map();
  const cloth = look.topColour;
  const [n0, n1] = G.neckCols;
  rect(mask, n0, n1, G.neckRows[0], G.neckRows[1], look.skin);
  rect(mask, left, right, G.shoulder, G.hem, cloth);
  // Sloping shoulders: trim the top corners.
  mask.delete(cell(left, G.shoulder) ?? -1);
  mask.delete(cell(right, G.shoulder) ?? -1);
  const skinRows = (r0: number, r1: number, x0: number, x1: number): void => rect(mask, x0, x1, r0, r1, look.skin);
  switch (look.top) {
    case 'tee':
      skinRows(G.shoulder, G.shoulder, 14, 17);
      break;
    case 'crop':
      skinRows(G.shoulder, G.shoulder, 14, 17);
      skinRows(25, G.hem, left, right);
      break;
    case 'mesh':
      skinRows(G.shoulder, G.shoulder + 1, 13, 18);
      break;
    case 'slip':
      skinRows(G.shoulder, G.shoulder + 2, left + 1, right - 1);
      rect(mask, left + 3, left + 3, G.shoulder, G.shoulder + 2, cloth);
      rect(mask, right - 3, right - 3, G.shoulder, G.shoulder + 2, cloth);
      break;
    case 'tank':
      skinRows(G.shoulder, G.shoulder + 1, left + 1, right - 1);
      rect(mask, left + 2, left + 4, G.shoulder, G.shoulder + 1, cloth);
      rect(mask, right - 4, right - 2, G.shoulder, G.shoulder + 1, cloth);
      break;
    case 'jacket':
    case 'shirt':
      break;
  }
  const part = shade(mask, look.top === 'slip' || look.top === 'jacket');
  // Shadow under the chin.
  for (let x = n0; x <= n1; x += 1) tint(part, x, G.neckRows[1], 2);
  tint(part, n1, G.neckRows[0], 2);
  const crease = (x0: number, r0: number, dx: number, len: number, step: number): void => {
    for (let k = 0; k < len; k += 1) tint(part, x0 + k * dx, r0 + k, step);
  };
  switch (look.top) {
    case 'tee':
    case 'crop':
      // Ribbed collar, folds pulling from the arms, and a hem.
      [13, 18].forEach((x) => tint(part, x, G.shoulder, 1));
      for (let x = 14; x <= 17; x += 1) tint(part, x, G.shoulder + 1, 2);
      crease(left + 1, 21, 1, 3, 2);
      crease(right - 1, 20, -1, 3, 1);
      crease(right - 2, 24, -1, 2, 2);
      if (look.top === 'tee') for (let x = left; x <= right; x += 1) tint(part, x, G.hem, x >= right - 1 ? 1 : 2);
      else {
        for (let x = left; x <= right; x += 1) tint(part, x, 24, x >= right - 1 ? 1 : 2);
        tint(part, 15, 27, 2);
      }
      break;
    case 'mesh':
      for (let r = G.shoulder + 2; r < G.hem; r += 1) {
        for (let x = left; x < right; x += 1) {
          const i = cell(x, r);
          if (i !== null && !net(x, r)) part.set(i, { ramp: meshHoles(look), step: x >= right - 2 ? 2 : 3 });
        }
      }
      for (let x = left; x <= right; x += 1) tint(part, x, G.hem, 1, cloth);
      for (let x = 13; x <= 18; x += 1) tint(part, x, G.shoulder + 2, 2, cloth);
      break;
    case 'slip':
      // Lace trim at the neckline, then satin folds catching the light.
      for (let x = left + 1; x <= right - 1; x += 1) tint(part, x, G.shoulder + 3, x % 2 === 0 ? 4 : 2);
      for (let r = 21; r <= G.hem; r += 1) tint(part, left + 2, r, r <= 22 ? 5 : 4);
      for (let r = 22; r <= G.hem; r += 1) tint(part, right - 3, r, 2);
      crease(left + 4, 24, 1, 3, 4);
      break;
    case 'tank':
      // Ribbed knit.
      for (let r = 19; r <= G.hem; r += 1) for (let x = left + 2; x < right - 1; x += 2) if (stepAt(part, x, r) === 3) tint(part, x, r, 4);
      for (let x = left; x <= right; x += 1) tint(part, x, G.hem, 2);
      break;
    case 'jacket':
      // A track jacket: zip, stand collar, side stripes in the trim colour and pocket welts.
      for (let r = G.shoulder; r <= G.hem; r += 1) {
        if (r % 2 === 0) tint(part, 16, r, 5, CLOTH.metal);
        else tint(part, 16, r, 1);
      }
      for (let x = 13; x <= 18; x += 1) stamp(part, x, G.neckRows[1], x <= 15 ? 4 : 2, cloth);
      for (let r = G.shoulder + 1; r <= G.hem; r += 1) {
        tint(part, left + 1, r, 4, look.shoeTrim);
        tint(part, right - 1, r, 2, look.shoeTrim);
      }
      [left + 3, left + 4, left + 5, right - 5, right - 4, right - 3].forEach((x) => tint(part, x, 25, 1));
      for (let x = left; x <= right; x += 1) tint(part, x, G.hem, x % 2 === 0 ? 2 : 1);
      break;
    case 'shirt':
      // Collar points, a button placket, a chest pocket and a tucked hem.
      stamp(part, 13, G.shoulder, 5, cloth);
      stamp(part, 14, G.shoulder + 1, 5, cloth);
      stamp(part, 18, G.shoulder, 4, cloth);
      stamp(part, 17, G.shoulder + 1, 4, cloth);
      stamp(part, 15, G.shoulder, 2, look.skin);
      stamp(part, 16, G.shoulder, 2, look.skin);
      for (let r = G.shoulder + 2; r <= G.hem; r += 1) tint(part, 16, r, 2);
      [20, 23, 26].forEach((r) => tint(part, 15, r, 5));
      for (let x = left + 2; x <= left + 4; x += 1) tint(part, x, 20, 2);
      for (let r = 20; r <= 22; r += 1) tint(part, left + 4, r, 2);
      crease(right - 2, 22, -1, 3, 2);
      break;
  }
  if (look.vest) {
    const v = CLOTH.black;
    for (let r = G.shoulder + 1; r <= G.hem; r += 1) {
      const reach = r < 22 ? 3 : 4 + Math.min(2, r - 22);
      for (let k = 0; k <= reach; k += 1) {
        tint(part, left + k, r, k === 0 || k === reach ? 4 : 3, v);
        tint(part, right - k, r, k === 0 ? 1 : k === reach ? 3 : 2, v);
      }
    }
    [23, 26].forEach((r) => tint(part, left + 5, r, 5, CLOTH.metal));
  }
  if (look.print && (look.top === 'tee' || look.top === 'crop' || look.top === 'tank')) {
    const ink = solid(look.print);
    const dark = solid(mix(look.print, '#000000', 0.45));
    LOGO.forEach((row, k) => {
      for (let j = 0; j < row.length; j += 1) if (row.charAt(j) === 'X') tint(part, 13 + j, 19 + k, 3, j >= 4 || k >= 3 ? dark : ink);
    });
  }
  if (look.harness) {
    const strap = CLOTH.leather;
    for (let r = G.shoulder; r <= G.hem; r += 1) {
      tint(part, left + 3, r, 3, strap);
      tint(part, right - 3, r, 2, strap);
    }
    for (let x = left; x <= right; x += 1) tint(part, x, 22, x <= left + 2 ? 4 : 3, strap);
    // An O-ring where the straps meet.
    [
      [15, 21, 5],
      [16, 21, 4],
      [14, 22, 4],
      [17, 22, 2],
      [15, 23, 3],
      [16, 23, 2],
    ].forEach(([x = 0, r = 0, s = 3]) => stamp(part, x, r, s, CLOTH.metal));
    stamp(part, 15, 22, 3, look.skin);
    stamp(part, 16, 22, 2, look.skin);
  }
  return part;
};

const skirt = (look: Look, chest: readonly [number, number]): Part | null => {
  if (look.bottom !== 'skirt' && look.bottom !== 'dress') return null;
  const [left, right] = chest;
  const ramp = look.bottom === 'dress' ? look.topColour : look.bottomColour;
  const mask: Mask = new Map();
  const hem = look.bottom === 'dress' ? 36 : 33;
  rect(mask, left, right, G.waistband, G.waistband, ramp);
  rect(mask, left - 1, right + 1, G.waistband + 1, hem - 2, ramp);
  rect(mask, left - 2, right + 2, hem - 1, hem, ramp);
  const part = shade(mask, look.bottom === 'dress');
  if (look.bottom === 'skirt') {
    // Box pleats.
    for (let r = G.waistband + 1; r <= hem; r += 1) {
      for (let x = left; x <= right; x += 3) tint(part, x, r, 2);
      for (let x = left + 1; x <= right; x += 3) tint(part, x, r, 4);
    }
    for (let x = left; x <= right; x += 1) tint(part, x, G.waistband, 2);
  } else {
    // Satin folds falling from the hip.
    for (let r = G.waistband + 1; r <= hem; r += 1) tint(part, left, r, 5);
    for (let r = 31; r <= hem; r += 1) tint(part, left + 4, r, 4);
    for (let r = 32; r <= hem; r += 1) tint(part, right - 2, r, 2);
    for (let x = left - 2; x <= right + 2; x += 3) tint(part, x, hem, 2);
  }
  return part;
};

const belt = (look: Look, chest: readonly [number, number]): Part => {
  const [left, right] = chest;
  const part: Part = new Map();
  if (look.belt) {
    for (let x = left; x <= right; x += 1) stamp(part, x, G.waistband, x <= left + 1 ? 4 : x >= right - 1 ? 2 : 3, CLOTH.leather);
    // A square buckle.
    stamp(part, 14, G.hem, 5, CLOTH.metal);
    stamp(part, 15, G.hem, 4, CLOTH.metal);
    stamp(part, 16, G.hem, 3, CLOTH.metal);
    stamp(part, 14, G.waistband, 4, CLOTH.metal);
    stamp(part, 15, G.waistband, 1, CLOTH.leather);
    stamp(part, 16, G.waistband, 2, CLOTH.metal);
  }
  if (look.chain) {
    // A wallet chain looping from the belt to the back pocket.
    [
      [left, 30, 4],
      [left, 31, 2],
      [left + 1, 32, 3],
      [left + 2, 33, 2],
      [left + 3, 33, 4],
    ].forEach(([x = 0, r = 0, s = 3]) => stamp(part, x, r, s, CLOTH.metal));
  }
  return part;
};

// A jacket worn open over the top, from the shoulders to the hips.
const outer = (look: Look, chest: readonly [number, number]): Part | null => {
  if (look.outer === 'none') return null;
  const [left, right] = chest;
  const ramp = look.outerColour;
  const mask: Mask = new Map();
  const blazer = look.outer === 'blazer';
  const bottom = blazer ? G.waistband + 1 : G.hem;
  // The opening narrows from the collar down to the hem.
  const gapAt = (r: number): number => (blazer ? Math.max(1, 4 - Math.floor((r - G.shoulder) / 2)) : 2);
  for (let r = G.shoulder; r <= bottom; r += 1) {
    rect(mask, left - 1, 15 - gapAt(r), r, r, ramp);
    rect(mask, 16 + gapAt(r), right + 1, r, r, ramp);
  }
  const part = shade(mask, true);
  if (blazer) {
    // Lapels folding back from the opening, a breast pocket and buttons.
    for (let r = G.shoulder; r <= 23; r += 1) {
      const gap = gapAt(r);
      tint(part, 15 - gap, r, 5);
      tint(part, 14 - gap, r, 4);
      tint(part, 16 + gap, r, 2);
      tint(part, 17 + gap, r, 1);
    }
    for (let x = right - 4; x <= right - 2; x += 1) tint(part, x, 21, 1);
    [25, 28].forEach((r) => tint(part, 14, r, 5, CLOTH.metal));
  } else {
    // Ribbed collar and hem, zip tape down the opening, and a patch on the chest.
    for (let x = 11; x <= 13; x += 1) stamp(part, x, G.neckRows[1], 4, ramp);
    for (let x = 18; x <= 20; x += 1) stamp(part, x, G.neckRows[1], 2, ramp);
    for (let x = left - 1; x <= right + 1; x += 1) {
      tint(part, x, G.hem, x % 2 === 0 ? 2 : 1);
      tint(part, x, G.hem - 1, x % 2 === 0 ? 3 : 2);
    }
    for (let r = G.shoulder + 1; r < G.hem - 1; r += 2) {
      tint(part, 13, r, 5, CLOTH.metal);
      tint(part, 18, r, 3, CLOTH.metal);
    }
    tint(part, left + 1, 20, 4, CLOTH.orange);
    tint(part, left + 2, 20, 3, CLOTH.orange);
    tint(part, left + 1, 21, 3, CLOTH.orange);
    tint(part, left + 2, 21, 2, CLOTH.orange);
  }
  return part;
};

// ---------- Accessories ----------

const accessories = (look: Look, canvas: Canvas): void => {
  const skinAt = (x: number, r: number): boolean => canvas.owner[cell(x, r) ?? -1] === look.skin;
  const set = (x: number, r: number, colour: string): void => {
    const i = cell(x, r);
    if (i !== null) write(canvas, i, colour, null);
  };
  const gold = (s: number): string => CLOTH.gold[s] ?? PALETTE.gold;
  if (look.neck === 'chain') {
    // A gold chain in a V, with a pendant.
    [
      [13, 17, 4],
      [14, 18, 5],
      [15, 19, 4],
      [16, 19, 3],
      [17, 18, 3],
      [18, 17, 2],
    ].forEach(([x = 0, r = 0, s = 3]) => set(x, r, gold(s)));
    set(15, 20, gold(5));
    set(16, 20, gold(2));
  }
  if (look.neck === 'choker') {
    for (let x = 13; x <= 18; x += 1) set(x, G.neckRows[1], CLOTH.leather[x <= 15 ? 3 : 2]);
    set(15, G.neckRows[1] + 1, CLOTH.metal[5]);
    set(16, G.neckRows[1] + 1, CLOTH.metal[2]);
  }
  if (look.earrings) {
    // Small gold hoops, where the ear shows.
    if (skinAt(7, 11)) {
      set(7, 12, gold(4));
      set(7, 13, gold(2));
    }
    if (skinAt(24, 11)) {
      set(24, 12, gold(3));
      set(24, 13, gold(1));
    }
  }
};

const SHAKER: Sprite = ['.WG.', '.GG.', '.GD.', '.GD.', '.DD.'];

// ---------- Building a frame ----------

// One frame of a person as separate layers, bottom first. Drawing them in order gives
// personPixels. A look editor can redraw after changing one field of the look.
export const personLayers = (
  look: Look,
  torso: TorsoKey,
  legs: LegsKey,
  flip: boolean,
  overlays: readonly OverlayKey[],
): Layer[] => {
  const canvas: Canvas = {
    colour: Array.from({ length: W * H }, () => null),
    owner: Array.from({ length: W * H }, () => null),
    layers: [],
  };
  const chest = CHEST[look.body];
  const shoulder = chest[0] - 3;
  const back = HAIR_BACK[look.hair];
  begin(canvas, 'hairBack');
  if (back && look.hat === 'none') paint(canvas, hairPart(look, back[0], back[1], true), 'outer');
  begin(canvas, 'legs');
  paint(canvas, lowerBody(look, legs, chest), 'full');
  begin(canvas, 'shoes');
  paint(canvas, shoes(look, legs, chest), 'full');
  begin(canvas, 'top');
  paint(canvas, trunk(look, chest), 'full');
  begin(canvas, 'skirt');
  const dress = skirt(look, chest);
  if (dress) paint(canvas, dress, 'outer');
  begin(canvas, 'belt');
  paint(canvas, belt(look, chest), 'outer');
  begin(canvas, 'outer');
  const jacket = outer(look, chest);
  if (jacket) paint(canvas, jacket, 'full');
  begin(canvas, 'head');
  paint(canvas, head(look), 'full');
  begin(canvas, 'hair');
  if (look.hat === 'none' || look.hat === 'bucket') {
    const style: HairStyle = look.hat === 'bucket' && (look.hair === 'afro' || look.hair === 'buns') ? 'bob' : look.hair;
    const [top, grid] = HAIR_FRONT[style];
    paint(canvas, hairPart({ ...look, hair: style }, top, grid, false), 'outer');
  }
  begin(canvas, 'hat');
  if (look.hat !== 'none') paint(canvas, hatPart(look, look.hat), 'full');
  begin(canvas, 'face');
  faceDetails(look, canvas, torso === 'armsUp' || torso === 'roof' || torso === 'fist');
  begin(canvas, 'arms');
  const pose = ARMS[torso];
  paint(canvas, arm(look, pose.left, shoulder, false), 'full');
  paint(canvas, arm(look, pose.right, shoulder, true), 'full');
  begin(canvas, 'prop');
  if (torso === 'shake') {
    const grid = SHAKER.map((row) => '.'.repeat(Math.max(0, W - shoulder - 3)) + row);
    paint(canvas, fromGrid(4, grid, inkLetters(grid)), 'full');
  }
  begin(canvas, 'accessories');
  accessories(look, canvas);
  const drawOverlay = (o: OverlayKey): void => {
    const [top, grid] = OVERLAYS[o];
    fromGrid(top, grid, inkLetters(grid)).forEach((px, i) => write(canvas, i, px.ramp[3], null));
  };
  if (look.sunglasses && !overlays.includes('shades')) drawOverlay('shades');
  overlays.forEach(drawOverlay);
  if (!flip) return canvas.layers;
  return canvas.layers.map((layer) => ({
    key: layer.key,
    pixels: layer.pixels.map((_, i) => {
      const x = i % W;
      return layer.pixels[i - x + mirrorX(x)] ?? null;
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
): (string | null)[] => flatten(personLayers(look, torso, legs, flip, overlays));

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

const chance = (id: number, salt: number, inN: number): boolean => hash(id, salt) % inN === 0;

const DANCER_TOPS: readonly Top[] = ['tee', 'tee', 'tee', 'mesh', 'mesh', 'slip', 'slip', 'tank', 'tank', 'crop', 'crop', 'shirt'];
const TOP_COLOURS: Readonly<Record<Top, readonly ClothKey[]>> = {
  tee: ['black', 'white', 'charcoal', 'lime', 'orange', 'purple', 'pink', 'cyan', 'olive'],
  mesh: ['black', 'black', 'purple'],
  slip: ['silver', 'champagne', 'black', 'pink', 'red', 'lime', 'cyan'],
  tank: ['black', 'white', 'red', 'lime', 'cyan', 'orange'],
  crop: ['black', 'white', 'pink', 'purple', 'silver', 'lime'],
  jacket: ['black', 'red', 'denim'],
  shirt: ['white', 'black', 'denim'],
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
const OUTER_COLOURS: readonly ClothKey[] = ['black', 'olive', 'denim', 'silver', 'red', 'charcoal'];
const TRIM_COLOURS: readonly ClothKey[] = ['black', 'red', 'cyan', 'lime', 'pink', 'gold', 'purple'];
const SHOE_PICKS: readonly number[] = [0, 0, 0, 1, 1, 2, 3, 4];

export const lookFor = (id: number): Look => {
  const top = choose(DANCER_TOPS, id, 5);
  const bottom: Bottom = top === 'slip' ? 'dress' : choose(DANCER_BOTTOMS, id, 6);
  const hair: HairStyle = choose(HAIR_STYLES, id, 4);
  const hairColour = chance(id, 9, 4) ? choose(HAIR_COLOURS.slice(6), id, 10) : choose(HAIR_COLOURS.slice(0, 6), id, 10);
  const hat: Hat = hair !== 'long' && hair !== 'braids' && chance(id, 11, 6) ? 'bucket' : 'none';
  const layered = top === 'tee' || top === 'tank' || top === 'crop' || top === 'shirt';
  const outerPick = hash(id, 18) % 9;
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
    footwear: (bottom === 'cargo' || bottom === 'skirt' || bottom === 'dress') && chance(id, 19, 4) ? 'boot' : 'trainer',
    shoes: SHOE_COLOURS[choose(SHOE_PICKS, id, 13)] ?? CLOTH.white,
    shoeTrim: CLOTH[choose(TRIM_COLOURS, id, 20)],
    outer: layered && outerPick === 0 ? 'bomber' : layered && outerPick === 1 ? 'blazer' : 'none',
    outerColour: CLOTH[choose(OUTER_COLOURS, id, 21)],
    harness: (top === 'tank' || top === 'mesh') && chance(id, 14, 2),
    vest: false,
    belt: (bottom === 'cargo' || bottom === 'trousers') && chance(id, 22, 2),
    chain: bottom === 'cargo' && chance(id, 23, 3),
    neck: chance(id, 24, 5) ? 'chain' : (top === 'mesh' || top === 'slip' || top === 'tank') && chance(id, 25, 3) ? 'choker' : 'none',
    earrings: chance(id, 26, 3),
    sunglasses: chance(id, 15, 5),
    print: (top === 'tee' || top === 'crop') && chance(id, 16, 2) ? choose(PRINT_COLOURS, id, 17) : null,
  };
};

const skin = (n: number): Shades => SKIN_TONES[n] ?? CLOTH.white;
const hairOf = (n: number): Shades => HAIR_COLOURS[n] ?? CLOTH.black;

const person = (key: string, parts: Partial<Omit<Look, 'key'>>): Look => ({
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
  footwear: 'trainer',
  shoes: SHOE_COLOURS[1] ?? CLOTH.black,
  shoeTrim: CLOTH.white,
  outer: 'none',
  outerColour: CLOTH.black,
  harness: false,
  vest: false,
  belt: false,
  chain: false,
  neck: 'none',
  earrings: false,
  sunglasses: false,
  print: null,
  ...parts,
});

export const STAFF = {
  bouncer: person('bouncer', { body: 'broad', skin: skin(4), hair: 'buzz', top: 'jacket', topColour: CLOTH.charcoal, shoeTrim: CLOTH.black, footwear: 'boot', belt: true }),
  bouncer2: person('bouncer2', { body: 'broad', skin: skin(1), hair: 'crop', hairColour: hairOf(1), top: 'jacket', topColour: CLOTH.charcoal, shoeTrim: CLOTH.black, footwear: 'boot', earrings: true }),
  bartender: person('bartender', { skin: skin(2), hair: 'curtains', hairColour: hairOf(2), top: 'shirt', topColour: CLOTH.white, vest: true, earrings: true }),
  bartender2: person('bartender2', { body: 'slim', skin: skin(3), hair: 'buns', hairColour: hairOf(0), top: 'shirt', topColour: CLOTH.white, vest: true, neck: 'chain' }),
  dj: person('dj', { skin: skin(3), hair: 'crop', hairColour: hairOf(6), top: 'tee', print: PALETTE.cyan, bottom: 'cargo', bottomColour: CLOTH.khaki, shoes: SHOE_COLOURS[0] ?? CLOTH.white, shoeTrim: CLOTH.cyan, chain: true, belt: true }),
  host: person('host', { body: 'slim', skin: skin(0), hair: 'long', hairColour: hairOf(5), top: 'tank', topColour: CLOTH.red, bottom: 'skirt', bottomColour: CLOTH.black, footwear: 'boot', neck: 'choker', earrings: true }),
  police: person('police', { skin: skin(1), hair: 'crop', hat: 'police', hatColour: CLOTH.police, top: 'shirt', topColour: CLOTH.police, bottomColour: CLOTH.police, footwear: 'boot', belt: true }),
  security: person('security', { body: 'broad', skin: skin(2), hair: 'buzz', top: 'jacket', topColour: CLOTH.charcoal, shoeTrim: CLOTH.gold, hat: 'beanie', hatColour: CLOTH.black, footwear: 'boot' }),
  vip1: person('vip1', { body: 'slim', skin: skin(1), hair: 'long', hairColour: hairOf(3), top: 'slip', topColour: CLOTH.gold, bottom: 'dress', shoes: SHOE_COLOURS[3] ?? CLOTH.white, neck: 'chain', earrings: true }),
  vip2: person('vip2', { skin: skin(5), hair: 'afro', hairColour: hairOf(0), top: 'shirt', topColour: CLOTH.black, outer: 'blazer', outerColour: CLOTH.silver, sunglasses: true, neck: 'chain' }),
} as const satisfies Record<string, Look>;

// Staff outfits bought in the shop recolour the door and bar staff.
export const dressed = (look: Look, topColour: Shades | null, level: number): Look =>
  topColour ? { ...look, key: `${look.key}-outfit${level}`, topColour } : look;

// Each owner class's signature look, for the class pick and a later look editor.
export const CLASS_LOOKS = {
  promoter: person('promoter', {
    skin: skin(3),
    hair: 'bob',
    hairColour: hairOf(6),
    top: 'tee',
    topColour: CLOTH.white,
    print: PALETTE.pink,
    outer: 'blazer',
    outerColour: CLOTH.purple,
    bottom: 'trousers',
    bottomColour: CLOTH.black,
    shoes: SHOE_COLOURS[0] ?? CLOTH.white,
    shoeTrim: CLOTH.pink,
    earrings: true,
    neck: 'chain',
  }),
  dj: person('dj', {
    skin: skin(4),
    hair: 'braids',
    hairColour: hairOf(7),
    top: 'tee',
    topColour: CLOTH.black,
    print: PALETTE.lime,
    bottom: 'cargo',
    bottomColour: CLOTH.olive,
    shoes: SHOE_COLOURS[4] ?? CLOTH.white,
    shoeTrim: CLOTH.black,
    belt: true,
    chain: true,
  }),
  bouncer: person('bouncer', {
    body: 'broad',
    skin: skin(5),
    hair: 'buzz',
    top: 'tee',
    topColour: CLOTH.black,
    outer: 'bomber',
    outerColour: CLOTH.black,
    bottom: 'cargo',
    bottomColour: CLOTH.charcoal,
    footwear: 'boot',
    sunglasses: true,
    belt: true,
  }),
  bartender: person('bartender', {
    skin: skin(2),
    hair: 'curtains',
    hairColour: hairOf(2),
    top: 'shirt',
    topColour: CLOTH.white,
    vest: true,
    bottom: 'trousers',
    bottomColour: CLOTH.black,
    shoes: SHOE_COLOURS[1] ?? CLOTH.black,
    shoeTrim: CLOTH.gold,
    earrings: true,
  }),
  trustfund: person('trustfund', {
    body: 'slim',
    skin: skin(0),
    hair: 'long',
    hairColour: hairOf(4),
    top: 'slip',
    topColour: CLOTH.black,
    bottom: 'dress',
    shoes: SHOE_COLOURS[3] ?? CLOTH.white,
    shoeTrim: CLOTH.gold,
    neck: 'chain',
    earrings: true,
    sunglasses: true,
  }),
  raver: person('raver', {
    body: 'slim',
    skin: skin(1),
    hair: 'buns',
    hairColour: hairOf(7),
    top: 'mesh',
    topColour: CLOTH.black,
    harness: true,
    bottom: 'cargo',
    bottomColour: CLOTH.white,
    shoes: SHOE_COLOURS[4] ?? CLOTH.white,
    shoeTrim: CLOTH.pink,
    neck: 'choker',
    chain: true,
  }),
  influencer: person('influencer', {
    skin: skin(3),
    hair: 'long',
    hairColour: hairOf(8),
    top: 'crop',
    topColour: CLOTH.pink,
    print: PALETTE.white,
    outer: 'bomber',
    outerColour: CLOTH.silver,
    bottom: 'skirt',
    bottomColour: CLOTH.black,
    footwear: 'boot',
    earrings: true,
    sunglasses: true,
  }),
} as const satisfies Record<ClassId, Look>;
