// Pixel art: Copyright (c) 2026 Daragh Kan. All rights reserved.
// This file is artwork drawn in code. It is not covered by the AGPL-3.0 licence of the rest of
// the code; see TRADEMARKS.md.

// The still parts of the club: room, bar, booth, lounge and street, in the club's decor style.
// Drawn once into layers by the club scene, and on their own for the decor previews.

import { BOTTLE_COLOURS, INK, LAYOUT, MAX_QUEUE, PALETTE, SCENE_HEIGHT, SCENE_WIDTH, SPRITES, UPGRADE_LAYOUT } from './sprites';
import type { Sprite } from './sprites';
import { decorById } from './decor';
import type { Decor, DecorId } from './decor';
import { levelOf } from '../data/upgrades';
import type { UpgradeLevels } from '../data/upgrades';

type Resolver = (char: string) => string | null;

export const px = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, colour: string): void => {
  g.fillStyle = colour;
  g.fillRect(Math.round(x), Math.round(y), w, h);
};

export const paintGrid = (g: CanvasRenderingContext2D, grid: Sprite, x: number, y: number, resolve: Resolver, flip = false): void => {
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

// 4 x 4 ordered dither, for smooth gradients in a small palette.
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5] as const;
export const dithered = (x: number, y: number, level: number): boolean => (BAYER[(y % 4) * 4 + (x % 4)] ?? 0) < level * 16;

export const ditherFill = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, ramp: readonly string[]): void => {
  for (let row = 0; row < h; row += 1) {
    const pos = (row / Math.max(1, h - 1)) * (ramp.length - 1);
    const step = Math.min(ramp.length - 2, Math.floor(pos));
    const level = pos - step;
    const a = ramp[step] ?? PALETTE.ink;
    const b = ramp[step + 1] ?? a;
    for (let col = 0; col < w; col += 1) px(g, x + col, y + row, 1, 1, dithered(x + col, y + row, level) ? b : a);
  }
};

// Scanline spans of the dance floor tiles, worked out once.
interface Span {
  x: number;
  y: number;
  w: number;
}
export interface Tile {
  col: number;
  row: number;
  spans: Span[];
}

const floorHalfWidth = (y: number): number =>
  (LAYOUT.floorHalfWidth * (y - LAYOUT.vanishY)) / (LAYOUT.floorBottom - LAYOUT.vanishY);

export const TILES: readonly Tile[] = (() => {
  const tiles: Tile[] = [];
  const rows = LAYOUT.floorRows;
  for (let row = 0; row < rows.length - 1; row += 1) {
    const top = rows[row] ?? 0;
    const bottom = (rows[row + 1] ?? top) - 1;
    for (let col = 0; col < LAYOUT.floorCols; col += 1) {
      const spans: Span[] = [];
      for (let y = top; y < bottom; y += 1) {
        const half = floorHalfWidth(y);
        const left = Math.round(SCENE_WIDTH / 2 - half + (col * 2 * half) / LAYOUT.floorCols);
        const right = Math.round(SCENE_WIDTH / 2 - half + ((col + 1) * 2 * half) / LAYOUT.floorCols) - 1;
        spans.push({ x: left, y, w: right - left });
      }
      tiles.push({ col, row, spans });
    }
  }
  return tiles;
})();

// House lights for a club with no lighting rig: two plain pendant lamps.
export const PENDANT_XS = [40, 140] as const;
export const PENDANT_Y = 20;

// A small fixed hash, so scattered details land in the same place every time.
const hash = (x: number, y: number): number => (((x * 73856093) ^ (y * 19349663)) >>> 0) % 997;

// ---------- Walls ----------

const drawWallPattern = (g: CanvasRenderingContext2D, d: Decor): void => {
  const L = LAYOUT;
  const top = L.truss;
  const bottom = L.wainscot;
  const [shadow, light] = d.wallLine;
  switch (d.wallPattern) {
    case 'panels':
      for (let x = 30; x < SCENE_WIDTH; x += 30) {
        px(g, x, top + 4, 1, bottom - top - 4, shadow);
        px(g, x + 1, top + 4, 1, bottom - top - 4, light);
      }
      break;
    case 'brick':
      for (let y = top + 1, row = 0; y < bottom; y += 5, row += 1) {
        px(g, 0, y, SCENE_WIDTH, 1, shadow);
        for (let x = row % 2 === 0 ? 0 : 6; x < SCENE_WIDTH; x += 12) {
          px(g, x, y + 1, 1, 4, shadow);
          // Some bricks a shade darker, and a lit top edge on the rest.
          if (hash(x, row) % 5 === 0) px(g, x + 1, y + 1, 11, 4, d.wall[1]);
          else for (let i = 1; i < 12; i += 1) if (dithered(x + i, y + 1, 0.5)) px(g, x + i, y + 1, 1, 1, light);
        }
      }
      break;
    case 'concrete':
      for (let x = 0; x < SCENE_WIDTH; x += 36) {
        px(g, x, top, 1, bottom - top, shadow);
        for (let y = top; y < bottom; y += 32) {
          if (y > top) px(g, 0, y, SCENE_WIDTH, 1, shadow);
          // Form-tie holes, four to a panel.
          [9, 27].forEach((dx) =>
            [9, 23].forEach((dy) => {
              if (y + dy >= bottom - 2) return;
              px(g, x + dx, y + dy, 2, 2, shadow);
              px(g, x + dx + 1, y + dy + 2, 1, 1, light);
            }),
          );
        }
      }
      // Water stains running down from the joints.
      for (let x = 2; x < SCENE_WIDTH; x += 7) {
        const len = 6 + (hash(x, 1) % 14);
        for (let y = top + 33; y < top + 33 + len; y += 1) if (dithered(x, y, 0.4)) px(g, x, y, 1, 1, shadow);
      }
      break;
    case 'drapes':
      // Curtains in folds, under a gold rail.
      for (let x = 0; x < SCENE_WIDTH; x += 6) {
        px(g, x, top + 3, 1, bottom - top - 3, shadow);
        for (let y = top + 3; y < bottom; y += 1) if (dithered(x + 2, y, 0.7)) px(g, x + 2, y, 1, 1, light);
        px(g, x + 3, top + 3, 1, bottom - top - 3, light);
      }
      px(g, 0, top, SCENE_WIDTH, 1, d.trim[2]);
      px(g, 0, top + 1, SCENE_WIDTH, 2, d.trim[1]);
      for (let x = 0; x < SCENE_WIDTH; x += 12) px(g, x + 5, top + 3, 2, 1, d.trim[2]);
      break;
    case 'bamboo': {
      for (let x = 0; x < SCENE_WIDTH; x += 8) {
        px(g, x, top, 1, bottom - top, shadow);
        px(g, x + 2, top, 1, bottom - top, light);
        for (let y = top + ((x / 8) % 2) * 7 + 4; y < bottom; y += 14) {
          px(g, x + 1, y, 7, 1, shadow);
          px(g, x + 1, y + 1, 7, 1, light);
        }
      }
      // Palm fronds hanging in from the top corners and over the middle.
      const leaf = ['#0a3a24', '#1a5e34', '#2e8a44'] as const;
      const frond = (ox: number, oy: number, dir: number, len: number): void => {
        for (let i = 0; i < len; i += 1) {
          const x = ox + dir * i;
          const y = oy + Math.round((i * i) / (len * 1.6));
          px(g, x, y, 1, 1, leaf[0]);
          if (i % 2 === 0 && i > 1) {
            const reach = Math.max(1, 5 - Math.floor(i / 5));
            for (let k = 1; k <= reach; k += 1) {
              px(g, x - dir * Math.floor(k / 2), y + k, 1, 1, leaf[k === 1 ? 2 : 1]);
              px(g, x - dir * Math.floor(k / 2), y - k + 1, 1, 1, leaf[1]);
            }
          }
        }
      };
      frond(0, top + 2, 1, 26);
      frond(0, top + 10, 1, 18);
      frond(SCENE_WIDTH - 1, top + 2, -1, 26);
      frond(SCENE_WIDTH - 1, top + 10, -1, 18);
      frond(80, top + 1, -1, 14);
      frond(100, top + 1, 1, 14);
      break;
    }
    case 'deco': {
      px(g, 0, top + 3, SCENE_WIDTH, 1, light);
      px(g, 0, top + 5, SCENE_WIDTH, 1, d.trim[2]);
      // Gold sunbursts: rays fanning up from a base, inside a ring.
      const fan = (cx: number, base: number, r: number): void => {
        for (let k = 0; k <= 8; k += 1) {
          const angle = Math.PI + (k * Math.PI) / 8;
          for (let s = 5; s < r; s += 2) px(g, cx + Math.cos(angle) * s, base + Math.sin(angle) * s, 1, 1, light);
        }
        for (let a = 0; a <= 32; a += 1) {
          const angle = Math.PI + (a * Math.PI) / 32;
          px(g, cx + Math.cos(angle) * (r + 2), base + Math.sin(angle) * (r + 2), 1, 1, d.trim[2]);
        }
        px(g, cx - r - 2, base, r * 2 + 5, 1, light);
      };
      fan(25, 83, 22);
      fan(90, 65, 22);
      fan(157, 103, 18);
      // Pinstripes down the wall between the fans.
      [56, 124].forEach((x) => {
        px(g, x, top + 8, 1, bottom - top - 8, d.trim[2]);
        px(g, x + 3, top + 8, 1, bottom - top - 8, d.trim[2]);
      });
      break;
    }
  }
};

// ---------- Floors ----------

// Where a floor pixel sits in floor space: u across, measured at the front of the dance floor,
// and v in rows from the back wall.
const floorU = (x: number, y: number): number => ((x - SCENE_WIDTH / 2) * (LAYOUT.floorBottom - LAYOUT.vanishY)) / (y - LAYOUT.vanishY);
const ROW_SCALE = 10500;
const floorV = (y: number): number => (1 / (LAYOUT.backWallBottom - LAYOUT.vanishY) - 1 / (y - LAYOUT.vanishY)) * ROW_SCALE;
const yForV = (v: number): number => 1 / (1 / (LAYOUT.backWallBottom - LAYOUT.vanishY) - v / ROW_SCALE) + LAYOUT.vanishY;

// Lines from the back of the room that meet where the tile edges meet, one every `spacing` at the front.
const convergingLines = (g: CanvasRenderingContext2D, spacing: number, colour: string): void => {
  const L = LAYOUT;
  const count = Math.round(SCENE_WIDTH / spacing);
  for (let i = 0; i <= count; i += 1) {
    const bottomX = (i * SCENE_WIDTH) / count;
    for (let y = L.backWallBottom + 1; y < L.ledgeTop; y += 1) {
      const t = (y - L.vanishY) / (L.ledgeTop - L.vanishY);
      px(g, SCENE_WIDTH / 2 + (bottomX - SCENE_WIDTH / 2) * t, y, 1, 1, colour);
    }
  }
};

const drawFloorPattern = (g: CanvasRenderingContext2D, d: Decor): void => {
  const L = LAYOUT;
  const top = L.backWallBottom + 1;
  switch (d.floorPattern) {
    case 'boards':
      convergingLines(g, SCENE_WIDTH / 12, d.floorLine);
      break;
    case 'concrete': {
      // Slabs with saw cuts, and a speckle of aggregate.
      for (let y = top; y < L.ledgeTop; y += 1) {
        const v = floorV(y);
        const dv = ROW_SCALE / (y - L.vanishY) ** 2;
        const du = (L.floorBottom - L.vanishY) / (y - L.vanishY);
        for (let x = 0; x < SCENE_WIDTH; x += 1) {
          const u = floorU(x, y) + 400;
          const cut = u % 41 < du || v % 2.5 < dv;
          if (cut) px(g, x, y, 1, 1, d.floorLine);
          else if (hash(x, y) % 31 === 0) px(g, x, y, 1, 1, d.floor[2]);
        }
      }
      break;
    }
    case 'carpet': {
      // A diamond lattice of small gold dots.
      for (let row = 0; row < 40; row += 1) {
        const y = Math.round(yForV(row * 0.5));
        if (y <= top || y >= L.ledgeTop) continue;
        const scale = (y - L.vanishY) / (L.floorBottom - L.vanishY);
        for (let i = -12; i <= 12; i += 1) {
          const x = Math.round(SCENE_WIDTH / 2 + (i * 10 + (row % 2) * 5) * scale);
          if (x < 0 || x >= SCENE_WIDTH) continue;
          px(g, x, y, 1, 1, d.floorLine);
          if (row % 4 === 0 && i % 2 === 0) {
            px(g, x - 1, y, 3, 1, d.floorLine);
            px(g, x, y - 1, 1, 3, d.floorLine);
          }
        }
      }
      break;
    }
    case 'decking': {
      const count = 16;
      convergingLines(g, SCENE_WIDTH / count, d.floorLine);
      // Plank ends, staggered.
      for (let row = 1; row < 12; row += 1) {
        const y = Math.round(yForV(row * 0.6));
        if (y <= top || y >= L.ledgeTop) continue;
        const t = (y - L.vanishY) / (L.ledgeTop - L.vanishY);
        for (let i = (row * 2) % 3; i < count; i += 3) {
          const left = SCENE_WIDTH / 2 + ((i * SCENE_WIDTH) / count - SCENE_WIDTH / 2) * t;
          const right = SCENE_WIDTH / 2 + (((i + 1) * SCENE_WIDTH) / count - SCENE_WIDTH / 2) * t;
          px(g, left, y, Math.max(1, Math.round(right - left)), 1, d.floorLine);
        }
      }
      break;
    }
    case 'checker':
      for (let y = top; y < L.ledgeTop; y += 1) {
        const row = Math.floor(floorV(y) * 1.4);
        for (let x = 0; x < SCENE_WIDTH; x += 1) {
          const col = Math.floor((floorU(x, y) + 400) / 20.5);
          if ((col + row) % 2 === 0) px(g, x, y, 1, 1, dithered(x, y, 0.15) ? d.floor[2] : d.floorLine);
        }
      }
      break;
  }
};

// ---------- The room ----------

export const drawBack = (g: CanvasRenderingContext2D, levels: UpgradeLevels, d: Decor): void => {
  const L = LAYOUT;
  const U = UPGRADE_LAYOUT;
  const lv = (id: string): number => levelOf(levels, id);
  // Ceiling and back wall: a dithered gradient from dark to lit near the floor.
  // With the rooftop terrace, the ceiling opens to a night sky with stars.
  if (lv('rooftop') >= 1) {
    ditherFill(g, 0, 0, SCENE_WIDTH, L.truss, [PALETTE.policeDark, PALETTE.ink]);
    for (let i = 0; i < 14; i += 1) px(g, (i * 53 + 7) % SCENE_WIDTH, (i * 17 + 3) % (L.truss - 10), 1, 1, PALETTE.white);
  } else {
    ditherFill(g, 0, 0, SCENE_WIDTH, L.truss, d.ceiling);
  }
  ditherFill(g, 0, L.truss, SCENE_WIDTH, L.wainscot - L.truss, d.wall);
  drawWallPattern(g, d);
  px(g, 0, L.wainscot, SCENE_WIDTH, 1, d.wainscot[0]);
  px(g, 0, L.wainscot + 1, SCENE_WIDTH, L.backWallBottom - L.wainscot - 1, d.wainscot[1]);
  for (let x = 4; x < SCENE_WIDTH; x += 10) px(g, x, L.wainscot + 2, 1, L.backWallBottom - L.wainscot - 3, d.wainscot[2]);

  if (lv('rig') >= 1) {
    // Lighting truss with lamp housings.
    px(g, 0, L.truss - 3, SCENE_WIDTH, 1, d.truss[1]);
    px(g, 0, L.truss - 2, SCENE_WIDTH, 2, d.truss[0]);
    for (let x = 2; x < SCENE_WIDTH; x += 8) {
      px(g, x, L.truss - 8, 1, 5, d.truss[0]);
      px(g, x + 4, L.truss - 8, 1, 5, d.truss[0]);
    }
    px(g, 0, L.truss - 9, SCENE_WIDTH, 1, d.truss[1]);
    [...L.lampXs, ...(lv('lighting') >= 1 ? U.extraLampXs : [])].forEach((x) => {
      px(g, x - 3, L.lampY - 4, 7, 5, PALETTE.speaker);
      px(g, x - 2, L.lampY - 4, 5, 1, PALETTE.darkGrey);
    });
  } else if (lv('rooftop') < 1) {
    // No rig yet: two plain lamps hang from the ceiling.
    PENDANT_XS.forEach((x) => {
      px(g, x, 0, 1, PENDANT_Y - 2, PALETTE.darkGrey);
      px(g, x - 2, PENDANT_Y - 2, 5, 1, d.truss[1]);
      px(g, x - 3, PENDANT_Y - 1, 7, 2, d.truss[0]);
    });
  }
  // Sound level 2: speakers hung from the truss, curving in at the bottom.
  if (lv('sound') >= 2) {
    const boxes = lv('sound') >= 3 ? 6 : 4;
    U.lineArrayXs.forEach((ax) => {
      px(g, ax + 4, L.truss, 1, U.lineArrayTop - L.truss, PALETTE.darkGrey);
      for (let i = 0; i < boxes; i += 1) {
        const lean = Math.floor((i * i) / 8) * (ax < SCENE_WIDTH / 2 ? 1 : -1);
        const by = U.lineArrayTop + i * 5;
        px(g, ax + lean, by, 10, 4, PALETTE.speaker);
        px(g, ax + lean, by, 10, 1, PALETTE.speakerEdge);
        px(g, ax + lean + 2, by + 2, 6, 1, PALETTE.cone);
      }
    });
  }

  // Room floor. The light-up dance floor sits in the middle once it is bought.
  ditherFill(g, 0, L.backWallBottom, SCENE_WIDTH, L.ledgeTop - L.backWallBottom, d.floor);
  px(g, 0, L.backWallBottom, SCENE_WIDTH, 1, PALETTE.outline);
  drawFloorPattern(g, d);
  if (lv('ledfloor') >= 1) {
    TILES.forEach((tile) => {
      tile.spans.forEach((s, i) => px(g, s.x, s.y, s.w, 1, i === 0 ? d.tiles[0] : i === tile.spans.length - 1 ? d.tiles[2] : d.tiles[1]));
    });
  }

  // Bar: mirror and shelves of bottles. Bar level 3 backlights the mirror.
  ditherFill(g, L.barLeft, 84, L.barRight - L.barLeft, 30, lv('bar') >= 3 ? d.backlight : d.mirror);
  px(g, L.barLeft, 83, L.barRight - L.barLeft, 1, d.trim[2]);
  L.shelfYs.forEach((sy, s) => {
    for (let x = L.barLeft + 3, i = 0; x < L.barRight - 3; x += 5, i += 1) {
      const colour = pick(BOTTLE_COLOURS, i * 5 + s * 3 + 1);
      const tall = (i + s) % 3 !== 0;
      const bottle = tall ? SPRITES.bottle : SPRITES.bottle.slice(2);
      paintGrid(g, bottle, x, sy - bottle.length, (c) => (c === 'B' ? colour : c === 'b' ? PALETTE.outline : inkResolver(c)));
    }
    px(g, L.barLeft, sy, L.barRight - L.barLeft, 2, d.shelf[0]);
    px(g, L.barLeft, sy + 2, L.barRight - L.barLeft, 1, d.shelf[1]);
  });

  // Speaker stacks either side of the booth.
  [L.speakerLeftX, L.speakerRightX].forEach((sx) => {
    px(g, sx, L.speakerTop, L.speakerWidth, L.boothBottom - L.speakerTop, PALETTE.speaker);
    px(g, sx, L.speakerTop, L.speakerWidth, 1, PALETTE.speakerEdge);
    px(g, sx, L.speakerTop + 30, L.speakerWidth, 1, PALETTE.speakerEdge);
    px(g, sx, L.speakerTop, 1, L.boothBottom - L.speakerTop, PALETTE.speakerEdge);
  });

  // LED wall frame behind the DJ.
  if (lv('ledwall') >= 1) px(g, L.ledLeft - 1, L.ledTop - 1, L.ledRight - L.ledLeft + 2, L.ledBottom - L.ledTop + 2, PALETTE.outline);

  // Lounge, back right: a sofa and a low table.
  const lx = L.loungeLeft;
  const [back, backTop, seam, cushion, cushionTop, cushionBottom] = d.seat;
  px(g, lx + 2, 104, 42, 12, back);
  px(g, lx + 2, 104, 42, 1, backTop);
  for (let x = lx + 6; x < lx + 44; x += 8) px(g, x, 106, 1, 9, seam);
  px(g, lx, 112, 46, 12, cushion);
  px(g, lx, 112, 46, 1, cushionTop);
  px(g, lx, 122, 46, 2, cushionBottom);
  px(g, lx + 14, 126, 18, 4, d.shelf[0]);
  px(g, lx + 14, 130, 18, 1, d.shelf[1]);
  px(g, lx + 16, 131, 2, 5, d.shelf[1]);
  px(g, lx + 28, 131, 2, 5, d.shelf[1]);
  px(g, lx + 18, 123, 2, 3, PALETTE.cyan);
  px(g, lx + 25, 122, 2, 4, PALETTE.amber);
  // VIP level 3: gold trim and a champagne bucket.
  if (lv('vip') >= 3) {
    px(g, lx + 2, 104, 42, 1, PALETTE.gold);
    px(g, lx, 112, 46, 1, PALETTE.gold);
    px(g, lx + 20, 121, 6, 5, PALETTE.grey);
    px(g, lx + 20, 121, 6, 1, PALETTE.white);
    px(g, lx + 21, 118, 1, 3, PALETTE.limeDark);
    px(g, lx + 24, 117, 1, 4, PALETTE.limeDark);
  }
  // VIP level 1: posts and a velvet rope in front of the lounge.
  if (lv('vip') >= 1) {
    [U.vipRopeLeft, U.vipRopeRight].forEach((x) => {
      px(g, x, U.vipRopeY - 10, 2, 10, d.trim[1]);
      px(g, x - 1, U.vipRopeY - 11, 4, 2, d.trim[0]);
      px(g, x - 1, U.vipRopeY, 4, 1, d.trim[2]);
    });
    for (let x = U.vipRopeLeft + 2; x < U.vipRopeRight; x += 1) {
      const t = (x - U.vipRopeLeft) / (U.vipRopeRight - U.vipRopeLeft);
      const sag = Math.round(Math.sin(t * Math.PI) * 3);
      px(g, x, U.vipRopeY - 8 + sag, 1, 2, PALETTE.velvetLight);
    }
  }

  // Air conditioning units high on the back wall.
  if (lv('aircon') >= 1) U.airconSpots.forEach((spot) => paintGrid(g, SPRITES.aircon, spot.x, spot.y, inkResolver));
  // Free water station by the bar.
  if (lv('water') >= 1) paintGrid(g, SPRITES.cooler, U.coolerX, U.coolerY, inkResolver);

  // Dance floor level 2: podiums at the sides of the floor.
  if (lv('floor') >= 2) {
    U.podiums.forEach((p) => {
      px(g, p.x, p.top - 2, p.w, 3, d.booth[0]);
      px(g, p.x, p.top + 1, p.w, 12, d.booth[1]);
      px(g, p.x, p.top + 13, p.w, 1, PALETTE.outline);
      px(g, p.x + 2, p.top + 5, p.w - 4, 1, seam);
    });
  }

  // Front ledge, cut away so the room shows, with a doorway.
  for (let y = L.ledgeTop; y < L.ledgeBottom; y += 1) {
    const colour = y === L.ledgeTop ? d.ledge[0] : y === L.ledgeBottom - 1 ? d.ledge[2] : d.ledge[1];
    px(g, 0, y, L.doorLeft, 1, colour);
    px(g, L.doorRight, y, SCENE_WIDTH - L.doorRight, 1, colour);
  }
  for (let x = 6; x < SCENE_WIDTH; x += 12) {
    if (x > L.doorLeft - 2 && x < L.doorRight) continue;
    px(g, x, L.ledgeTop + 1, 1, 3, d.ledge[2]);
    px(g, x + 6, L.ledgeTop + 4, 1, 3, d.ledge[2]);
  }
  px(g, L.doorLeft - 2, L.ledgeTop - 18, 2, 26, d.trim[2]);
  px(g, L.doorRight, L.ledgeTop - 18, 2, 26, d.trim[2]);
  px(g, L.doorLeft - 2, L.ledgeTop - 19, L.doorRight - L.doorLeft + 4, 2, d.trim[1]);
  // Door staff level 3: a camera over the door.
  if (lv('door') >= 3) paintGrid(g, SPRITES.camera, U.cameraX, U.cameraY, inkResolver);

  // Footpath and road.
  ditherFill(g, 0, L.ledgeBottom, SCENE_WIDTH, L.kerbY - L.ledgeBottom, [PALETTE.pavement, PALETTE.pavementLight]);
  for (let x = 0; x < SCENE_WIDTH; x += 15) px(g, x, L.ledgeBottom, 1, L.kerbY - L.ledgeBottom, PALETTE.pavement);
  px(g, 0, L.ledgeBottom + 12, SCENE_WIDTH, 1, PALETTE.pavement);
  px(g, 0, L.kerbY, SCENE_WIDTH, 2, PALETTE.kerb);
  px(g, 0, L.kerbY + 2, SCENE_WIDTH, SCENE_HEIGHT - L.kerbY - 2, PALETTE.road);
  for (let x = 4; x < SCENE_WIDTH; x += 24) px(g, x, SCENE_HEIGHT - 3, 12, 1, PALETTE.brassDark);

  // Food truck at the kerb, left of the queue.
  if (lv('foodtruck') >= 1) {
    const tx = U.truckX;
    const ty = U.truckY;
    px(g, tx, ty, 17, 18, PALETTE.amber);
    px(g, tx, ty, 17, 2, PALETTE.amberDark);
    px(g, tx + 2, ty + 5, 12, 6, PALETTE.ink);
    px(g, tx + 2, ty + 5, 12, 1, PALETTE.red);
    px(g, tx + 3, ty + 7, 3, 3, PALETTE.lime);
    px(g, tx + 8, ty + 7, 4, 2, PALETTE.amberDark);
    px(g, tx, ty + 12, 17, 1, PALETTE.red);
    px(g, tx + 2, ty + 18, 4, 3, PALETTE.ink);
    px(g, tx + 11, ty + 18, 4, 3, PALETTE.ink);
  }

  // Rope line for the queue.
  const ropeY = L.streetFeetY - 14;
  [L.queueXs[0] + 9, (L.queueXs[MAX_QUEUE - 1] ?? 20) - 10].forEach((x) => {
    px(g, x, ropeY - 1, 2, 15, PALETTE.brass);
    px(g, x - 1, ropeY - 2, 4, 2, PALETTE.gold);
    px(g, x - 1, L.streetFeetY, 4, 1, PALETTE.brassDark);
  });
};

// Drawn after the staff behind them: bar counter and booth front.
export const drawFronts = (g: CanvasRenderingContext2D, levels: UpgradeLevels, d: Decor): void => {
  const L = LAYOUT;
  const U = UPGRADE_LAYOUT;
  const c = d.counter;
  const w = L.barRight - L.barLeft;
  px(g, L.barLeft, L.counterTop, w, 2, c.topLight);
  px(g, L.barLeft, L.counterTop + 2, w, 3, c.top);
  px(g, L.barLeft, L.counterTop + 5, w, 1, c.edge);
  ditherFill(g, L.barLeft, L.counterTop + 6, w, L.counterBottom - L.counterTop - 6, c.front);
  for (let x = L.barLeft + 5; x < L.barRight; x += 10) {
    px(g, x, L.counterTop + 8, 1, L.counterBottom - L.counterTop - 11, c.lines[0]);
    px(g, x + 1, L.counterTop + 8, 1, L.counterBottom - L.counterTop - 11, c.lines[1]);
  }
  px(g, L.barLeft, L.counterBottom - 3, w, 1, d.trim[1]);
  px(g, L.barRight, L.counterTop, 1, L.counterBottom - L.counterTop, PALETTE.outline);
  px(g, L.barLeft + 8, L.counterTop - 3, 2, 3, PALETTE.amber);
  px(g, L.barLeft + 38, L.counterTop - 4, 3, 4, PALETTE.cyan);
  px(g, L.barLeft + 38, L.counterTop - 4, 3, 1, PALETTE.white);
  if (levelOf(levels, 'bar') >= 3) px(g, L.barLeft, L.counterTop, w, 1, d.trim[0]);
  // Bar level 1: beer taps on the counter.
  if (levelOf(levels, 'bar') >= 1) {
    U.taps.forEach((tx, i) => {
      px(g, tx, L.counterTop - 6, 1, 6, PALETTE.grey);
      px(g, tx + 1, L.counterTop - 6, 1, 6, PALETTE.white);
      px(g, tx - 1, L.counterTop - 10, 3, 4, pick([PALETTE.amber, PALETTE.lime, PALETTE.red], i));
    });
  }

  // Booth: decks on top, panel in front.
  const bw = L.boothRight - L.boothLeft;
  px(g, L.boothLeft, L.boothTop, bw, 3, d.booth[0]);
  px(g, L.boothLeft, L.boothTop + 3, bw, 1, PALETTE.outline);
  ditherFill(g, L.boothLeft, L.boothTop + 4, bw, L.boothBottom - L.boothTop - 4, [d.booth[1], d.booth[2]]);
  px(g, L.boothLeft, L.boothTop, 1, L.boothBottom - L.boothTop, PALETTE.outline);
  px(g, L.boothRight - 1, L.boothTop, 1, L.boothBottom - L.boothTop, PALETTE.outline);
  [L.boothLeft + 6, L.boothRight - 20].forEach((dx) => {
    px(g, dx, L.boothTop - 2, 14, 2, PALETTE.speaker);
    px(g, dx + 3, L.boothTop - 3, 8, 1, PALETTE.darkGrey);
  });
  px(g, L.djX - 4, L.boothTop - 2, 8, 2, PALETTE.darkGrey);
  // Better DJ booth: trim and a lit front panel.
  if (levelOf(levels, 'booth') >= 1) {
    px(g, L.boothLeft, L.boothTop, bw, 1, d.trim[0]);
    px(g, L.boothLeft + 4, U.boothGlowY, bw - 8, 1, d.trim[0]);
    px(g, L.boothLeft + 4, U.boothGlowY + 6, bw - 8, 1, d.trim[0]);
  }
};

// The room on its own, with no people or lights: for the decor previews.
export const roomImage = (decor: DecorId, levels: UpgradeLevels): HTMLCanvasElement => {
  const canvas = document.createElement('canvas');
  canvas.width = SCENE_WIDTH;
  canvas.height = SCENE_HEIGHT;
  const g = canvas.getContext('2d');
  if (!g) throw new Error('Canvas 2D is not available');
  const d = decorById(decor);
  drawBack(g, levels, d);
  drawFronts(g, levels, d);
  return canvas;
};
