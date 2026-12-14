// Pixel art: Copyright (c) 2026 Daragh Kan. All rights reserved.
// This file is artwork drawn in code. It is not covered by the AGPL-3.0 licence of the rest of
// the code; see TRADEMARKS.md.

import {
  BEAM_COLOURS,
  BOTTLE_COLOURS,
  DANCE_SPOTS,
  FLOOR_SPOTS,
  INK,
  LAYOUT,
  MAX_DANCERS,
  MAX_QUEUE,
  NEON_LOOKS,
  OUTFIT_TOPS,
  PALETTE,
  PERSON_HEIGHT,
  PERSON_WIDTH,
  SCENE_HEIGHT,
  SCENE_WIDTH,
  SKIN_TONES,
  SPRITES,
  TILE_RAMPS,
  UPGRADE_LAYOUT,
} from './sprites';
import type { Look, OverlayKey, Ramp, Sprite } from './sprites';
import { STAFF, dressed as dressedIn, lookFor, poseKey, posePixels } from './people';
import type { Pose } from './people';
import { CLASS_MOVES, loopLength, moveFrame } from './classMoves';
import type { ClassId } from '../data/classes';
import { lineFor } from '../data/classLines';
import { TUNING } from '../data/moments';
import { levelOf } from '../data/upgrades';
import type { UpgradeLevels } from '../data/upgrades';

export type Reaction = 'dj-missing' | 'fight' | 'flicker' | 'police' | 'packed';

export interface SceneState {
  // Add-on levels, so the club shows what the player has bought.
  upgrades: UpgradeLevels;
  crowd: number;
  capacity: number;
  credibility: number;
  risk: number;
  shutDown: boolean;
  reaction: Reaction | null;
  // 'open': the night is on. 'closed': 3 am, house lights up, everyone gone.
  phase: 'open' | 'closed';
  // 'live' animates; 'still' draws one frame.
  motion: 'live' | 'still';
  // The player's own character, at the front of the floor, and their crew around the room.
  player?: SceneFigure | null;
  crew?: readonly SceneFigure[];
}

// The owner or a crew member: their look and class, so they do their class move.
export interface SceneFigure {
  look: Look;
  classId: ClassId;
}

// Moments that change the scene while they are on screen.
const MOMENT_REACTIONS: Readonly<Record<string, Reaction>> = {
  'dj-late': 'dj-missing',
  fight: 'fight',
  'power-flicker': 'flicker',
  'cops-walkthrough': 'police',
  capacity: 'packed',
};

export const reactionFor = (momentId: string | undefined): Reaction | null =>
  momentId === undefined ? null : (MOMENT_REACTIONS[momentId] ?? null);

export const POLICE_RISK = 70;

// Where the player and up to three crew stand: at the front of the room, where the signs over the
// top of the scene never cover them.
const PLAYER_SPOT = { x: 22, y: 214 } as const;
const CREW_SPOTS: readonly { x: number; y: number; flip: boolean }[] = [
  { x: 160, y: 214, flip: true },
  { x: 14, y: 190, flip: false },
  { x: 166, y: 190, flip: true },
];
// Ex-bouncer crew stand at the door instead, nudging the queue back down the street.
const DOOR_CREW_XS: readonly number[] = [112, 98];
const QUEUE_SHIFT = 14;
// Each figure does their class move for a few seconds in every MOVE_CYCLE, staggered.
const MOVE_CYCLE = 13;
const MOVE_SECONDS = 3.6;
// One speech bubble at a time: a new speaker every SAY_CYCLE seconds, shown for SAY_SECONDS.
const SAY_CYCLE = 17;
const SAY_START = 5;
const SAY_SECONDS = 3.2;
// Gap kept between a bubble and the HUD, tonight's music and the booking note over the scene.
const SAY_CLEARANCE = 4;
const BEAT_SECONDS = 0.5;
const WALK_SPEED = 34;
const EXIT_SPEED = 48;
const FRAME_MS = 1000 / 30;

interface Point {
  x: number;
  y: number;
}

interface Dancer {
  id: number;
  spot: number;
  x: number;
  y: number;
  look: Look;
  style: number;
  leaving: boolean;
  // Waypoints still to walk; the dancer dances once this is empty.
  path: Point[];
  // Seconds before this dancer comes through the door, so new arrivals walk in one by one.
  delay: number;
  // Seconds a leaving dancer waits on the floor, so the crowd files out instead of bunching.
  hold: number;
}

interface Placed {
  figure: SceneFigure;
  x: number;
  y: number;
  flip: boolean;
}

// Where the owner and crew stand: the owner at the front left, ex-bouncers at the door, the rest
// in the crew spots.
const placeFigures = (state: SceneState): Placed[] => {
  if (state.shutDown) return [];
  const placed: Placed[] = [];
  if (state.player) placed.push({ figure: state.player, ...PLAYER_SPOT, flip: false });
  let spot = 0;
  let door = 0;
  (state.crew ?? []).forEach((figure) => {
    const doorX = figure.classId === 'bouncer' ? DOOR_CREW_XS[door] : undefined;
    if (doorX !== undefined) {
      door += 1;
      placed.push({ figure, x: doorX, y: LAYOUT.streetFeetY, flip: false });
      return;
    }
    const at = CREW_SPOTS[spot];
    spot += 1;
    if (at) placed.push({ figure, ...at });
  });
  return placed;
};

const doorCrew = (state: SceneState): number => placeFigures(state).filter((p) => p.y === LAYOUT.streetFeetY).length;

const pick = <T>(items: readonly T[], n: number): T => {
  const item = items[((n % items.length) + items.length) % items.length];
  if (item === undefined) throw new Error('Cannot pick from an empty list');
  return item;
};

// Staff outfits bought in the shop recolour the door and bar staff.
const dressed = (look: Look, level: number): Look => dressedIn(look, OUTFIT_TOPS[level] ?? null, level);

const lightBand = (credibility: number): number => (credibility >= 75 ? 3 : credibility >= 50 ? 2 : credibility >= 25 ? 1 : 0);

// Dancer spots for a dance floor level: the base floor plus the spots each level adds.
const spotsFor = (levels: UpgradeLevels): readonly Point[] => [
  ...DANCE_SPOTS,
  ...FLOOR_SPOTS.slice(0, levelOf(levels, 'floor')).flat(),
];

// Dancers follow the head count, not the share of capacity, so a bigger floor shows more people.
const dancerTarget = (state: SceneState): number => {
  if (state.shutDown || state.phase === 'closed') return 0;
  if (state.crowd <= 0) return 0;
  const max = MAX_DANCERS + FLOOR_SPOTS.slice(0, levelOf(state.upgrades, 'floor')).flat().length;
  return Math.min(max, Math.max(1, Math.round((state.crowd / TUNING.capacity) * 14)));
};

const queueTarget = (state: SceneState): number => {
  if (state.shutDown || state.phase === 'closed') return 0;
  if (state.reaction === 'packed') return MAX_QUEUE;
  // Promoters keep a longer queue outside.
  const promoted = levelOf(state.upgrades, 'promoters') > 0 ? 2 : 0;
  const demand = state.credibility / 20 + (state.crowd / state.capacity) * 1.5 + promoted;
  return Math.min(MAX_QUEUE, Math.max(1, Math.round(demand)));
};

const describe = (state: SceneState, dancers: number): string => {
  if (state.shutDown) return 'Pixel view of the club: police at the door, lights off, the crowd filing out.';
  if (state.phase === 'closed') return 'Pixel view of the club at closing: house lights up, floor empty.';
  const parts = [`${dancers} dancer${dancers === 1 ? '' : 's'} on the floor`];
  if (state.reaction === 'dj-missing') parts.push('the DJ booth is empty');
  if (state.reaction === 'fight') parts.push('a scuffle on the dance floor');
  if (state.risk >= POLICE_RISK || state.reaction === 'police') parts.push('police lights flashing at the door');
  return `Pixel view of the club: ${parts.join(', ')}.`;
};

// 4 x 4 ordered dither, for smooth gradients in a small palette.
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5] as const;
const dithered = (x: number, y: number, level: number): boolean => (BAYER[(y % 4) * 4 + (x % 4)] ?? 0) < level * 16;

// Scanline spans of the floor tiles, worked out once.
interface Span {
  x: number;
  y: number;
  w: number;
}
interface Tile {
  col: number;
  row: number;
  spans: Span[];
}

const floorHalfWidth = (y: number): number =>
  (LAYOUT.floorHalfWidth * (y - LAYOUT.vanishY)) / (LAYOUT.floorBottom - LAYOUT.vanishY);

const TILES: readonly Tile[] = (() => {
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

export interface ClubScene {
  mount: (slot: HTMLElement) => void;
  update: (state: SceneState) => void;
}

const makeCanvas = (w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] => {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas 2D is not available');
  context.imageSmoothingEnabled = false;
  return [canvas, context];
};

type Resolver = (char: string) => string | null;

const paintGrid = (g: CanvasRenderingContext2D, grid: Sprite, x: number, y: number, resolve: Resolver, flip = false): void => {
  grid.forEach((row, r) => {
    for (let c = 0; c < row.length; c += 1) {
      const colour = resolve(row.charAt(flip ? row.length - 1 - c : c));
      if (colour === null) continue;
      g.fillStyle = colour;
      g.fillRect(x + c, y + r, 1, 1);
    }
  });
};

// Each person frame is built once per look and pose, then copied.
const spriteCache = new Map<string, HTMLCanvasElement>();
const personFrame = (look: Look, pose: Pose, overlays: readonly OverlayKey[]): HTMLCanvasElement => {
  const key = `${look.key}|${poseKey(pose)}|${overlays.join(',')}`;
  const cached = spriteCache.get(key);
  if (cached) return cached;
  const [canvas, g] = makeCanvas(PERSON_WIDTH, PERSON_HEIGHT);
  posePixels(look, pose, overlays).forEach((colour, i) => {
    if (colour === null) return;
    g.fillStyle = colour;
    g.fillRect(i % PERSON_WIDTH, Math.floor(i / PERSON_WIDTH), 1, 1);
  });
  spriteCache.set(key, canvas);
  return canvas;
};

export const createClubScene = (): ClubScene => {
  const [canvas, ctx] = makeCanvas(SCENE_WIDTH, SCENE_HEIGHT);
  canvas.className = 'scene-canvas';
  canvas.setAttribute('role', 'img');

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  // The speech bubble, an HTML window over the canvas so the text stays sharp.
  const bubble = document.createElement('p');
  bubble.className = 'speech small';
  bubble.setAttribute('aria-hidden', 'true');
  bubble.hidden = true;
  let bubbleKey = '';
  let state: SceneState = {
    upgrades: {},
    crowd: 0,
    capacity: 1,
    credibility: 0,
    risk: 0,
    shutDown: false,
    reaction: null,
    phase: 'open',
    motion: 'still',
  };
  let dancers: Dancer[] = [];
  let nextId = 0;
  let rafId: number | null = null;
  let lastFrame = 0;
  let lastDraw = -Infinity;
  let clock = 0;
  let pending = 0;

  const px = (x: number, y: number, w: number, h: number, colour: string, g: CanvasRenderingContext2D = ctx): void => {
    g.fillStyle = colour;
    g.fillRect(Math.round(x), Math.round(y), w, h);
  };

  const wash = (x: number, y: number, w: number, h: number, colour: string, alpha: number): void => {
    ctx.globalAlpha = alpha;
    px(x, y, w, h, colour);
    ctx.globalAlpha = 1;
  };

  const inkResolver: Resolver = (char) => {
    const key = INK[char];
    return key === undefined ? null : PALETTE[key];
  };

  // ---------- Still layers, drawn once ----------

  const ditherFill = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, ramp: readonly string[]): void => {
    for (let row = 0; row < h; row += 1) {
      const pos = (row / Math.max(1, h - 1)) * (ramp.length - 1);
      const step = Math.min(ramp.length - 2, Math.floor(pos));
      const level = pos - step;
      const a = ramp[step] ?? PALETTE.ink;
      const b = ramp[step + 1] ?? a;
      for (let col = 0; col < w; col += 1) px(x + col, y + row, 1, 1, dithered(x + col, y + row, level) ? b : a, g);
    }
  };

  const drawBack = (g: CanvasRenderingContext2D, levels: UpgradeLevels): void => {
    const L = LAYOUT;
    const U = UPGRADE_LAYOUT;
    const lv = (id: string): number => levelOf(levels, id);
    // Ceiling and back wall: a dithered gradient from dark to lit near the floor.
    // With the rooftop terrace, the ceiling opens to a night sky with stars.
    if (lv('rooftop') >= 1) {
      ditherFill(g, 0, 0, SCENE_WIDTH, L.truss, [PALETTE.policeDark, PALETTE.ink]);
      for (let i = 0; i < 14; i += 1) px((i * 53 + 7) % SCENE_WIDTH, (i * 17 + 3) % (L.truss - 10), 1, 1, PALETTE.white, g);
    } else {
      ditherFill(g, 0, 0, SCENE_WIDTH, L.truss, [PALETTE.ink, PALETTE.ceiling]);
    }
    ditherFill(g, 0, L.truss, SCENE_WIDTH, L.wainscot - L.truss, [PALETTE.ceiling, PALETTE.wallDark, PALETTE.wall, PALETTE.wallMid]);
    for (let x = 30; x < SCENE_WIDTH; x += 30) {
      px(x, L.truss + 4, 1, L.wainscot - L.truss - 4, PALETTE.wallDark, g);
      px(x + 1, L.truss + 4, 1, L.wainscot - L.truss - 4, PALETTE.wallMid, g);
    }
    px(0, L.wainscot, SCENE_WIDTH, 1, PALETTE.wallLight, g);
    px(0, L.wainscot + 1, SCENE_WIDTH, L.backWallBottom - L.wainscot - 1, PALETTE.wallDark, g);
    for (let x = 4; x < SCENE_WIDTH; x += 10) px(x, L.wainscot + 2, 1, L.backWallBottom - L.wainscot - 3, PALETTE.wall, g);

    // Lighting truss with lamp housings.
    px(0, L.truss - 3, SCENE_WIDTH, 1, PALETTE.trussLight, g);
    px(0, L.truss - 2, SCENE_WIDTH, 2, PALETTE.truss, g);
    for (let x = 2; x < SCENE_WIDTH; x += 8) {
      px(x, L.truss - 8, 1, 5, PALETTE.truss, g);
      px(x + 4, L.truss - 8, 1, 5, PALETTE.truss, g);
    }
    px(0, L.truss - 9, SCENE_WIDTH, 1, PALETTE.trussLight, g);
    [...L.lampXs, ...(lv('lighting') >= 1 ? U.extraLampXs : [])].forEach((x) => {
      px(x - 3, L.lampY - 4, 7, 5, PALETTE.speaker, g);
      px(x - 2, L.lampY - 4, 5, 1, PALETTE.darkGrey, g);
    });
    // Sound level 2: speakers hung from the truss, curving in at the bottom.
    if (lv('sound') >= 2) {
      const boxes = lv('sound') >= 3 ? 6 : 4;
      U.lineArrayXs.forEach((ax) => {
        px(ax + 4, L.truss, 1, U.lineArrayTop - L.truss, PALETTE.darkGrey, g);
        for (let i = 0; i < boxes; i += 1) {
          const lean = Math.floor((i * i) / 8) * (ax < SCENE_WIDTH / 2 ? 1 : -1);
          const by = U.lineArrayTop + i * 5;
          px(ax + lean, by, 10, 4, PALETTE.speaker, g);
          px(ax + lean, by, 10, 1, PALETTE.speakerEdge, g);
          px(ax + lean + 2, by + 2, 6, 1, PALETTE.cone, g);
        }
      });
    }

    // Room floor around the dance floor.
    ditherFill(g, 0, L.backWallBottom, SCENE_WIDTH, L.ledgeTop - L.backWallBottom, [PALETTE.floorDark, PALETTE.floor, PALETTE.floorLight]);
    px(0, L.backWallBottom, SCENE_WIDTH, 1, PALETTE.outline, g);
    for (let i = 0; i <= 12; i += 1) {
      // Floorboards converge on the same point as the tiles.
      const bottomX = (i * SCENE_WIDTH) / 12;
      for (let y = L.backWallBottom + 1; y < L.ledgeTop; y += 1) {
        const t = (y - L.vanishY) / (L.ledgeTop - L.vanishY);
        px(SCENE_WIDTH / 2 + (bottomX - SCENE_WIDTH / 2) * t, y, 1, 1, PALETTE.floorDark, g);
      }
    }
    // Unlit dance floor tiles, with a rim.
    TILES.forEach((tile) => {
      tile.spans.forEach((s, i) => px(s.x, s.y, s.w, 1, i === 0 ? PALETTE.tileEdge : i === tile.spans.length - 1 ? PALETTE.tileShade : PALETTE.tileOff, g));
    });

    // Bar: mirror and shelves of bottles. Bar level 3 backlights the mirror.
    ditherFill(
      g,
      L.barLeft,
      84,
      L.barRight - L.barLeft,
      30,
      lv('bar') >= 3 ? [PALETTE.amberDark, PALETTE.amber, PALETTE.amberDark] : [PALETTE.wallMid, PALETTE.wallLight],
    );
    px(L.barLeft, 83, L.barRight - L.barLeft, 1, PALETTE.brassDark, g);
    L.shelfYs.forEach((sy, s) => {
      for (let x = L.barLeft + 3, i = 0; x < L.barRight - 3; x += 5, i += 1) {
        const colour = pick(BOTTLE_COLOURS, i * 5 + s * 3 + 1);
        const tall = (i + s) % 3 !== 0;
        const bottle = tall ? SPRITES.bottle : SPRITES.bottle.slice(2);
        paintGrid(g, bottle, x, sy - bottle.length, (c) => (c === 'B' ? colour : c === 'b' ? PALETTE.outline : inkResolver(c)));
      }
      px(L.barLeft, sy, L.barRight - L.barLeft, 2, PALETTE.woodLight, g);
      px(L.barLeft, sy + 2, L.barRight - L.barLeft, 1, PALETTE.woodDark, g);
    });

    // Speaker stacks either side of the booth.
    [L.speakerLeftX, L.speakerRightX].forEach((sx) => {
      px(sx, L.speakerTop, L.speakerWidth, L.boothBottom - L.speakerTop, PALETTE.speaker, g);
      px(sx, L.speakerTop, L.speakerWidth, 1, PALETTE.speakerEdge, g);
      px(sx, L.speakerTop + 30, L.speakerWidth, 1, PALETTE.speakerEdge, g);
      px(sx, L.speakerTop, 1, L.boothBottom - L.speakerTop, PALETTE.speakerEdge, g);
    });

    // LED wall frame behind the DJ.
    px(L.ledLeft - 1, L.ledTop - 1, L.ledRight - L.ledLeft + 2, L.ledBottom - L.ledTop + 2, PALETTE.outline, g);

    // Lounge, back right: velvet sofa and a low table.
    const lx = L.loungeLeft;
    px(lx + 2, 104, 42, 12, PALETTE.velvet, g);
    px(lx + 2, 104, 42, 1, PALETTE.velvetLight, g);
    for (let x = lx + 6; x < lx + 44; x += 8) px(x, 106, 1, 9, PALETTE.pinkDark, g);
    px(lx, 112, 46, 12, PALETTE.velvetLight, g);
    px(lx, 112, 46, 1, PALETTE.pinkLight, g);
    px(lx, 122, 46, 2, PALETTE.pinkDark, g);
    px(lx + 14, 126, 18, 4, PALETTE.woodLight, g);
    px(lx + 14, 130, 18, 1, PALETTE.woodDark, g);
    px(lx + 16, 131, 2, 5, PALETTE.woodDark, g);
    px(lx + 28, 131, 2, 5, PALETTE.woodDark, g);
    px(lx + 18, 123, 2, 3, PALETTE.cyan, g);
    px(lx + 25, 122, 2, 4, PALETTE.amber, g);
    // VIP level 3: gold trim and a champagne bucket.
    if (lv('vip') >= 3) {
      px(lx + 2, 104, 42, 1, PALETTE.gold, g);
      px(lx, 112, 46, 1, PALETTE.gold, g);
      px(lx + 20, 121, 6, 5, PALETTE.grey, g);
      px(lx + 20, 121, 6, 1, PALETTE.white, g);
      px(lx + 21, 118, 1, 3, PALETTE.limeDark, g);
      px(lx + 24, 117, 1, 4, PALETTE.limeDark, g);
    }
    // VIP level 1: brass posts and a velvet rope in front of the lounge.
    if (lv('vip') >= 1) {
      [U.vipRopeLeft, U.vipRopeRight].forEach((x) => {
        px(x, U.vipRopeY - 10, 2, 10, PALETTE.brass, g);
        px(x - 1, U.vipRopeY - 11, 4, 2, PALETTE.gold, g);
        px(x - 1, U.vipRopeY, 4, 1, PALETTE.brassDark, g);
      });
      for (let x = U.vipRopeLeft + 2; x < U.vipRopeRight; x += 1) {
        const t = (x - U.vipRopeLeft) / (U.vipRopeRight - U.vipRopeLeft);
        const sag = Math.round(Math.sin(t * Math.PI) * 3);
        px(x, U.vipRopeY - 8 + sag, 1, 2, PALETTE.velvetLight, g);
      }
    }

    // Air conditioning units high on the back wall.
    if (lv('aircon') >= 1) U.airconSpots.forEach((spot) => paintGrid(g, SPRITES.aircon, spot.x, spot.y, inkResolver));
    // Free water station by the bar.
    if (lv('water') >= 1) paintGrid(g, SPRITES.cooler, U.coolerX, U.coolerY, inkResolver);

    // Dance floor level 2: podiums at the sides of the floor.
    if (lv('floor') >= 2) {
      U.podiums.forEach((p) => {
        px(p.x, p.top - 2, p.w, 3, PALETTE.boothLight, g);
        px(p.x, p.top + 1, p.w, 12, PALETTE.booth, g);
        px(p.x, p.top + 13, p.w, 1, PALETTE.outline, g);
        px(p.x + 2, p.top + 5, p.w - 4, 1, PALETTE.pinkDark, g);
      });
    }

    // Front ledge, cut away so the room shows, with a doorway.
    for (let y = L.ledgeTop; y < L.ledgeBottom; y += 1) {
      const colour = y === L.ledgeTop ? PALETTE.brickLight : y === L.ledgeBottom - 1 ? PALETTE.brickDark : PALETTE.brick;
      px(0, y, L.doorLeft, 1, colour, g);
      px(L.doorRight, y, SCENE_WIDTH - L.doorRight, 1, colour, g);
    }
    for (let x = 6; x < SCENE_WIDTH; x += 12) {
      if (x > L.doorLeft - 2 && x < L.doorRight) continue;
      px(x, L.ledgeTop + 1, 1, 3, PALETTE.brickDark, g);
      px(x + 6, L.ledgeTop + 4, 1, 3, PALETTE.brickDark, g);
    }
    px(L.doorLeft - 2, L.ledgeTop - 18, 2, 26, PALETTE.brassDark, g);
    px(L.doorRight, L.ledgeTop - 18, 2, 26, PALETTE.brassDark, g);
    px(L.doorLeft - 2, L.ledgeTop - 19, L.doorRight - L.doorLeft + 4, 2, PALETTE.brass, g);
    // Door staff level 3: a camera over the door.
    if (lv('door') >= 3) paintGrid(g, SPRITES.camera, U.cameraX, U.cameraY, inkResolver);

    // Footpath and road.
    ditherFill(g, 0, L.ledgeBottom, SCENE_WIDTH, L.kerbY - L.ledgeBottom, [PALETTE.pavement, PALETTE.pavementLight]);
    for (let x = 0; x < SCENE_WIDTH; x += 15) px(x, L.ledgeBottom, 1, L.kerbY - L.ledgeBottom, PALETTE.pavement, g);
    px(0, L.ledgeBottom + 12, SCENE_WIDTH, 1, PALETTE.pavement, g);
    px(0, L.kerbY, SCENE_WIDTH, 2, PALETTE.kerb, g);
    px(0, L.kerbY + 2, SCENE_WIDTH, SCENE_HEIGHT - L.kerbY - 2, PALETTE.road, g);
    for (let x = 4; x < SCENE_WIDTH; x += 24) px(x, SCENE_HEIGHT - 3, 12, 1, PALETTE.brassDark, g);

    // Food truck at the kerb, left of the queue.
    if (lv('foodtruck') >= 1) {
      const tx = U.truckX;
      const ty = U.truckY;
      px(tx, ty, 17, 18, PALETTE.amber, g);
      px(tx, ty, 17, 2, PALETTE.amberDark, g);
      px(tx + 2, ty + 5, 12, 6, PALETTE.ink, g);
      px(tx + 2, ty + 5, 12, 1, PALETTE.red, g);
      px(tx + 3, ty + 7, 3, 3, PALETTE.lime, g);
      px(tx + 8, ty + 7, 4, 2, PALETTE.amberDark, g);
      px(tx, ty + 12, 17, 1, PALETTE.red, g);
      px(tx + 2, ty + 18, 4, 3, PALETTE.ink, g);
      px(tx + 11, ty + 18, 4, 3, PALETTE.ink, g);
    }

    // Rope line for the queue.
    const ropeY = L.streetFeetY - 14;
    [L.queueXs[0] + 9, (L.queueXs[MAX_QUEUE - 1] ?? 20) - 10].forEach((x) => {
      px(x, ropeY - 1, 2, 15, PALETTE.brass, g);
      px(x - 1, ropeY - 2, 4, 2, PALETTE.gold, g);
      px(x - 1, L.streetFeetY, 4, 1, PALETTE.brassDark, g);
    });
  };

  // Drawn after the staff behind them: bar counter and booth front.
  const drawFronts = (g: CanvasRenderingContext2D, levels: UpgradeLevels): void => {
    const L = LAYOUT;
    const U = UPGRADE_LAYOUT;
    const w = L.barRight - L.barLeft;
    px(L.barLeft, L.counterTop, w, 2, PALETTE.counterLight, g);
    px(L.barLeft, L.counterTop + 2, w, 3, PALETTE.counterTop, g);
    px(L.barLeft, L.counterTop + 5, w, 1, PALETTE.woodDark, g);
    ditherFill(g, L.barLeft, L.counterTop + 6, w, L.counterBottom - L.counterTop - 6, [PALETTE.wood, PALETTE.woodDark]);
    for (let x = L.barLeft + 5; x < L.barRight; x += 10) {
      px(x, L.counterTop + 8, 1, L.counterBottom - L.counterTop - 11, PALETTE.woodLight, g);
      px(x + 1, L.counterTop + 8, 1, L.counterBottom - L.counterTop - 11, PALETTE.woodDark, g);
    }
    px(L.barLeft, L.counterBottom - 3, w, 1, PALETTE.brass, g);
    px(L.barRight, L.counterTop, 1, L.counterBottom - L.counterTop, PALETTE.outline, g);
    px(L.barLeft + 8, L.counterTop - 3, 2, 3, PALETTE.amber, g);
    px(L.barLeft + 38, L.counterTop - 4, 3, 4, PALETTE.cyan, g);
    px(L.barLeft + 38, L.counterTop - 4, 3, 1, PALETTE.white, g);
    if (levelOf(levels, 'bar') >= 3) px(L.barLeft, L.counterTop, w, 1, PALETTE.gold, g);
    // Bar level 1: beer taps on the counter.
    if (levelOf(levels, 'bar') >= 1) {
      U.taps.forEach((tx, i) => {
        px(tx, L.counterTop - 6, 1, 6, PALETTE.grey, g);
        px(tx + 1, L.counterTop - 6, 1, 6, PALETTE.white, g);
        px(tx - 1, L.counterTop - 10, 3, 4, pick([PALETTE.amber, PALETTE.lime, PALETTE.red], i), g);
      });
    }

    // Booth: decks on top, panel in front.
    const bw = L.boothRight - L.boothLeft;
    px(L.boothLeft, L.boothTop, bw, 3, PALETTE.boothLight, g);
    px(L.boothLeft, L.boothTop + 3, bw, 1, PALETTE.outline, g);
    ditherFill(g, L.boothLeft, L.boothTop + 4, bw, L.boothBottom - L.boothTop - 4, [PALETTE.booth, PALETTE.boothDark]);
    px(L.boothLeft, L.boothTop, 1, L.boothBottom - L.boothTop, PALETTE.outline, g);
    px(L.boothRight - 1, L.boothTop, 1, L.boothBottom - L.boothTop, PALETTE.outline, g);
    [L.boothLeft + 6, L.boothRight - 20].forEach((dx) => {
      px(dx, L.boothTop - 2, 14, 2, PALETTE.speaker, g);
      px(dx + 3, L.boothTop - 3, 8, 1, PALETTE.darkGrey, g);
    });
    px(L.djX - 4, L.boothTop - 2, 8, 2, PALETTE.darkGrey, g);
    // Better DJ booth: gold trim and a lit front panel.
    if (levelOf(levels, 'booth') >= 1) {
      px(L.boothLeft, L.boothTop, bw, 1, PALETTE.gold, g);
      px(L.boothLeft + 4, U.boothGlowY, bw - 8, 1, PALETTE.gold, g);
      px(L.boothLeft + 4, U.boothGlowY + 6, bw - 8, 1, PALETTE.gold, g);
    }
  };

  // The still layers are redrawn when the club's add-ons change.
  const [backLayer, backCtx] = makeCanvas(SCENE_WIDTH, SCENE_HEIGHT);
  const [frontLayer, frontCtx] = makeCanvas(SCENE_WIDTH, SCENE_HEIGHT);
  let layersKey: string | null = null;
  const refreshLayers = (levels: UpgradeLevels): void => {
    const key = JSON.stringify(Object.entries(levels).sort(([a], [b]) => a.localeCompare(b)));
    if (key === layersKey) return;
    layersKey = key;
    backCtx.clearRect(0, 0, SCENE_WIDTH, SCENE_HEIGHT);
    frontCtx.clearRect(0, 0, SCENE_WIDTH, SCENE_HEIGHT);
    drawBack(backCtx, levels);
    drawFronts(frontCtx, levels);
  };
  refreshLayers(state.upgrades);

  // ---------- Dancers ----------

  const inside = (): Point => ({ x: LAYOUT.doorX, y: LAYOUT.insideY });
  const spotOf = (d: Dancer): Point => spotsFor(state.upgrades)[d.spot] ?? { x: d.x, y: d.y };

  // Keep the dancer list in step with the crowd: new dancers walk in, extras walk out.
  const syncDancers = (snap: boolean): void => {
    const target = dancerTarget(state);
    const spots = spotsFor(state.upgrades);
    const exitPath = (): Point[] => [inside(), { x: LAYOUT.doorX, y: LAYOUT.streetFeetY }, { x: LAYOUT.exitX, y: LAYOUT.streetFeetY }];
    // A smaller floor (a new club) sends dancers on spots that no longer exist home.
    dancers
      .filter((d) => !d.leaving && d.spot >= spots.length)
      .forEach((d) => {
        d.leaving = true;
        d.path = exitPath();
      });
    const staying = dancers.filter((d) => !d.leaving);
    if (staying.length < target) {
      let arrivals = 0;
      const used = new Set(staying.map((d) => d.spot));
      for (let spot = 0; spot < spots.length && used.size < target; spot += 1) {
        if (used.has(spot)) continue;
        const rejoining = dancers.find((d) => d.leaving && d.spot === spot);
        const home = spots[spot] ?? inside();
        if (rejoining) {
          rejoining.leaving = false;
          rejoining.path = [home];
        } else {
          const id = nextId;
          nextId += 1;
          dancers.push({
            id,
            spot,
            x: LAYOUT.doorX,
            y: LAYOUT.streetFeetY,
            look: lookFor(id),
            style: id % 6,
            leaving: false,
            path: [inside(), home],
            delay: arrivals * 0.4,
            hold: 0,
          });
          arrivals += 1;
        }
        used.add(spot);
      }
    } else if (staying.length > target) {
      [...staying]
        .sort((a, b) => b.spot - a.spot)
        .slice(0, staying.length - target)
        .sort((a, b) => b.y - a.y)
        .forEach((d, i) => {
          d.leaving = true;
          d.hold = i * 0.3;
          d.path = exitPath();
        });
    }
    if (snap) {
      dancers = dancers.filter((d) => !d.leaving);
      dancers.forEach((d) => {
        const home = spotOf(d);
        d.x = home.x;
        d.y = home.y;
        d.path = [];
        d.delay = 0;
        d.hold = 0;
      });
    }
  };

  const stepDancers = (dt: number): void => {
    dancers.forEach((d) => {
      if (d.delay > 0) {
        d.delay = Math.max(0, d.delay - dt);
        return;
      }
      if (d.hold > 0) {
        d.hold = Math.max(0, d.hold - dt);
        return;
      }
      let budget = (d.leaving ? EXIT_SPEED : WALK_SPEED) * dt;
      while (budget > 0 && d.path.length > 0) {
        const goal = d.path[0];
        if (!goal) break;
        const dx = goal.x - d.x;
        const dy = goal.y - d.y;
        const dist = Math.hypot(dx, dy);
        if (dist <= budget) {
          d.x = goal.x;
          d.y = goal.y;
          budget -= dist;
          d.path.shift();
        } else {
          d.x += (dx / dist) * budget;
          d.y += (dy / dist) * budget;
          budget = 0;
        }
      }
    });
    dancers = dancers.filter((d) => !(d.leaving && d.path.length === 0));
  };

  const dancePose = (d: Dancer, beat: number, beatPhase: number): Pose => {
    const offBeat = (beat + d.id) % 2 === 0;
    const bob = beatPhase < 0.5 === offBeat ? 1 : 0;
    const flip = (Math.floor(beat / 2) + d.id) % 2 === 0;
    switch (d.style) {
      case 0:
        return { torso: beat % 2 === 0 ? 'armsUp' : 'idle', legs: beat % 2 === 0 ? 'stand' : 'bend', flip, bob };
      case 1:
        return { torso: beat % 4 < 2 ? 'point' : 'idle', legs: beat % 2 === 0 ? 'step' : 'stand', flip: beat % 4 < 2 ? flip : !flip, bob };
      case 2:
        return { torso: beat % 2 === 0 ? 'clap' : 'idle', legs: 'bend', flip, bob };
      case 3:
        return { torso: beat % 2 === 0 ? 'roof' : 'fist', legs: beat % 2 === 0 ? 'bend' : 'stand', flip, bob };
      case 4:
        return { torso: beat % 4 === 3 ? 'armsUp' : 'fist', legs: beat % 2 === 0 ? 'step' : 'stand', flip: beat % 4 < 2, bob };
      default:
        return { torso: (beat + 1) % 4 === 0 ? 'armsUp' : 'point', legs: beat % 2 === 0 ? 'bend' : 'step', flip: !flip, bob };
    }
  };

  // ---------- Drawing, every frame ----------

  const person = (look: Look, pose: Pose, feetX: number, feetY: number, overlays: readonly OverlayKey[] = []): void => {
    const frame = personFrame(look, pose, overlays);
    ctx.drawImage(frame, Math.round(feetX - PERSON_WIDTH / 2), Math.round(feetY - PERSON_HEIGHT + pose.bob));
  };

  const drawLedWall = (beat: number, beatPhase: number, musicOn: boolean, band: number): void => {
    const L = LAYOUT;
    for (let y = L.ledTop; y < L.ledBottom; y += 4) {
      for (let x = L.ledLeft; x < L.ledRight; x += 4) {
        const cx = (x - L.ledLeft) / 4;
        const cy = (y - L.ledTop) / 4;
        let colour: string = PALETTE.boothDark;
        if (musicOn) {
          const wave = Math.sin(cx * 0.7 + beat * 0.9) * 2 + 5 - cy;
          const ring = Math.abs(Math.hypot(cx - 7, cy - 4.5) - ((beat % 4) + beatPhase) * 2.2) < 0.9;
          if (ring && band >= 2) colour = pick(BEAM_COLOURS, beat);
          else if (wave > 0 && band >= 1) colour = pick(TILE_RAMPS, Math.floor(cx / 3) + beat)[0];
          else colour = PALETTE.booth;
        }
        px(x, y, 3, 3, colour);
      }
    }
  };

  const drawSpeakerCones = (beatPhase: number, musicOn: boolean): void => {
    const pump = musicOn && beatPhase < 0.2 ? 1 : 0;
    [LAYOUT.speakerLeftX, LAYOUT.speakerRightX].forEach((sx) => {
      [LAYOUT.speakerTop + 14, LAYOUT.speakerTop + 44].forEach((cy) => {
        const cx = sx + LAYOUT.speakerWidth / 2;
        const r = 4 + pump;
        for (let dy = -r; dy <= r; dy += 1) {
          const half = Math.round(Math.sqrt(r * r - dy * dy));
          px(cx - half, cy + dy, half * 2, 1, dy < -1 ? PALETTE.coneLight : PALETTE.cone);
        }
        px(cx - 1, cy - 1, 2, 2, PALETTE.ink);
      });
      px(sx + 3, LAYOUT.speakerTop + 26, 5, 2, PALETTE.speakerEdge);
    });
  };

  const drawBoothLeds = (beat: number, musicOn: boolean, band: number): void => {
    for (let i = 0; i < 9; i += 1) {
      const lit = musicOn && (i + beat) % 5 < 2 + band;
      const colour = lit ? pick(TILE_RAMPS, beat + band + i)[1] : PALETTE.boothDark;
      px(LAYOUT.boothLeft + 5 + i * 6, LAYOUT.boothTop + 14, 3, 2, colour);
    }
  };

  const drawTiles = (beat: number, band: number, pattern: number): void => {
    const ramps = TILE_RAMPS.slice(0, 2 + band);
    TILES.forEach((tile) => {
      // Patterns from the shop: 1 is a checkerboard, 2 a ripple out from the middle.
      const ripple = Math.round(Math.hypot(tile.col - 3.5, (tile.row - 2.5) * 1.4));
      const lit =
        pattern === 1
          ? (tile.col + tile.row + beat) % 2 === 0
          : pattern === 2
            ? (((ripple - beat) % 4) + 4) % 4 < Math.max(1, Math.min(2, band))
            : (tile.col * 3 + tile.row * 5 + beat) % 4 < band + 1;
      if (!lit) return;
      const ramp: Ramp = pick(ramps, tile.col + tile.row * 2 + beat);
      tile.spans.forEach((s, i) => {
        const colour = i === 0 ? ramp[2] : i >= tile.spans.length - 2 ? ramp[0] : ramp[1];
        px(s.x, s.y, s.w, 1, colour);
        if (i > 0 && i < tile.spans.length - 2) px(s.x, s.y, 1, 1, ramp[2]);
      });
    });
  };

  const drawBeams = (t: number, beat: number, band: number, lightingLevel: number): void => {
    const extraLamps = lightingLevel >= 1;
    const lamps: readonly number[] = extraLamps ? [...LAYOUT.lampXs, ...UPGRADE_LAYOUT.extraLampXs] : LAYOUT.lampXs;
    // Lighting level 3 runs every lamp at once.
    const beams = lightingLevel >= 3 ? lamps.length : Math.min(lamps.length, band + 1 + (extraLamps ? 2 : 0));
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < beams; i += 1) {
      const lampX = lamps[(i * 3 + 1) % lamps.length] ?? 90;
      const colour = pick(BEAM_COLOURS, i + Math.floor(beat / 4));
      const targetX = 90 + Math.sin(t * 1.1 + i * 1.9) * 56;
      const targetY = 176 + Math.cos(t * 0.9 + i) * 18;
      const top = LAYOUT.lampY;
      ctx.globalAlpha = 0.09 + band * 0.025;
      ctx.fillStyle = colour;
      for (let y = top; y < targetY; y += 1) {
        const k = (y - top) / (targetY - top);
        const cx = lampX + (targetX - lampX) * k;
        const half = 1 + k * 10;
        ctx.fillRect(Math.round(cx - half), y, Math.round(half * 2), 1);
      }
      // Pool of light where the beam lands, dithered at the edge.
      ctx.globalAlpha = 0.22 + band * 0.04;
      for (let dy = -6; dy <= 6; dy += 1) {
        const half = Math.round(16 * Math.sqrt(1 - (dy * dy) / 49));
        for (let dx = -half; dx <= half; dx += 1) {
          const edge = Math.abs(dx) > half - 4;
          const x = Math.round(targetX + dx);
          const y = Math.round(targetY + dy);
          if (!edge || dithered(x, y, 0.5)) ctx.fillRect(x, y, 1, 1);
        }
      }
      ctx.globalAlpha = 1;
      px(lampX - 2, top - 1, 5, 2, colour);
    }
    ctx.globalCompositeOperation = 'source-over';
  };

  const drawMirrorBall = (beat: number, band: number, musicOn: boolean, style: number): void => {
    const { mirrorBallX: bx, mirrorBallY: by } = LAYOUT;
    const r = style >= 2 ? 9 : 6;
    px(bx, LAYOUT.truss, 1, by - r - 1 - LAYOUT.truss, PALETTE.darkGrey);
    const gold = style >= 1;
    const hi = gold ? PALETTE.gold : PALETTE.white;
    const mid = gold ? PALETTE.amber : PALETTE.grey;
    const low = gold ? PALETTE.amberDark : PALETTE.darkGrey;
    for (let dy = -r; dy <= r; dy += 1) {
      for (let dx = -r; dx <= r; dx += 1) {
        if (dx * dx + dy * dy > r * r + 2) continue;
        const facet = (Math.floor((dx + 10) / 2) + Math.floor((dy + 10) / 2) + (musicOn ? beat : 0)) % 2 === 0;
        const lightSide = dx + dy < 0;
        const colour = lightSide ? (facet ? hi : mid) : facet ? mid : low;
        px(bx + dx, by + dy, 1, 1, colour);
      }
    }
    if (musicOn && band >= 1) paintGrid(ctx, SPRITES.star, bx - 6, by - 6, inkResolver);
  };

  const drawSparkles = (beat: number, band: number): void => {
    for (let i = 0; i < 8 + band * 5; i += 1) {
      const sx = 4 + ((i * 37 + beat * 11) % 172);
      const sy = 40 + ((i * 23 + beat * 7) % 170);
      px(sx, sy, 1, 1, PALETTE.white);
      if (i % 3 === 0) {
        px(sx - 1, sy, 3, 1, PALETTE.cyanLight);
        px(sx, sy - 1, 1, 3, PALETTE.cyanLight);
      }
    }
  };

  const drawNeon = (t: number, lit: boolean, look: { sign: string; bar: string }): void => {
    const sign = SPRITES.cocktailSign;
    const x = 18;
    const y = 66;
    if (lit) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.18 + Math.sin(t * 3) * 0.03;
      px(x - 3, y - 3, sign[0].length + 6, sign.length + 6, look.sign);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    }
    paintGrid(ctx, sign, x, y, (c) => (lit ? (c === 'M' ? look.sign : inkResolver(c)) : c === '.' ? null : PALETTE.wallLight));
    // Club name bar above the LED wall, high on the wall where short screens can cut it.
    const barColour = lit ? look.bar : PALETTE.wallLight;
    px(LAYOUT.ledLeft + 4, 44, LAYOUT.ledRight - LAYOUT.ledLeft - 8, 1, barColour);
    px(LAYOUT.ledLeft + 4, 56, LAYOUT.ledRight - LAYOUT.ledLeft - 8, 1, barColour);
    for (let i = 0; i < 7; i += 1) px(LAYOUT.ledLeft + 8 + i * 7, 48, 4, 5, lit ? pick(BEAM_COLOURS, i) : PALETTE.wallMid);
  };

  const drawQueue = (beat: number, count: number, shift: number): void => {
    for (let i = 0; i < count; i += 1) {
      const x = (LAYOUT.queueXs[i] ?? 0) - shift;
      const shuffle = (beat + i) % 6 === 0;
      const pose: Pose = { torso: (beat + i * 3) % 8 === 0 ? 'point' : 'idle', legs: shuffle ? 'step' : 'stand', flip: i % 2 === 0, bob: 0 };
      person(lookFor(100 + i * 3), pose, x + (shuffle ? 1 : 0), LAYOUT.streetFeetY);
    }
  };

  const drawPoliceCar = (t: number): void => {
    const x = 160;
    const y = 236;
    px(x, y + 6, 22, 10, PALETTE.white);
    px(x, y + 12, 22, 2, PALETTE.police);
    px(x + 4, y, 18, 6, PALETTE.policeDark);
    px(x + 6, y + 1, 7, 4, PALETTE.cyanDark);
    px(x + 4, y + 16, 5, 4, PALETTE.ink);
    const red = Math.floor(t * flashRate() * 1.5) % 2 === 0;
    px(x + 8, y - 2, 5, 2, red ? PALETTE.sirenRed : PALETTE.redDark);
    px(x + 13, y - 2, 5, 2, red ? PALETTE.policeDark : PALETTE.sirenBlue);
  };

  // Red and blue light from the police car, strongest at the door and fading across the room.
  const drawSiren = (t: number, strong: boolean): void => {
    const red = Math.floor(t * flashRate()) % 2 === 0;
    const colour = red ? PALETTE.sirenRed : PALETTE.sirenBlue;
    const peak = strong ? 0.4 : 0.3;
    const sourceX = red ? LAYOUT.doorRight + 8 : LAYOUT.doorLeft;
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = colour;
    for (let x = 0; x < SCENE_WIDTH; x += 4) {
      const near = 1 - Math.min(1, Math.abs(x + 2 - sourceX) / 120);
      ctx.globalAlpha = peak * near * near;
      ctx.fillRect(x, LAYOUT.ledgeTop - 6, 4, SCENE_HEIGHT - LAYOUT.ledgeTop + 6);
      ctx.globalAlpha = peak * 0.45 * near * near * near;
      ctx.fillRect(x, LAYOUT.floorTop, 4, LAYOUT.ledgeTop - 6 - LAYOUT.floorTop);
    }
    if (strong) {
      ctx.globalAlpha = 0.08;
      ctx.fillRect(0, 0, SCENE_WIDTH, SCENE_HEIGHT);
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    drawPoliceCar(t);
  };

  const drawScuffle = (t: number): void => {
    const jolt = Math.floor(t * 8) % 2;
    const { fightX: fx, fightY: fy } = LAYOUT;
    [
      [0, 0, 11],
      [-9, 3, 7],
      [9, 2, 8],
      [-3, -8, 7],
      [5, -6, 6],
    ].forEach(([dx = 0, dy = 0, r = 6], i) => {
      const cx = fx + dx + (i % 2 === jolt ? 1 : -1);
      const cy = fy + dy - jolt;
      for (let y = -r; y <= r; y += 1) {
        const half = Math.round(Math.sqrt(r * r - y * y) * 1.2);
        for (let x = -half; x <= half; x += 1) {
          const shade = y + x * 0.3 < -r * 0.3 ? PALETTE.white : y > r * 0.4 ? PALETTE.darkGrey : PALETTE.grey;
          if (Math.abs(x) >= half - 1 && !dithered(cx + x, cy + y, 0.5)) continue;
          px(cx + x, cy + y, 1, 1, shade);
        }
      }
    });
    // Fists, a shoe and impact stars flying out of the cloud.
    px(fx - 16 - jolt * 2, fy - 4, 3, 3, PALETTE.outline);
    px(fx - 15 - jolt * 2, fy - 3, 2, 2, pick(SKIN_TONES, 1)[2]);
    px(fx + 15 + jolt * 2, fy - 10, 3, 3, PALETTE.outline);
    px(fx + 16 + jolt * 2, fy - 9, 2, 2, pick(SKIN_TONES, 4)[2]);
    px(fx + 6, fy + 10 + jolt, 4, 2, PALETTE.darkGrey);
    paintGrid(ctx, SPRITES.star, fx - 18 + jolt * 3, fy - 18, inkResolver);
    paintGrid(ctx, SPRITES.star, fx + 12, fy - 20 + jolt * 3, inkResolver);
  };

  // ---------- Add-ons that move ----------

  const drawSubs = (beatPhase: number, musicOn: boolean): void => {
    const pump = musicOn && beatPhase < 0.2 ? 1 : 0;
    UPGRADE_LAYOUT.subXs.forEach((sx) => {
      const top = UPGRADE_LAYOUT.subTop;
      px(sx, top, 14, 12, PALETTE.speaker);
      px(sx, top, 14, 1, PALETTE.speakerEdge);
      const cx = sx + 7;
      const cy = top + 6;
      const r = 4 + pump;
      for (let dy = -r; dy <= r; dy += 1) {
        const half = Math.round(Math.sqrt(r * r - dy * dy));
        px(cx - half, cy + dy, half * 2, 1, dy < -1 ? PALETTE.coneLight : PALETTE.cone);
      }
      px(cx - 1, cy - 1, 2, 2, PALETTE.ink);
    });
  };

  const drawTrussStrip = (beat: number, musicOn: boolean): void => {
    for (let x = 0; x < SCENE_WIDTH; x += 3) {
      const colour = musicOn ? pick(BEAM_COLOURS, Math.floor(x / 12) + beat) : PALETTE.trussLight;
      px(x, LAYOUT.truss - 3, 2, 1, colour);
    }
  };

  const drawLasers = (t: number): void => {
    const { laserX: lx, laserY: ly } = UPGRADE_LAYOUT;
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.55;
    for (let i = 0; i < 6; i += 1) {
      const angle = -Math.PI / 2 + Math.sin(t * 0.8 + i * 0.9) * 1.1;
      ctx.fillStyle = i % 2 === 0 ? PALETTE.lime : PALETTE.cyan;
      for (let r = 4; r < 140; r += 1) {
        const x = Math.round(lx + Math.cos(angle) * r);
        const y = Math.round(ly + Math.sin(angle) * r);
        if (x < 0 || x >= SCENE_WIDTH || y < 0) break;
        ctx.fillRect(x, y, 1, 1);
      }
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    px(lx - 3, ly - 2, 6, 2, PALETTE.lime);
  };

  // Lights chase around the rim of the dance floor.
  const drawFloorEdge = (beat: number, level: number): void => {
    const y = LAYOUT.floorBottom - 1;
    const half = LAYOUT.floorHalfWidth;
    for (let x = SCENE_WIDTH / 2 - half, i = 0; x < SCENE_WIDTH / 2 + half; x += 4, i += 1) {
      const lit = (i + beat) % 3 === 0;
      px(x, y, 2, 1, lit ? PALETTE.white : level >= 3 ? PALETTE.pink : PALETTE.violet);
    }
  };

  const drawVipSign = (t: number, lit: boolean): void => {
    const { vipSignX: x, vipSignY: y } = UPGRADE_LAYOUT;
    const glow = lit ? 0.16 + Math.sin(t * 2.5) * 0.04 : 0;
    if (glow > 0) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = glow;
      px(x - 3, y - 3, 24, 16, PALETTE.amber);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    }
    SPRITES.vipSign.forEach((row, r) => {
      for (let c = 0; c < row.length; c += 1) {
        if (row.charAt(c) === '.') continue;
        px(x + c * 2, y + r * 2, 2, 2, lit ? PALETTE.gold : PALETTE.wallLight);
      }
    });
  };

  // Rooftop: festoon lights strung across the sky, twinkling.
  const drawFestoon = (t: number, lit: boolean): void => {
    for (let x = 4; x < SCENE_WIDTH; x += 8) {
      const sag = Math.round(Math.sin(((x % 60) / 60) * Math.PI) * 5);
      const y = 6 + sag;
      px(x, y - 1, 8, 1, PALETTE.darkGrey);
      const on = lit && (Math.floor(t * 2) + x) % 5 !== 0;
      px(x + 3, y, 2, 2, on ? PALETTE.doorGlow : PALETTE.brassDark);
    }
  };

  // Fog: soft drifting bands over the floor.
  const drawFog = (t: number): void => {
    ctx.globalAlpha = 0.1;
    for (let i = 0; i < 4; i += 1) {
      const y = LAYOUT.floorTop - 10 + i * 18;
      const drift = Math.sin(t * 0.4 + i) * 20;
      for (let x = -20; x < SCENE_WIDTH + 20; x += 2) {
        const thick = 6 + Math.round(Math.sin(x * 0.08 + t * 0.6 + i) * 3);
        if (dithered(x, y, 0.5)) ctx.fillStyle = PALETTE.grey;
        else ctx.fillStyle = PALETTE.white;
        ctx.fillRect(Math.round(x + drift), y, 2, thick);
      }
    }
    ctx.globalAlpha = 1;
  };

  // Photographer: a flash somewhere on the floor every couple of seconds.
  const drawCameraFlash = (t: number): void => {
    const slot = Math.floor(t / 1.7);
    if (t - slot * 1.7 > 0.15) return;
    const spot = DANCE_SPOTS[(slot * 7) % DANCE_SPOTS.length];
    if (!spot) return;
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.5;
    px(spot.x - 10, spot.y - 34, 20, 20, PALETTE.white);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    paintGrid(ctx, SPRITES.star, spot.x - 2, spot.y - 26, inkResolver);
  };

  const drawMascot = (beat: number, musicOn: boolean): void => {
    const hop = musicOn && beat % 2 === 0 ? 1 : 0;
    paintGrid(ctx, SPRITES.penguin, UPGRADE_LAYOUT.mascotX, UPGRADE_LAYOUT.mascotY - hop, inkResolver, musicOn && beat % 4 >= 2);
  };

  const drawScanner = (t: number): void => {
    const x = UPGRADE_LAYOUT.scannerX;
    const y = LAYOUT.streetFeetY;
    px(x, y - 12, 4, 12, PALETTE.darkGrey);
    px(x - 1, y - 14, 6, 3, PALETTE.speaker);
    px(x, y - 13, 4, 1, Math.floor(t * 1.5) % 2 === 0 ? PALETTE.lime : PALETTE.limeDark);
  };

  const draw = (t: number): void => {
    const beatFloat = t / BEAT_SECONDS;
    const beat = Math.floor(beatFloat);
    const beatPhase = beatFloat - beat;
    const closed = state.phase === 'closed';
    const shut = state.shutDown;
    const djHere = state.reaction !== 'dj-missing' && !closed;
    const musicOn = djHere && !shut && !closed;
    const band = musicOn ? lightBand(state.credibility) : 0;
    const fight = state.reaction === 'fight' && musicOn;
    const police = shut || state.reaction === 'police';
    const interiorH = LAYOUT.ledgeTop;
    const lv = (id: string): number => levelOf(state.upgrades, id);
    const U = UPGRADE_LAYOUT;
    const outfit = lv('outfits');
    // The strobe and LED wall add-on runs the LED wall one light band brighter.
    const ledBand = musicOn && lv('strobe') >= 1 ? Math.min(3, band + 1) : band;

    ctx.drawImage(backLayer, 0, 0);
    if (lv('rooftop') >= 1) drawFestoon(t, !shut);
    drawLedWall(beat, beatPhase, musicOn, ledBand);
    drawSpeakerCones(beatPhase, musicOn);
    if (djHere) {
      const nod = musicOn && beatPhase < 0.25 ? 1 : 0;
      const pose: Pose = { torso: musicOn && beat % 4 === 3 ? 'point' : 'idle', legs: 'stand', flip: false, bob: nod };
      person(STAFF.dj, pose, LAYOUT.djX, LAYOUT.boothTop + 14, ['headphones']);
    }
    // The bartender shakes cocktails on the beat, and wipes down slowly once the music stops.
    const shaking = musicOn ? beat % 4 < 2 : !shut && Math.floor(t / 1.5) % 2 === 0;
    const bartenderPose: Pose = { torso: shaking ? (musicOn ? 'shake' : 'point') : 'idle', legs: 'stand', flip: !musicOn && shaking, bob: 0 };
    if (lv('bar') >= 2) {
      // Bar level 2: a second bartender, shaking on the off beat.
      const [firstX = LAYOUT.bartenderX, secondX = LAYOUT.bartenderX] = U.bartenderXs;
      person(dressed(STAFF.bartender, outfit), bartenderPose, firstX, LAYOUT.counterTop + 12);
      const offShake = musicOn ? beat % 4 >= 2 : !shaking && !shut;
      person(dressed(STAFF.bartender2, outfit), { torso: offShake ? (musicOn ? 'shake' : 'point') : 'idle', legs: 'stand', flip: true, bob: 0 }, secondX, LAYOUT.counterTop + 12);
    } else {
      person(dressed(STAFF.bartender, outfit), bartenderPose, LAYOUT.bartenderX, LAYOUT.counterTop + 12);
    }
    // VIP guests in the lounge.
    if (lv('vip') >= 1 && !shut && !closed) {
      U.vipGuestXs.slice(0, lv('vip') >= 3 ? 2 : 1).forEach((gx, i) => {
        const cheers = musicOn && (beat + i * 2) % 8 < 2;
        person((i === 0 ? STAFF.vip1 : STAFF.vip2), { torso: cheers ? 'armsUp' : 'idle', legs: 'stand', flip: i === 0, bob: 0 }, gx, U.vipGuestY);
      });
    }
    ctx.drawImage(frontLayer, 0, 0);
    if (lv('sound') >= 1) drawSubs(beatPhase, musicOn);
    drawBoothLeds(beat, musicOn, band);

    // Room lighting: dim at low credibility, darker when the music stops, house lights at closing.
    if (closed && !shut) wash(0, 0, SCENE_WIDTH, interiorH, PALETTE.houseLight, 0.14);
    const interiorDark = shut ? 0.62 : closed ? 0 : !djHere ? 0.42 : [0.34, 0.22, 0.12, 0.04][band] ?? 0;
    if (interiorDark > 0) wash(0, 0, SCENE_WIDTH, interiorH, PALETTE.ink, interiorDark);

    if (musicOn) {
      drawTiles(beat, lv('floor') >= 3 ? Math.min(3, band + 1) : band, lv('tiles'));
      if (band >= 1 || lv('lighting') >= 1) drawBeams(t, beat, band, lv('lighting'));
    }
    if (lv('lighting') >= 2) drawTrussStrip(beat, musicOn);
    if (lv('floor') >= 1 && musicOn) drawFloorEdge(beat, lv('floor'));
    drawNeon(t, !shut && !closed, NEON_LOOKS[lv('neon')] ?? { sign: PALETTE.pink, bar: PALETTE.cyan });
    if (lv('vip') >= 2) drawVipSign(t, !shut && !closed);
    if (lv('mascot') >= 1 && !shut && !closed) drawMascot(beat, musicOn);
    drawMirrorBall(beat, band, musicOn, lv('ball'));

    // Door light spilling onto the footpath.
    ctx.globalCompositeOperation = 'lighter';
    wash(LAYOUT.doorLeft, LAYOUT.ledgeTop, LAYOUT.doorRight - LAYOUT.doorLeft, LAYOUT.kerbY - LAYOUT.ledgeTop, PALETTE.doorGlow, shut ? 0.05 : 0.13);
    ctx.globalCompositeOperation = 'source-over';

    // Everyone, back to front, so a full floor still reads as separate people.
    const crowd: { y: number; paint: () => void }[] = [];
    dancers
      .filter((d) => d.delay <= 0)
      .forEach((d) => {
        crowd.push({
          y: d.y,
          paint: () => {
            const walking = d.path.length > 0;
            let pose: Pose;
            if (walking) {
              const goal = d.path[0] ?? spotOf(d);
              const stride = Math.floor((d.x + d.y) / 4) % 2 === 0;
              pose = { torso: 'idle', legs: stride ? 'step' : 'stand', flip: goal.x < d.x, bob: 0 };
            } else if (musicOn && !fight) pose = dancePose(d, beat, beatPhase);
            else pose = { torso: 'idle', legs: 'stand', flip: d.id % 2 === 0, bob: 0 };
            let x = d.x;
            if (fight && !walking && Math.abs(x - LAYOUT.fightX) < 30 && Math.abs(d.y - LAYOUT.fightY) < 24) {
              x += x < LAYOUT.fightX ? -5 : 5;
              pose = { ...pose, torso: 'clap', flip: x > LAYOUT.fightX };
            }
            person(d.look, pose, x, d.y);
          },
        });
      });
    crowd.push({ y: LAYOUT.streetFeetY - 0.5, paint: () => drawQueue(beat, queueTarget(state), doorCrew(state) * QUEUE_SHIFT) });
    crowd.push({
      y: LAYOUT.streetFeetY,
      paint: () => {
        if (lv('door') >= 3) drawScanner(t);
        person(dressed(STAFF.bouncer, outfit), { torso: 'crossed', legs: 'stand', flip: false, bob: 0 }, LAYOUT.bouncerX, LAYOUT.streetFeetY, ['shades']);
        // Door staff: a second bouncer, then a host who waves people in.
        if (lv('door') >= 1)
          person(dressed(STAFF.bouncer2, outfit), { torso: 'crossed', legs: 'stand', flip: true, bob: 0 }, U.bouncer2X, LAYOUT.streetFeetY, ['shades']);
        if (lv('door') >= 2 && !police) {
          const wave = !closed && Math.floor(t / 1.2) % 3 === 0;
          person(dressed(STAFF.host, outfit), { torso: wave ? 'point' : 'idle', legs: 'stand', flip: false, bob: 0 }, U.hostX, LAYOUT.streetFeetY);
        }
      },
    });
    if (police) {
      crowd.push({
        y: LAYOUT.streetFeetY + 0.5,
        paint: () =>
          person(
            STAFF.police,
            { torso: Math.floor(t) % 3 === 0 ? 'point' : 'idle', legs: 'stand', flip: true, bob: 0 },
            LAYOUT.policeX,
            LAYOUT.streetFeetY,
            ['badge'],
          ),
      });
    }
    // The player at the front of the floor, with a small gold marker over their head, and their
    // crew. Now and then each does their class move; otherwise they hold their prop and bob to the
    // beat. With Reduce Motion they hold the still pose.
    placeFigures(state).forEach((p, k) => {
      const { figure } = p;
      crowd.push({
        y: p.y,
        paint: () => {
          const move = CLASS_MOVES[figure.classId];
          const phase = (t + k * 3.7) % MOVE_CYCLE;
          const performing = !reducedMotion.matches && !closed && phase < MOVE_SECONDS;
          const base = performing ? moveFrame(figure.classId, (phase * 1000) % loopLength(figure.classId)) : move.still;
          const bob = !performing && musicOn && !reducedMotion.matches && beatPhase < 0.25 ? 1 : base.bob;
          person(figure.look, { ...base, flip: base.flip !== p.flip, bob }, p.x, p.y);
          if (k !== 0 || !state.player) return;
          const top = p.y - PERSON_HEIGHT - 3 + (Math.floor(t * 2) % 2);
          px(p.x - 2, top, 5, 1, PALETTE.gold);
          px(p.x - 1, top + 1, 3, 1, PALETTE.gold);
          px(p.x, top + 2, 1, 1, PALETTE.amberDark);
        },
      });
    });
    if (lv('security') >= 1 && !closed) {
      crowd.push({
        y: U.securityY,
        paint: () => person(STAFF.security, { torso: 'crossed', legs: 'stand', flip: true, bob: 0 }, U.securityX, U.securityY, ['shades']),
      });
    }
    crowd.sort((a, b) => a.y - b.y).forEach((c) => c.paint());
    if (lv('fog') >= 1 && musicOn) drawFog(t);

    if (shut) wash(0, 0, SCENE_WIDTH, interiorH, PALETTE.ink, 0.3);
    if (fight) drawScuffle(t);
    if (musicOn && band >= 2) drawSparkles(beat, band);
    if (musicOn && lv('fog') >= 1) drawLasers(t);
    if (musicOn && lv('photographer') >= 1) drawCameraFlash(t);
    // Strobe: a white flash on every eighth beat, slowed right down with Reduce Motion.
    if (musicOn && lv('strobe') >= 1 && !reducedMotion.matches && beat % 8 === 0 && beatPhase < 0.12) {
      wash(0, 0, SCENE_WIDTH, LAYOUT.ledgeTop, PALETTE.white, 0.35);
    }
    if (police || (state.risk >= POLICE_RISK && !closed)) drawSiren(t, shut);
    if (state.reaction === 'flicker' && !closed) {
      const flick = Math.floor(t * (reducedMotion.matches ? 1.5 : 9));
      if ((flick * 7) % 5 < 2) wash(0, 0, SCENE_WIDTH, interiorH, PALETTE.ink, 0.78);
    }
  };

  // Once in a while the owner or a crew member says one of their class lines. The speakers take
  // turns; the bubble shows only on the live night screens, and only where it clears the top bar.
  const speak = (t: number): void => {
    const placed = placeFigures(state);
    const cycle = Math.floor(t / SAY_CYCLE);
    const into = t - cycle * SAY_CYCLE;
    const speaker = placed.length > 0 ? placed[cycle % placed.length] : undefined;
    const slot = canvas.parentElement;
    // Not on the shrunken scene of the shop and pre-night screens, where the text would dwarf it.
    const live = state.motion === 'live' && state.phase === 'open' && !state.shutDown && slot?.dataset.fit !== 'contain';
    if (!speaker || !slot || !live || into < SAY_START || into >= SAY_START + SAY_SECONDS) {
      if (!bubble.hidden) bubble.hidden = true;
      bubbleKey = '';
      return;
    }
    const scale = canvas.clientWidth / SCENE_WIDTH;
    const headX = canvas.offsetLeft + speaker.x * scale;
    const headY = canvas.offsetTop + (speaker.y - PERSON_HEIGHT + 1) * scale;
    const text = lineFor(speaker.figure.classId, Math.floor(cycle / Math.max(1, placed.length)));
    const key = `${text}|${Math.round(headX)}|${Math.round(headY)}|${slot.clientWidth}`;
    if (key === bubbleKey) return;
    bubbleKey = key;
    bubble.textContent = text;
    bubble.style.top = `${Math.round(headY)}px`;
    bubble.hidden = false;
    // Keep the bubble inside the slot, moving the tail to stay over the speaker.
    const w = bubble.offsetWidth;
    const h = bubble.offsetHeight;
    const centre = Math.min(Math.max(headX, w / 2 + 4), slot.clientWidth - w / 2 - 4);
    bubble.style.left = `${Math.round(centre)}px`;
    bubble.style.setProperty('--tail', `${Math.round(Math.min(w - 10, Math.max(10, headX - centre + w / 2)))}px`);
    // Hide it where it would reach the bars over the top of the scene.
    const slotTop = slot.getBoundingClientRect().top;
    const barsBottom = Array.from(slot.querySelectorAll<HTMLElement>('.hud, .tonight, .booking-note')).reduce(
      (low, el) => Math.max(low, el.getBoundingClientRect().bottom - slotTop),
      0,
    );
    if (headY - h - 12 < barsBottom + SAY_CLEARANCE) bubble.hidden = true;
  };

  const shouldAnimate = (): boolean =>
    state.motion === 'live' && !document.hidden && canvas.isConnected;

  // With reduced motion the scene still moves, but lights flash slowly instead of strobing.
  const flashRate = (): number => (reducedMotion.matches ? 1 : 4);

  // Drawing is capped at about 30 fps; time still adds up between draws so walking speed holds.
  const frame = (now: number): void => {
    const dt = Math.min(0.1, (now - lastFrame) / 1000);
    lastFrame = now;
    pending += dt;
    if (now - lastDraw >= FRAME_MS - 1) {
      lastDraw = now;
      const step = Math.min(0.1, pending);
      pending = 0;
      clock += step;
      stepDancers(step);
      draw(clock);
      speak(clock);
    }
    rafId = shouldAnimate() ? window.requestAnimationFrame(frame) : null;
  };

  const drawStill = (): void => {
    syncDancers(true);
    draw(clock);
    bubble.hidden = true;
  };

  const refresh = (): void => {
    if (shouldAnimate()) {
      if (rafId === null) {
        lastFrame = performance.now();
        lastDraw = -Infinity;
        pending = 0;
        rafId = window.requestAnimationFrame(frame);
      }
      return;
    }
    if (rafId !== null) {
      window.cancelAnimationFrame(rafId);
      rafId = null;
    }
    if (canvas.isConnected) drawStill();
  };

  // Scale by whole device pixels so every scene pixel is the same size. The slot's CSS decides
  // how much of the height shows; the canvas sits at the bottom and the top is cut off if needed.
  const fit = (): void => {
    const slot = canvas.parentElement;
    if (!slot) return;
    const ratio = window.devicePixelRatio || 1;
    // A slot marked data-fit="contain" (the upgrade shop) shows the whole club, scaled down to fit.
    if (slot.dataset.fit === 'contain') {
      const cssScale = Math.min(slot.clientWidth / SCENE_WIDTH, slot.clientHeight / SCENE_HEIGHT);
      canvas.style.width = `${SCENE_WIDTH * cssScale}px`;
      canvas.style.height = `${SCENE_HEIGHT * cssScale}px`;
      return;
    }
    const scale = Math.max(1, Math.floor((slot.clientWidth * ratio) / SCENE_WIDTH));
    const cssWidth = (SCENE_WIDTH * scale) / ratio;
    const cssHeight = (SCENE_HEIGHT * scale) / ratio;
    canvas.style.width = `${cssWidth}px`;
    canvas.style.height = `${cssHeight}px`;
    slot.style.setProperty('--scene-h', `${cssHeight}px`);
    slot.style.setProperty('--scene-w', `${cssWidth}px`);
  };

  const resizeObserver = new ResizeObserver(fit);

  document.addEventListener('visibilitychange', refresh);
  reducedMotion.addEventListener('change', refresh);

  return {
    mount: (slot) => {
      if (canvas.parentElement !== slot) {
        resizeObserver.disconnect();
        slot.appendChild(canvas);
        resizeObserver.observe(slot);
      }
      if (bubble.parentElement !== slot) {
        slot.appendChild(bubble);
        bubbleKey = '';
      }
      fit();
      refresh();
    },
    update: (next) => {
      state = next;
      refreshLayers(next.upgrades);
      syncDancers(next.motion === 'still');
      canvas.setAttribute('aria-label', describe(next, dancers.filter((d) => !d.leaving).length));
      refresh();
    },
  };
};
