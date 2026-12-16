// Pixel art: Copyright (c) 2026 Daragh Kan. All rights reserved.
// This file is artwork drawn in code. It is not covered by the AGPL-3.0 licence of the rest of
// the code; see TRADEMARKS.md.

// The still parts of the club, on the art bible's layout (src/scene/layout.ts), in the club's decor
// style. Each style swaps the wall, floor, trim, seat and bar colours; each add-on switches its part
// of the room on. With nothing bought the room is bare: walls, floor, a plain bar, the DJ riser.
// The back is drawn once into one layer; the bar, decks, booth and rope each get their own layer so
// the scene can draw them in depth order among the people.

import { INK, PALETTE, SPRITES } from './sprites';
import type { Sprite } from './sprites';
import { ROOM_COLOURS, decorById } from './decor';
import type { Decor, DecorId, RoomColours } from './decor';
import {
  AIRCON_SPOTS,
  COOLER,
  DEPTH,
  DOOR,
  FOOD_TRUCK,
  PODIUMS,
  ROOM,
  SCENE_HEIGHT,
  SCENE_WIDTH,
} from './layout';
import { levelOf } from '../data/upgrades';
import type { UpgradeLevels } from '../data/upgrades';
import { textWidth } from '../ui/font5x7';
import { drawText, fitName } from '../ui/pixelText';
import { RAMPS } from '../ui/palette';

type Resolver = (char: string) => string | null;
type G = CanvasRenderingContext2D;

export const px = (g: G, x: number, y: number, w: number, h: number, colour: string): void => {
  g.fillStyle = colour;
  g.fillRect(Math.round(x), Math.round(y), w, h);
};

export const paintGrid = (g: G, grid: Sprite, x: number, y: number, resolve: Resolver, flip = false): void => {
  grid.forEach((row, r) => {
    for (let c = 0; c < row.length; c += 1) {
      const colour = resolve(row.charAt(flip ? row.length - 1 - c : c));
      if (colour === null) continue;
      g.fillStyle = colour;
      g.fillRect(x + c, y + r, 1, 1);
    }
  });
};

export const inkResolver: Resolver = (char) => {
  const key = INK[char];
  return key === undefined ? null : PALETTE[key];
};

export const pick = <T>(items: readonly T[], n: number): T => {
  const item = items[((n % items.length) + items.length) % items.length];
  if (item === undefined) throw new Error('Cannot pick from an empty list');
  return item;
};

// 4 x 4 ordered dither.
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5] as const;
export const dithered = (x: number, y: number, level: number): boolean =>
  (BAYER[(((y % 4) + 4) % 4) * 4 + (((x % 4) + 4) % 4)] ?? 0) < level * 16;

// A checker of single pixels, the art bible's one dither.
const checker = (g: G, x0: number, y0: number, x1: number, y1: number, colour: string, inside?: (x: number, y: number) => boolean): void => {
  for (let y = y0; y <= y1; y += 1) {
    for (let x = x0; x <= x1; x += 1) if ((x + y) % 2 === 0 && (!inside || inside(x, y))) px(g, x, y, 1, 1, colour);
  }
};

const ellipse = (g: G, x0: number, y0: number, x1: number, y1: number, fill: string, edge?: string): void => {
  const cx = (x0 + x1) / 2;
  const cy = (y0 + y1) / 2;
  const rx = (x1 - x0) / 2 + 0.5;
  const ry = (y1 - y0) / 2 + 0.5;
  for (let y = y0; y <= y1; y += 1) {
    for (let x = x0; x <= x1; x += 1) {
      const d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2;
      if (d > 1) continue;
      const rim = ((x - cx) / (rx - 1)) ** 2 + ((y - cy) / (ry - 1)) ** 2 > 1;
      px(g, x, y, 1, 1, edge && rim ? edge : fill);
    }
  }
};

// A small fixed hash, so scattered details land in the same place every time.
const hash = (x: number, y: number): number => (((x * 73856093) ^ (y * 19349663)) >>> 0) % 997;

const NIGHT = RAMPS.night;
const OUTLINE = NIGHT[0];

// ---------- Sign ----------

export const SIGN_MAX = 100;

// The sign's box: the name centred over the riser.
export const signBox = (name: string): { x: number; y: number; w: number; text: string } => {
  const text = fitName(name, SIGN_MAX);
  const w = textWidth(text);
  return { x: Math.floor((SCENE_WIDTH - w) / 2), y: ROOM.sign.top + 2, w, text };
};

// The ramp a colour sits on, so a neon colour can glow in its own darker step.
const rampOf = (colour: string): readonly string[] => Object.values(RAMPS).find((r) => (r as readonly string[]).includes(colour)) ?? NIGHT;

export const neonShades = (colour: string): { core: string; glow: string; off: string } => {
  const ramp = rampOf(colour);
  const i = Math.max(0, ramp.indexOf(colour));
  return { core: ramp[Math.min(ramp.length - 1, i + 2)] ?? colour, glow: ramp[Math.max(0, i - 1)] ?? colour, off: ramp[0] ?? OUTLINE };
};

const drawSignBoard = (g: G, name: string, neon: boolean, c: RoomColours): void => {
  const box = signBox(name);
  const { top, bottom } = ROOM.sign;
  px(g, box.x - 5, top, box.w + 10, bottom - top + 1, OUTLINE);
  if (neon) {
    px(g, box.x - 4, top + 1, box.w + 8, bottom - top - 1, NIGHT[1]);
  } else {
    // Before the neon sign: the name painted on a plain board.
    px(g, box.x - 4, top + 1, box.w + 8, bottom - top - 1, c.panel[2]);
    px(g, box.x - 4, top + 1, box.w + 8, 1, c.panel[4]);
    drawText(g, box.x, box.y, box.text, c.panel[0], c.panel[3]);
  }
};

// The neon letters, lit or dark, drawn every frame by the scene.
export const drawNeonName = (g: G, name: string, colour: string, lit: boolean): void => {
  const box = signBox(name);
  const { top, bottom } = ROOM.sign;
  const shades = neonShades(colour);
  px(g, box.x - 4, top + 1, box.w + 8, bottom - top - 1, NIGHT[1]);
  if (lit) checker(g, box.x - 4, top + 1, box.x + box.w + 3, bottom - 1, shades.off);
  drawText(g, box.x, box.y, box.text, lit ? shades.core : shades.off, lit ? shades.glow : null);
};

// ---------- Wall ----------

const drawWall = (g: G, d: Decor, c: RoomColours): void => {
  const top = ROOM.wallTop + 1;
  const bottom = ROOM.rail - 1;
  const [base, dark, light] = c.wall;
  px(g, 0, top, SCENE_WIDTH, bottom - top + 1, base);
  switch (d.wallPattern) {
    case 'panels':
      for (let x = 0; x < SCENE_WIDTH; x += 3) px(g, x, top, 1, bottom - top + 1, dark);
      if (d.id === 'afterparty') {
        // Mirror tiles: a grid with a glint in the corner of each.
        for (let y = top + 5; y <= bottom; y += 6) px(g, 0, y, SCENE_WIDTH, 1, dark);
        for (let x = 0; x < SCENE_WIDTH; x += 12) for (let y = top + 1; y <= bottom; y += 6) px(g, x + 1, y, 1, 1, light);
      }
      break;
    case 'brick':
      for (let y = top, row = 0; y <= bottom; y += 4, row += 1) {
        px(g, 0, y, SCENE_WIDTH, 1, dark);
        for (let x = row % 2 === 0 ? 0 : 4; x < SCENE_WIDTH; x += 8) {
          px(g, x, y + 1, 1, 3, dark);
          if (hash(x, row) % 4 === 0) px(g, x + 1, y + 1, 7, 3, dark);
          else for (let k = 1; k < 7; k += 2) px(g, x + k, y + 1, 1, 1, light);
        }
      }
      break;
    case 'concrete':
      for (let x = 0; x < SCENE_WIDTH; x += 32) {
        px(g, x, top, 1, bottom - top + 1, dark);
        [8, 24].forEach((dx) => {
          px(g, x + dx, top + 5, 1, 1, dark);
          px(g, x + dx, top + 16, 1, 1, dark);
          px(g, x + dx + 1, top + 6, 1, 1, light);
          px(g, x + dx + 1, top + 17, 1, 1, light);
        });
      }
      for (let y = top; y <= bottom; y += 1) for (let x = 0; x < SCENE_WIDTH; x += 1) if (hash(x, y) % 41 === 0) px(g, x, y, 1, 1, light);
      break;
    case 'drapes':
      // Folds of curtain, lit on their left, with a scalloped top.
      for (let x = 0; x < SCENE_WIDTH; x += 1) {
        const f = x % 7;
        const colour = f === 0 ? dark : f === 1 || f === 2 ? light : f === 6 ? dark : null;
        if (colour) px(g, x, top + 2, 1, bottom - top - 1, colour);
        px(g, x, top + (f === 3 ? 2 : f === 2 || f === 4 ? 1 : 0), 1, 1, dark);
      }
      px(g, 0, top, SCENE_WIDTH, 1, c.trim[1]);
      break;
    case 'bamboo':
      for (let x = 0; x < SCENE_WIDTH; x += 6) {
        px(g, x, top, 1, bottom - top + 1, dark);
        px(g, x + 1, top, 1, bottom - top + 1, light);
        const node = top + 3 + (hash(x, 1) % 8);
        px(g, x + 1, node, 5, 1, dark);
        px(g, x + 2, node + 1, 3, 1, light);
      }
      break;
    case 'deco':
      // Sunburst fans rising from the rail.
      for (let fan = 16; fan < SCENE_WIDTH + 16; fan += 32) {
        for (let y = top; y <= bottom; y += 1) {
          for (let x = fan - 16; x < fan + 16; x += 1) {
            const dy = bottom + 1 - y;
            const dx = x - fan;
            const r = Math.hypot(dx, dy);
            const ray = Math.floor(((Math.atan2(dx, dy) + Math.PI / 2) / Math.PI) * 12);
            if (r < 20 && ray % 2 === 0 && r > 3) px(g, x, y, 1, 1, dark);
            if (Math.abs(r - 20) < 0.6) px(g, x, y, 1, 1, light);
          }
        }
        px(g, fan, bottom - 1, 1, 2, c.trim[2]);
      }
      break;
  }
  // Neon retro: pink and cyan tubes along the wall.
  if (d.id === 'neon') {
    [
      [7, '#fa4eaa', '#ff9bce'],
      [21, '#08bdd5', '#70f1e3'],
    ].forEach(([y, tube, core]) => {
      const row = Number(y);
      px(g, 0, row - 1, SCENE_WIDTH, 3, '#431c45');
      px(g, 0, row, SCENE_WIDTH, 1, String(tube));
      for (let x = 0; x < SCENE_WIDTH; x += 6) px(g, x + 2, row, 2, 1, String(core));
    });
  }
  // Tropical: palm leaves in silhouette against the bamboo.
  if (d.id === 'tropical') [58, 124, 178].forEach((x, i) => drawPalm(g, x, ROOM.rail - 1, i % 2 === 0, c.wall[1]));
  // Wall top cap, and the shadow line under it.
  px(g, 0, 0, SCENE_WIDTH, ROOM.wallTop, NIGHT[6]);
  px(g, 0, 0, SCENE_WIDTH, 1, NIGHT[7]);
  px(g, 0, ROOM.wallTop, SCENE_WIDTH, 1, OUTLINE);
  px(g, 0, top, SCENE_WIDTH, 1, NIGHT[1]);
  // Rail and panelling.
  const [railLight, railDark, face, inset, insetTop] = c.panel;
  px(g, 0, ROOM.rail, SCENE_WIDTH, 1, railLight);
  px(g, 0, ROOM.rail + 1, SCENE_WIDTH, 1, railDark);
  px(g, 0, ROOM.rail + 2, SCENE_WIDTH, ROOM.wallBottom - ROOM.rail - 2, face);
  for (let x = 1; x < SCENE_WIDTH; x += 8) {
    px(g, x, ROOM.rail + 4, 6, ROOM.wallBottom - ROOM.rail - 6, inset);
    px(g, x, ROOM.rail + 4, 6, 1, insetTop);
  }
  px(g, 0, ROOM.wallBottom, SCENE_WIDTH, 1, OUTLINE);
};

// A palm frond clump, flat in one colour, from a base point up and out.
const drawPalm = (g: G, x: number, base: number, flip: boolean, colour: string): void => {
  const fronds: readonly [number, number][] = [
    [-9, -10],
    [-5, -16],
    [2, -18],
    [8, -13],
    [11, -6],
  ];
  fronds.forEach(([tx, ty]) => {
    const dx = flip ? -tx : tx;
    for (let k = 0; k <= 12; k += 1) {
      const t = k / 12;
      const fx = Math.round(x + dx * t);
      const fy = Math.round(base + ty * t + 3 * t * t * (ty < -12 ? 0 : 1));
      px(g, fx, fy, 1, 1, colour);
      if (k > 3 && k < 11) {
        px(g, fx, fy + 1, 1, 1, colour);
        if (k % 2 === 0) px(g, fx + (dx < 0 ? -1 : 1), fy + 2, 1, 1, colour);
      }
    }
  });
  px(g, x, base - 3, 1, 4, colour);
};

// Bottles on the back-bar shelves, a different colour and height each.
const BOTTLES = ['#62813b', '#a8303a', '#edb42e', '#34afbd', '#8d66e8', '#e8803a', '#8fbf3f', '#fa4eaa', '#c5bddb'] as const;

const drawShelves = (g: G, d: Decor, c: RoomColours, level: number): void => {
  const { shelfLeft: left, shelfRight: right } = ROOM;
  // Bar level 3 lights the back bar.
  if (level >= 3) {
    px(g, left - 1, 4, right - left + 3, 20, d.backlight[0] ?? c.trim[0]);
    checker(g, left - 1, 4, right + 1, 23, d.backlight[1] ?? c.trim[1]);
  }
  const shelves = level >= 1 ? ROOM.shelfYs : ROOM.shelfYs.slice(1);
  shelves.forEach((sy, s) => {
    px(g, left, sy, right - left + 1, 1, c.trim[1]);
    px(g, left, sy + 1, right - left + 1, 1, c.trim[0]);
    const step = level >= 1 ? 3 : 6;
    for (let x = left + 1, i = 0; x < right; x += step, i += 1) {
      const colour = pick(BOTTLES, hash(x, sy + s) % 9);
      const tall = 4 + (hash(x + 1, sy) % 4);
      px(g, x, sy - tall + 2, 1, tall - 2, colour);
      px(g, x, sy - tall + 1, 1, 1, OUTLINE);
      px(g, x + 1, sy - 2, 1, 1, colour);
      px(g, x, sy - tall + 3, 1, 1, NIGHT[8]);
    }
  });
};

// Promoters put up posters for the coming nights.
const drawPosters = (g: G, c: RoomColours): void => {
  const looks: readonly [string, string][] = [
    ['#fa4eaa', '#2a4cb0'],
    ['#ffd16d', '#a8303a'],
  ];
  ROOM.posterXs.forEach((x, i) => {
    const [a, b] = looks[i] ?? ['#fa4eaa', '#2a4cb0'];
    px(g, x, 7, 12, 17, OUTLINE);
    px(g, x + 1, 8, 10, 15, c.trim[1]);
    px(g, x + 2, 9, 8, 13, b);
    ellipse(g, x + 3, 10, x + 8, 15, a);
    px(g, x + 3, 18, 6, 1, NIGHT[8]);
    px(g, x + 3, 20, 1, 1, a);
    px(g, x + 5, 20, 1, 1, a);
  });
};

const drawClock = (g: G): void => {
  const { x, y } = ROOM.clock;
  ellipse(g, x, y, x + 7, y + 7, '#e6dcbc', OUTLINE);
  px(g, x + 3, y + 1, 1, 3, OUTLINE);
  px(g, x + 3, y + 3, 3, 1, OUTLINE);
};

// ---------- Floor ----------

const drawFloor = (g: G, d: Decor, c: RoomColours): void => {
  const top = ROOM.wallBottom + 1;
  const [face, joint, grain, grainDark] = c.floor;
  px(g, 0, top, SCENE_WIDTH, SCENE_HEIGHT - top, face);
  switch (d.floorPattern) {
    case 'boards':
      for (let y = top, i = 0; y < SCENE_HEIGHT; y += 5, i += 1) {
        px(g, 0, y, SCENE_WIDTH, 1, joint);
        for (let x = (i * 13) % 31; x < SCENE_WIDTH; x += 31) px(g, x, y + 1, 1, 3, joint);
        for (let k = 0; k < 14; k += 1) {
          const gx = hash(k, y) % 190;
          const gy = y + 1 + (hash(y, k) % 3);
          px(g, gx, gy, 2 + (hash(gx, gy) % 4), 1, k % 2 === 0 ? grain : grainDark);
        }
      }
      break;
    case 'decking':
      for (let y = top, i = 0; y < SCENE_HEIGHT; y += 7, i += 1) {
        px(g, 0, y, SCENE_WIDTH, 1, joint);
        for (let x = (i * 29) % 48; x < SCENE_WIDTH; x += 48) {
          px(g, x, y + 1, 1, 6, joint);
          px(g, x + 2, y + 2, 1, 1, grainDark);
          px(g, x + 2, y + 5, 1, 1, grainDark);
        }
        for (let k = 0; k < 10; k += 1) px(g, hash(k, y) % 190, y + 2 + (hash(y, k) % 4), 4, 1, grain);
      }
      break;
    case 'concrete':
      for (let y = top; y < SCENE_HEIGHT; y += 1) {
        for (let x = 0; x < SCENE_WIDTH; x += 1) {
          const h = hash(x, y);
          if (h % 37 === 0) px(g, x, y, 1, 1, grain);
          else if (h % 53 === 0) px(g, x, y, 1, 1, grainDark);
        }
      }
      for (let y = top + 22; y < SCENE_HEIGHT; y += 34) px(g, 0, y, SCENE_WIDTH, 1, joint);
      for (let x = 24; x < SCENE_WIDTH; x += 48) px(g, x, top, 1, SCENE_HEIGHT - top, joint);
      break;
    case 'carpet':
      for (let y = top; y < SCENE_HEIGHT; y += 1) {
        for (let x = 0; x < SCENE_WIDTH; x += 1) {
          const a = (x + y) % 8;
          const b = (((x - y) % 8) + 8) % 8;
          if (a === 0 && b === 0) px(g, x, y, 1, 1, grain);
          else if ((a === 0 || b === 0) && (x + y) % 2 === 0) px(g, x, y, 1, 1, joint);
          else if (a === 4 && b === 4) px(g, x, y, 1, 1, grainDark);
        }
      }
      break;
    case 'gloss':
      // A dark glossy floor, with the wall's neon caught in short streaks.
      for (let y = top + 3; y < SCENE_HEIGHT; y += 3) {
        for (let k = 0; k < 6; k += 1) {
          const gx = hash(k, y) % 190;
          px(g, gx, y, 2 + (hash(gx, y) % 5), 1, k % 2 === 0 ? grain : grainDark);
        }
      }
      for (let y = top; y < SCENE_HEIGHT; y += 12) px(g, 0, y, SCENE_WIDTH, 1, joint);
      break;
    case 'checker':
      for (let y = top; y < SCENE_HEIGHT; y += 1) {
        for (let x = 0; x < SCENE_WIDTH; x += 1) {
          const dark = (Math.floor(x / 12) + Math.floor((y - top) / 8)) % 2 === 1;
          if (dark) px(g, x, y, 1, 1, grainDark);
          else if ((x * 3 + y * 2) % 23 === 0 || (x * 2 + y) % 31 === 0) px(g, x, y, 1, 1, joint);
          else if (hash(x, y) % 29 === 0) px(g, x, y, 1, 1, grain);
        }
      }
      break;
  }
};

// The dance floor: 7 x 5 bevelled tiles in a brass frame. Unlit here; the scene lights them.
export const tileRect = (col: number, row: number): { x: number; y: number } => ({
  x: ROOM.tiles.x + col * ROOM.tiles.w,
  y: ROOM.tiles.y + row * ROOM.tiles.h,
});

const UNLIT_ON: readonly [string, string, string] = [NIGHT[3], NIGHT[4], NIGHT[2]];
const UNLIT_OFF: readonly [string, string, string] = [NIGHT[2], NIGHT[3], NIGHT[1]];

// One tile, in [face, highlight, shade], with its sparkle when lit.
export const drawTile = (g: G, col: number, row: number, colours: readonly [string, string, string], sparkle: boolean): void => {
  const { w, h } = ROOM.tiles;
  const { x, y } = tileRect(col, row);
  const [face, hi, lo] = colours;
  px(g, x, y, w - 1, h - 1, face);
  px(g, x, y, w - 1, 1, hi);
  px(g, x, y, 1, h - 1, hi);
  px(g, x + 1, y + h - 2, w - 2, 1, lo);
  if (sparkle) px(g, x + 2, y + 2, 1, 1, NIGHT[8]);
  px(g, x + w - 1, y, 1, h, OUTLINE);
  px(g, x, y + h - 1, w, 1, OUTLINE);
};

export const tileUnlit = (col: number, row: number): readonly [string, string, string] => ((col + row) % 2 === 0 ? UNLIT_ON : UNLIT_OFF);

const drawDanceFloor = (g: G, c: RoomColours, tiles: boolean): void => {
  const { x, y, w, h, cols, rows } = ROOM.tiles;
  const right = x + cols * w;
  const bottom = y + rows * h;
  px(g, x - 2, y - 2, right - x + 4, bottom - y + 4, OUTLINE);
  px(g, x - 1, y - 1, right - x + 2, bottom - y + 2, c.trim[2]);
  px(g, x - 1, y - 1, right - x + 2, 1, c.trim[3]);
  if (!tiles) {
    // A plain floor inside the frame, before the light-up tiles.
    px(g, x, y, right - x, bottom - y, NIGHT[2]);
    for (let yy = y; yy < bottom; yy += 1) for (let xx = x; xx < right; xx += 1) if (hash(xx, yy) % 19 === 0) px(g, xx, yy, 1, 1, NIGHT[3]);
    return;
  }
  for (let r = 0; r < rows; r += 1) for (let k = 0; k < cols; k += 1) drawTile(g, k, r, tileUnlit(k, r), false);
};

// ---------- Fixtures ----------

const drawRiser = (g: G): void => {
  const { left, right, top, bottom } = ROOM.riser;
  px(g, left, top, right - left + 1, bottom - top + 1, OUTLINE);
  px(g, left + 1, top, right - left - 1, 11, NIGHT[3]);
  px(g, left + 1, top, right - left - 1, 1, NIGHT[5]);
  for (let x = left + 3; x < right - 1; x += 4) px(g, x, top + 5, 1, 1, NIGHT[4]);
  px(g, left + 1, top + 12, right - left - 1, bottom - top - 12, NIGHT[2]);
  px(g, left + 1, top + 12, right - left - 1, 1, NIGHT[6]);
};

// Speakers either side of the riser. Sound level 1 adds the bass bin under each; level 2 a top box.
export const SPEAKER_CONES = (level: number): readonly { y: number; r: number }[] =>
  level >= 1 ? [{ y: 40, r: 2 }, { y: 48, r: 3 }] : [{ y: 49, r: 2 }];

const speakerTop = (level: number): number => (level >= 2 ? ROOM.speakerTop - 8 : level >= 1 ? ROOM.speakerTop : 44);

const drawSpeakers = (g: G, level: number): void => {
  const top = speakerTop(level);
  ROOM.speakerXs.forEach((x) => {
    px(g, x, top, 11, ROOM.speakerBottom - top + 1, OUTLINE);
    px(g, x + 1, top + 1, 9, 4, NIGHT[4]);
    px(g, x + 1, top + 5, 9, ROOM.speakerBottom - top - 5, NIGHT[2]);
    if (level >= 2) {
      px(g, x + 1, top + 6, 9, 1, NIGHT[5]);
      for (let k = x + 2; k < x + 10; k += 2) px(g, k, top + 3, 1, 1, NIGHT[6]);
    }
  });
  // Sound level 3: subs on the floor beside the riser.
  if (level >= 3) {
    [ROOM.speakerXs[0] - 4, ROOM.speakerXs[1] + 4].forEach((x) => {
      px(g, x, 57, 11, 8, OUTLINE);
      px(g, x + 1, 58, 9, 6, NIGHT[3]);
      px(g, x + 1, 58, 9, 1, NIGHT[5]);
    });
  }
};

export const drawSpeakerCones = (g: G, level: number, pump: number): void => {
  ROOM.speakerXs.forEach((x) => {
    SPEAKER_CONES(level).forEach(({ y, r }) => {
      const rr = r + pump;
      ellipse(g, x + 5 - rr, y - rr, x + 5 + rr, y + rr, NIGHT[1], NIGHT[5]);
      px(g, x + 5, y, 1, 1, NIGHT[3]);
      px(g, x + 4, y - rr, 1, 1, NIGHT[7]);
    });
  });
};

const drawPlants = (g: G): void => {
  ROOM.plantXs.forEach((x) => {
    px(g, x - 3, 50, 7, 7, OUTLINE);
    px(g, x - 2, 51, 5, 5, '#7a3418');
    px(g, x - 2, 51, 5, 1, '#e8803a');
    for (let k = 0; k < 40; k += 1) {
      const a = (hash(x, k) % 13) - 6;
      const b = -1 - (hash(k, x) % 10);
      if ((a * a) / 36 + ((b + 5) * (b + 5)) / 25 < 1) px(g, x + a, 50 + b, 1, 1, pick(['#31462e', '#62813b', '#8fbf3f'], hash(a, b)));
    }
  });
};

const drawStools = (g: G, c: RoomColours): void => {
  ROOM.stoolXs.forEach((x) => {
    ellipse(g, x - 3, 64, x + 3, 68, OUTLINE);
    ellipse(g, x - 2, 64, x + 2, 67, c.seat[2]);
    px(g, x - 1, 65, 1, 1, c.seat[3]);
    px(g, x, 69, 1, 2, NIGHT[5]);
  });
};

const drawRug = (g: G): void => {
  const { left, right, top } = ROOM.rug;
  px(g, left, top, right - left + 1, SCENE_HEIGHT - top, '#4a1a24');
  px(g, left + 2, top + 2, right - left - 3, SCENE_HEIGHT - top - 2, '#a8303a');
  for (let x = left + 4; x < right - 2; x += 4) {
    px(g, x, top + 4, 1, 1, '#e5484d');
    px(g, x + 2, top + 6, 1, 1, '#4a1a24');
  }
  for (let x = left; x <= right; x += 2) px(g, x, top - 1, 1, 1, '#ffd16d');
};

const drawPodiums = (g: G, c: RoomColours): void => {
  PODIUMS.forEach(({ x, y }) => {
    ellipse(g, x - 11, y - 5, x + 11, y + 5, OUTLINE);
    px(g, x - 10, y, 21, 4, c.seat[0]);
    ellipse(g, x - 10, y - 4, x + 10, y + 2, c.trim[1], c.trim[2]);
    px(g, x - 6, y - 3, 6, 1, c.trim[3]);
  });
};

// Water station by the bar.
const drawCooler = (g: G): void => paintGrid(g, SPRITES.cooler, COOLER.x, COOLER.y, inkResolver);

const drawFoodTruck = (g: G): void => {
  const { x, y } = FOOD_TRUCK;
  px(g, x, y, 27, SCENE_HEIGHT - y, OUTLINE);
  px(g, x, y + 1, 26, SCENE_HEIGHT - y - 1, '#e6dcbc');
  for (let k = 0; k < 26; k += 4) px(g, x + k, y + 1, 2, 3, '#e5484d');
  px(g, x, y + 4, 26, 1, '#a8303a');
  px(g, x + 3, y + 7, 18, 9, OUTLINE);
  px(g, x + 4, y + 8, 16, 7, '#ffb36b');
  px(g, x + 5, y + 10, 3, 3, '#8fbf3f');
  px(g, x + 10, y + 9, 4, 2, '#e8803a');
  px(g, x + 15, y + 11, 3, 2, '#a8303a');
  px(g, x + 2, y + 16, 22, 1, '#a69eac');
  px(g, x + 2, y + 17, 22, 1, '#5a5560');
};

// The lighting rig: lamp cans along the top of the wall. Without one, two plain hanging lamps.
export const lampXs = (lighting: number): readonly number[] => (lighting >= 1 ? [...ROOM.lampXs, ...ROOM.extraLampXs] : ROOM.lampXs);

const drawRig = (g: G, levels: UpgradeLevels): void => {
  if (levelOf(levels, 'rig') >= 1) {
    px(g, 0, 1, SCENE_WIDTH, 1, NIGHT[4]);
    for (let x = 1; x < SCENE_WIDTH; x += 4) px(g, x, 0, 1, 3, NIGHT[3]);
    lampXs(levelOf(levels, 'lighting')).forEach((x) => {
      px(g, x - 3, 0, 7, 5, OUTLINE);
      px(g, x - 2, 1, 5, 2, NIGHT[3]);
      px(g, x - 2, 3, 5, 1, NIGHT[5]);
    });
  } else if (levelOf(levels, 'rooftop') < 1) {
    ROOM.pendantXs.forEach((x) => {
      px(g, x, 0, 1, 7, NIGHT[5]);
      px(g, x - 2, 7, 5, 1, OUTLINE);
      px(g, x - 3, 8, 7, 2, NIGHT[4]);
    });
  }
};

// ---------- Front pieces, drawn in depth order ----------

const drawDecks = (g: G, levels: UpgradeLevels, c: RoomColours): void => {
  const { left, right, top, bottom } = ROOM.decks;
  const better = levelOf(levels, 'booth') >= 1;
  px(g, left, top, right - left + 1, bottom - top + 1, OUTLINE);
  px(g, left + 1, top + 1, right - left - 1, 6, NIGHT[4]);
  px(g, left + 1, top + 1, right - left - 1, 1, better ? c.trim[3] : NIGHT[6]);
  [left + 3, right - 13].forEach((tx) => {
    ellipse(g, tx, top + 1, tx + 10, top + 7, NIGHT[1], NIGHT[6]);
    ellipse(g, tx + 3, top + 3, tx + 7, top + 5, NIGHT[2]);
    px(g, tx + 5, top + 4, 1, 1, '#fa4eaa');
  });
  for (let k = left + 15; k < left + 23; k += 2) {
    px(g, k, top + 3, 1, 1, '#70f1e3');
    px(g, k, top + 5, 1, 1, '#ffd16d');
  }
  px(g, left + 1, top + 8, right - left - 1, bottom - top - 8, NIGHT[2]);
  px(g, left + 1, top + 8, right - left - 1, 1, better ? c.trim[2] : NIGHT[5]);
  if (better) {
    // A better booth: trim and a lit front panel (the lights run in the scene).
    px(g, left + 1, bottom - 1, right - left - 1, 1, c.trim[1]);
  }
};

// LED dots along the decks' front, drawn every frame.
export const DECK_LEDS = ((): number[] => {
  const xs: number[] = [];
  for (let k = ROOM.decks.left + 3; k < ROOM.decks.right - 1; k += 3) xs.push(k);
  return xs;
})();
export const DECK_LED_Y = ROOM.decks.top + 10;

const drawBar = (g: G, levels: UpgradeLevels, c: RoomColours): void => {
  const { left, right, top, bottom } = ROOM.bar;
  const [topLight, topFace, topLine, front, inset, insetLine] = c.bar;
  px(g, left, top, right - left + 1, bottom - top + 1, OUTLINE);
  px(g, left, top + 1, right - left, 7, topFace);
  px(g, left, top + 1, right - left, 1, topLight);
  for (let x = left + 2; x < right - 2; x += 6) px(g, x, top + 3, 4, 1, topLine);
  px(g, left, top + 9, right - left, bottom - top - 10, front);
  for (let x = left + 2; x < right - 2; x += 9) {
    px(g, x, top + 11, 7, 5, inset);
    px(g, x, top + 11, 7, 1, insetLine);
  }
  px(g, left, bottom - 2, right - left, 1, c.trim[1]);
  // Glasses on the counter.
  ([
    [8, '#70f1e3'],
    [20, '#ffd16d'],
    [34, '#e5484d'],
  ] as const).forEach(([x, colour]) => {
    px(g, x, top + 2, 2, 5, colour);
    px(g, x, top + 2, 1, 1, NIGHT[8]);
  });
  // Bar level 1: beer taps at the end of the counter.
  if (levelOf(levels, 'bar') >= 1) {
    [26, 29, 32].forEach((x, i) => {
      px(g, x, top - 5, 1, 6, '#a69eac');
      px(g, x - 1, top - 7, 3, 2, pick(['#edb42e', '#8fbf3f', '#e5484d'], i));
      px(g, x - 1, top - 7, 1, 1, NIGHT[8]);
    });
  }
  // Cocktail menu: a shaker and a garnish tray.
  if (levelOf(levels, 'cocktails') >= 1) {
    px(g, 40, top - 4, 3, 5, '#a69eac');
    px(g, 40, top - 4, 1, 5, '#e6dcbc');
    px(g, 41, top - 5, 1, 1, '#5a5560');
    px(g, 13, top + 5, 4, 1, '#8fbf3f');
    px(g, 14, top + 4, 2, 1, '#e8803a');
  }
};

const drawBooth = (g: G, levels: UpgradeLevels, c: RoomColours): void => {
  const { left, right, top } = ROOM.booth;
  const vip = levelOf(levels, 'vip');
  const [back, backTop, cushion, cushionTop, seam] = c.seat;
  if (vip < 1) {
    // Before the VIP area: a plain bench.
    px(g, left + 8, top + 6, right - left - 8, 9, OUTLINE);
    px(g, left + 9, top + 7, right - left - 9, 4, c.floor[1]);
    px(g, left + 9, top + 7, right - left - 9, 1, c.floor[2]);
    px(g, left + 9, top + 11, right - left - 9, 3, c.floor[3]);
    return;
  }
  px(g, left, top, right - left + 1, 23, OUTLINE);
  px(g, left + 1, top + 1, right - left, 5, back);
  px(g, left + 1, top + 1, right - left, 1, vip >= 3 ? c.trim[3] : backTop);
  px(g, left + 1, top + 6, right - left, 7, cushion);
  px(g, left + 1, top + 6, right - left, 1, vip >= 3 ? c.trim[2] : cushionTop);
  for (let x = left + 4; x < right; x += 7) px(g, x, top + 9, 1, 1, seam);
  px(g, left + 1, top + 13, right - left, 4, back);
  // Low table, with drinks.
  ellipse(g, left + 8, top + 14, left + 36, top + 24, OUTLINE);
  ellipse(g, left + 9, top + 14, left + 35, top + 22, c.trim[0]);
  ellipse(g, left + 11, top + 15, left + 33, top + 20, c.trim[2]);
  ([
    [15, '#70f1e3'],
    [21, '#ffd16d'],
    [27, '#fa4eaa'],
  ] as const).forEach(([dx, colour]) => {
    px(g, left + dx, top + 16, 1, 2, colour);
    px(g, left + dx, top + 15, 1, 1, NIGHT[8]);
  });
  // VIP level 3: a champagne bucket. Bottle service adds a sparkler bottle.
  if (vip >= 3) {
    px(g, left + 29, top + 13, 5, 5, OUTLINE);
    px(g, left + 30, top + 14, 3, 3, '#a69eac');
    px(g, left + 30, top + 14, 3, 1, '#e6dcbc');
    px(g, left + 31, top + 10, 1, 4, '#31462e');
  }
  if (levelOf(levels, 'bottles') >= 1) {
    px(g, left + 18, top + 11, 2, 6, '#31462e');
    px(g, left + 18, top + 11, 1, 1, '#8fbf3f');
    px(g, left + 18, top + 9, 1, 1, '#ffe681');
    px(g, left + 19, top + 8, 1, 1, NIGHT[8]);
  }
};

const drawRope = (g: G, c: RoomColours): void => {
  const { postXs, top, bottom } = ROOM.rope;
  postXs.forEach((x) => {
    px(g, x, top + 3, 2, bottom - top - 3, c.trim[2]);
    px(g, x, top + 4, 1, 1, c.trim[3]);
    ellipse(g, x - 2, top, x + 3, top + 4, c.trim[2], OUTLINE);
    px(g, x - 2, bottom - 1, 6, 2, c.trim[0]);
  });
  for (let p = 0; p < postXs.length - 1; p += 1) {
    const a = (postXs[p] ?? 0) + 2;
    const b = postXs[p + 1] ?? a;
    for (let x = a; x < b; x += 1) {
      const t = ((x - a) / (b - a)) * 2 - 1;
      const y = top + 6 + Math.floor(3 * (1 - t * t));
      px(g, x, y, 1, 1, '#e5484d');
      px(g, x, y + 1, 1, 1, '#a8303a');
    }
  }
};

// ---------- The room ----------

export interface RoomLayers {
  back: HTMLCanvasElement;
  fronts: readonly { depth: number; canvas: HTMLCanvasElement }[];
}

const layer = (paint: (g: G) => void): HTMLCanvasElement => {
  const canvas = document.createElement('canvas');
  canvas.width = SCENE_WIDTH;
  canvas.height = SCENE_HEIGHT;
  const g = canvas.getContext('2d');
  if (!g) throw new Error('Canvas 2D is not available');
  g.imageSmoothingEnabled = false;
  paint(g);
  return canvas;
};

export const drawBack = (g: G, levels: UpgradeLevels, decor: DecorId, name: string): void => {
  const d = decorById(decor);
  const c = ROOM_COLOURS[d.id];
  const lv = (id: string): number => levelOf(levels, id);
  drawWall(g, d, c);
  drawSignBoard(g, name, lv('sign') >= 1, c);
  drawShelves(g, d, c, lv('bar'));
  if (lv('promoters') >= 1) drawPosters(g, c);
  drawClock(g);
  if (lv('aircon') >= 1) AIRCON_SPOTS.forEach((s) => paintGrid(g, SPRITES.aircon, s.x, s.y, inkResolver));
  if (lv('door') >= 3) paintGrid(g, SPRITES.camera, DOOR.camera.x, DOOR.camera.y, inkResolver);
  if (lv('ledwall') >= 1) {
    const { left, right, top, bottom } = ROOM.ledWall;
    px(g, left - 1, top - 1, right - left + 3, bottom - top + 3, OUTLINE);
    px(g, left, top, right - left + 1, bottom - top + 1, NIGHT[0]);
  }
  drawRig(g, levels);
  drawFloor(g, d, c);
  drawRiser(g);
  drawSpeakers(g, lv('sound'));
  drawSpeakerCones(g, lv('sound'), 0);
  drawDanceFloor(g, c, lv('ledfloor') >= 1);
  if (lv('floor') >= 2) drawPodiums(g, c);
  drawStools(g, c);
  drawRug(g);
  drawPlants(g);
  if (lv('water') >= 1) drawCooler(g);
  if (lv('foodtruck') >= 1) drawFoodTruck(g);
};

export const roomLayers = (levels: UpgradeLevels, decor: DecorId, name: string): RoomLayers => {
  const c = ROOM_COLOURS[decorById(decor).id];
  return {
    back: layer((g) => drawBack(g, levels, decor, name)),
    fronts: [
      { depth: DEPTH.bar, canvas: layer((g) => drawBar(g, levels, c)) },
      { depth: DEPTH.decks, canvas: layer((g) => drawDecks(g, levels, c)) },
      { depth: DEPTH.booth, canvas: layer((g) => drawBooth(g, levels, c)) },
      { depth: DEPTH.rope, canvas: layer((g) => drawRope(g, c)) },
    ],
  };
};

// The room on its own, with no people or lights: for the decor previews.
export const roomImage = (decor: DecorId, levels: UpgradeLevels, name = ''): HTMLCanvasElement => {
  const layers = roomLayers(levels, decor, name);
  return layer((g) => {
    g.drawImage(layers.back, 0, 0);
    layers.fronts.forEach((f) => g.drawImage(f.canvas, 0, 0));
  });
};
