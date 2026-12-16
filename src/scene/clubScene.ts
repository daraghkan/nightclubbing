// Pixel art: Copyright (c) 2026 Daragh Kan. All rights reserved.
// This file is artwork drawn in code. It is not covered by the AGPL-3.0 licence of the rest of
// the code; see TRADEMARKS.md.

import { NEON_LOOKS, OUTFIT_TOPS, PALETTE, PERSON_HEIGHT, PERSON_WIDTH, SKIN_TONES, SPRITES } from './sprites';
import type { Look, OverlayKey } from './sprites';
import type { DecorId } from './decor';
import { decorById } from './decor';
import {
  BARTENDER_XS,
  BARTENDER_Y,
  BARTENDERS_TWO_XS,
  CLEANER_ROUTE,
  CLEANER_STILL,
  CREW_SPOTS,
  DANCE_SPOTS,
  DJ,
  DOOR,
  ENTRY,
  FIGHT,
  FLOOR_SPOTS,
  INSIDE,
  MASCOT,
  MAX_DANCERS,
  MAX_QUEUE,
  MIRROR_BALL,
  PLAYER_SPOT,
  QUEUE_BASE,
  QUEUE_SHIFT,
  QUEUE_SPOTS,
  ROOM,
  ROOM_VIEW,
  SCENE_HEIGHT,
  SCENE_WIDTH,
  SECURITY,
  VIP_GUESTS,
} from './layout';
import type { Spot } from './layout';
import {
  DECK_LEDS,
  DECK_LED_Y,
  dithered,
  drawNeonName,
  drawSpeakerCones,
  drawTile,
  inkResolver,
  lampXs,
  paintGrid,
  pick,
  roomLayers,
  tileUnlit,
} from './room';
import type { RoomLayers } from './room';
import { applyLights } from './lighting';
import { RAMPS } from '../ui/palette';
import type { Light } from './lighting';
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
  // The club's decor style: room colours, and how the add-ons are drawn.
  decor: DecorId;
  // The club's name, on the sign over the DJ.
  clubName?: string;
  crowd: number;
  capacity: number;
  credibility: number;
  risk: number;
  shutDown: boolean;
  reaction: Reaction | null;
  // 'open': the night is on. 'closed': 3 am, house lights up, everyone gone. 'home': between
  // nights, the club shut, no staff on, a cleaner sweeping the floor.
  phase: 'open' | 'closed' | 'home';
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
// Between nights the cleaner sweeps a slow lap of the floor, clear of the owner and crew spots.
// With Reduce Motion they stand still with the broom at CLEANER_STILL.
const CLEANER_SPEED = 9;
const SWEEP_SECONDS = 0.45;
const WALK_SPEED = 34;
const EXIT_SPEED = 48;
const FRAME_MS = 1000 / 30;

type Point = Spot;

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
  // Ex-bouncers on the crew work the door.
  door: boolean;
}

// Where the owner and crew stand: the owner at the front left, ex-bouncers at the door, the rest
// in the crew spots.
const placeFigures = (state: SceneState): Placed[] => {
  if (state.shutDown) return [];
  const placed: Placed[] = [];
  if (state.player) placed.push({ figure: state.player, ...PLAYER_SPOT, flip: false, door: false });
  let spot = 0;
  let door = 0;
  (state.crew ?? []).forEach((figure) => {
    const at = figure.classId === 'bouncer' ? DOOR.crew[door] : undefined;
    if (at) {
      door += 1;
      placed.push({ figure, ...at, flip: false, door: true });
      return;
    }
    const crewAt = CREW_SPOTS[spot];
    spot += 1;
    if (crewAt) placed.push({ figure, ...crewAt, door: false });
  });
  return placed;
};

const doorCrew = (state: SceneState): number => placeFigures(state).filter((p) => p.door).length;

// Staff outfits bought in the shop recolour the door and bar staff.
const dressed = (look: Look, level: number): Look => dressedIn(look, OUTFIT_TOPS[level] ?? null, level);

const NIGHT = RAMPS.night;
const SAMPLE = 7;
// Lit dance floor tiles and LED wall cells: [face, highlight, shade], as in the art bible's scene.
const LIT: readonly (readonly [string, string, string])[] = [
  ['#fa4eaa', '#ff9bce', '#b33272'],
  ['#34afbd', '#70f1e3', '#216576'],
  ['#8d66e8', '#bb9af7', '#5140a0'],
  ['#ffd16d', '#ffe681', '#c38b3c'],
];

// Photographer: a flash on a dancer's spot every couple of seconds.
const cameraFlash = (t: number): Spot | null => {
  const slot = Math.floor(t / 1.7);
  if (t - slot * 1.7 > 0.15) return null;
  return DANCE_SPOTS[(slot * 7) % DANCE_SPOTS.length] ?? null;
};

const lightBand = (credibility: number): number => (credibility >= 75 ? 3 : credibility >= 50 ? 2 : credibility >= 25 ? 1 : 0);

// Dancer spots for a dance floor level: the base floor plus the spots each level adds.
const spotsFor = (levels: UpgradeLevels): readonly Point[] => [
  ...DANCE_SPOTS,
  ...FLOOR_SPOTS.slice(0, levelOf(levels, 'floor')).flat(),
];

// Dancers follow the head count, not the share of capacity, so a bigger floor shows more people.
const dancerTarget = (state: SceneState): number => {
  if (state.shutDown || state.phase !== 'open') return 0;
  if (state.crowd <= 0) return 0;
  // A sample of the crowd: never more than SAMPLE dancers, however big the floor.
  const max = Math.min(SAMPLE, MAX_DANCERS + FLOOR_SPOTS.slice(0, levelOf(state.upgrades, 'floor')).flat().length);
  return Math.min(max, Math.max(1, Math.round((state.crowd / TUNING.capacity) * 9)));
};

const queueTarget = (state: SceneState): number => {
  if (state.shutDown || state.phase !== 'open') return 0;
  // Promoters keep a longer queue outside.
  const max = levelOf(state.upgrades, 'promoters') > 0 ? MAX_QUEUE : QUEUE_BASE;
  if (state.reaction === 'packed') return max;
  const demand = state.credibility / 30 + (state.crowd / state.capacity) * 1.5;
  return Math.min(max, Math.max(1, Math.round(demand)));
};

const describe = (state: SceneState, dancers: number): string => {
  if (state.shutDown) return 'Pixel view of the club: police at the door, lights off, the crowd filing out.';
  if (state.phase === 'closed') return 'Pixel view of the club at closing: house lights up, floor empty.';
  if (state.phase === 'home') return 'Pixel view of the club, closed: lights down, a cleaner sweeping the empty floor.';
  const parts = [`${dancers} dancer${dancers === 1 ? '' : 's'} on the floor`];
  if (state.reaction === 'dj-missing') parts.push('the DJ booth is empty');
  if (state.reaction === 'fight') parts.push('a scuffle on the dance floor');
  if (state.risk >= POLICE_RISK || state.reaction === 'police') parts.push('police lights flashing at the door');
  return `Pixel view of the club: ${parts.join(', ')}.`;
};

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

// Where the cleaner is at time t on their lap, and whether they face left.
const cleanerAt = (t: number): { x: number; y: number; flip: boolean } => {
  const legs = CLEANER_ROUTE.map((from, i) => {
    const to = CLEANER_ROUTE[(i + 1) % CLEANER_ROUTE.length] ?? from;
    return { from, to, length: Math.hypot(to.x - from.x, to.y - from.y) };
  });
  const lap = legs.reduce((sum, leg) => sum + leg.length, 0);
  let along = (t * CLEANER_SPEED) % lap;
  for (const leg of legs) {
    if (along <= leg.length) {
      const k = leg.length === 0 ? 0 : along / leg.length;
      return { x: leg.from.x + (leg.to.x - leg.from.x) * k, y: leg.from.y + (leg.to.y - leg.from.y) * k, flip: leg.to.x < leg.from.x };
    }
    along -= leg.length;
  }
  return { ...CLEANER_STILL, flip: false };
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
    decor: 'neon',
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

  // The still layers are redrawn when the club's add-ons, style or name change.
  let layers: RoomLayers = roomLayers(state.upgrades, state.decor, state.clubName ?? '');
  let layersKey = '';
  const refreshLayers = (levels: UpgradeLevels, decor: DecorId, name: string): void => {
    const key = `${decor}|${name}|${JSON.stringify(Object.entries(levels).sort(([a], [b]) => a.localeCompare(b)))}`;
    if (key === layersKey) return;
    layersKey = key;
    layers = roomLayers(levels, decor, name);
  };

  // ---------- Dancers ----------

  const spotOf = (d: Dancer): Point => spotsFor(state.upgrades)[d.spot] ?? { x: d.x, y: d.y };

  // Keep the dancer list in step with the crowd: new dancers walk in, extras walk out.
  const syncDancers = (snap: boolean): void => {
    const target = dancerTarget(state);
    const spots = spotsFor(state.upgrades);
    const exitPath = (): Point[] => [INSIDE, ENTRY];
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
        const home = spots[spot] ?? INSIDE;
        if (rejoining) {
          rejoining.leaving = false;
          rejoining.path = [home];
        } else {
          const id = nextId;
          nextId += 1;
          dancers.push({
            id,
            spot,
            x: ENTRY.x,
            y: ENTRY.y,
            look: lookFor(id),
            style: id % 6,
            leaving: false,
            path: [INSIDE, home],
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

  // The LED wall behind the DJ: waves of tile colours, and rings in the beam colours at higher bands.
  const drawLedWall = (beat: number, beatPhase: number, musicOn: boolean, band: number, beams: readonly string[]): void => {
    const { left, right, top, bottom } = ROOM.ledWall;
    for (let y = top + 1; y + 3 <= bottom; y += 4) {
      for (let x = left + 1; x + 3 <= right; x += 4) {
        const cx = (x - left) / 4;
        const cy = (y - top) / 4;
        let colour: string = NIGHT[1];
        if (musicOn) {
          const wave = Math.sin(cx * 0.7 + beat * 0.9) * 2 + 3 - cy;
          const ring = Math.abs(Math.hypot(cx - 7, cy - 2.5) - ((beat % 4) + beatPhase) * 2.2) < 0.9;
          if (ring && band >= 2) colour = pick(beams, beat);
          else if (wave > 0 && band >= 1) colour = pick(LIT, Math.floor(cx / 3) + beat)[2];
          else colour = NIGHT[2];
        }
        px(x, y, 3, 3, colour);
      }
    }
  };

  const drawTiles = (beat: number, band: number, pattern: number): void => {
    const ramps = LIT.slice(0, Math.min(LIT.length, 1 + band));
    const { cols, rows } = ROOM.tiles;
    for (let row = 0; row < rows; row += 1) {
      for (let col = 0; col < cols; col += 1) {
        // Patterns from the shop: 1 is a checkerboard, 2 a ripple out from the middle.
        const ripple = Math.round(Math.hypot(col - 3, (row - 2) * 1.4));
        const lit =
          pattern === 1
            ? (col + row + beat) % 2 === 0
            : pattern === 2
              ? (((ripple - beat) % 4) + 4) % 4 < Math.max(1, Math.min(2, band))
              : (col * 3 + row * 5 + beat) % 4 < band + 1;
        drawTile(ctx, col, row, lit ? pick(ramps, col + row * 2 + beat) : tileUnlit(col, row), lit);
      }
    }
  };

  const drawMirrorBall = (beat: number, musicOn: boolean, style: number): void => {
    const { x: bx, y: by } = MIRROR_BALL;
    const r = style >= 2 ? 6 : 4;
    px(bx, by - r - 6, 1, 6, NIGHT[5]);
    const gold = style >= 1;
    const [hi, mid, low] = gold ? ['#ffe681', '#edb42e', '#a96922'] : ['#f6ebef', '#a69eac', '#5a5560'];
    for (let dy = -r; dy <= r; dy += 1) {
      for (let dx = -r; dx <= r; dx += 1) {
        if (dx * dx + dy * dy > r * r + 1) continue;
        const facet = (Math.floor((dx + 10) / 2) + Math.floor((dy + 10) / 2) + (musicOn ? beat : 0)) % 2 === 0;
        const lightSide = dx + dy < 0;
        px(bx + dx, by + dy, 1, 1, lightSide ? (facet ? hi : mid) : facet ? mid : low);
      }
    }
  };

  const drawSparkles = (beat: number, band: number): void => {
    for (let i = 0; i < 6 + band * 4; i += 1) {
      const sx = 4 + ((i * 37 + beat * 11) % (SCENE_WIDTH - 8));
      const sy = 44 + ((i * 23 + beat * 7) % 100);
      px(sx, sy, 1, 1, NIGHT[8]);
      if (i % 3 === 0) {
        px(sx - 1, sy, 1, 1, '#70f1e3');
        px(sx + 1, sy, 1, 1, '#70f1e3');
        px(sx, sy - 1, 1, 1, '#70f1e3');
        px(sx, sy + 1, 1, 1, '#70f1e3');
      }
    }
  };

  const drawQueuer = (i: number, beat: number, x: number, y: number): void => {
    const shuffle = (beat + i) % 6 === 0;
    const pose: Pose = { torso: (beat + i * 3) % 8 === 0 ? 'point' : 'idle', legs: shuffle ? 'step' : 'stand', flip: i % 2 === 0, bob: 0 };
    person(lookFor(100 + i * 3), pose, x + (shuffle ? 1 : 0), y);
  };

  const drawScuffle = (t: number): void => {
    const jolt = Math.floor(t * 8) % 2;
    const { x: fx, y: fy } = FIGHT;
    [
      [0, 0, 9],
      [-8, 3, 6],
      [8, 2, 7],
      [-3, -7, 6],
      [5, -5, 5],
    ].forEach(([dx = 0, dy = 0, r = 6], i) => {
      const cx = fx + dx + (i % 2 === jolt ? 1 : -1);
      const cy = fy + dy - jolt;
      for (let y = -r; y <= r; y += 1) {
        const half = Math.round(Math.sqrt(r * r - y * y) * 1.2);
        for (let x = -half; x <= half; x += 1) {
          const shade = y + x * 0.3 < -r * 0.3 ? PALETTE.white : y > r * 0.4 ? PALETTE.darkGrey : PALETTE.grey;
          if (Math.abs(x) >= half - 1 && (cx + x + cy + y) % 2 !== 0) continue;
          px(cx + x, cy + y, 1, 1, shade);
        }
      }
    });
    px(fx - 14 - jolt * 2, fy - 4, 3, 3, PALETTE.outline);
    px(fx - 13 - jolt * 2, fy - 3, 2, 2, pick(SKIN_TONES, 1)[3]);
    px(fx + 13 + jolt * 2, fy - 10, 3, 3, PALETTE.outline);
    px(fx + 14 + jolt * 2, fy - 9, 2, 2, pick(SKIN_TONES, 4)[3]);
    px(fx + 6, fy + 9 + jolt, 4, 2, PALETTE.darkGrey);
    paintGrid(ctx, SPRITES.star, fx - 16 + jolt * 3, fy - 16, inkResolver);
    paintGrid(ctx, SPRITES.star, fx + 10, fy - 18 + jolt * 3, inkResolver);
  };

  // Lighting level 2: a strip of lights chasing along the truss.
  const drawTrussStrip = (beat: number, musicOn: boolean, beams: readonly string[]): void => {
    for (let x = 0; x < SCENE_WIDTH; x += 3) px(x, 2, 1, 1, musicOn ? pick(beams, Math.floor(x / 12) + beat) : NIGHT[5]);
  };

  // Fog and lasers: beams fanning out from the booth over the floor.
  const drawLasers = (t: number, colours: readonly string[]): void => {
    for (let i = 0; i < 6; i += 1) {
      const angle = Math.PI / 2 + Math.sin(t * 0.8 + i * 0.9) * 1.2;
      const colour = pick(colours, i);
      for (let r = 8; r < 150; r += 4) {
        const x = Math.round(DJ.x + Math.cos(angle) * r);
        const y = Math.round(ROOM.decks.top + Math.sin(angle) * r * 0.7);
        if (x < 0 || x >= SCENE_WIDTH || y >= SCENE_HEIGHT) break;
        px(x, y, 1, 1, colour);
      }
    }
    px(DJ.x - 2, ROOM.decks.top - 1, 5, 1, pick(colours, 0));
  };

  // Lights chase around the dance floor's frame.
  const drawFloorEdge = (beat: number, level: number, still: string, accent: string): void => {
    const { x, y, w, h, cols, rows } = ROOM.tiles;
    const right = x + cols * w;
    const bottom = y + rows * h;
    let i = 0;
    for (let k = x; k < right; k += 4, i += 1) {
      const lit = (i + beat) % 3 === 0;
      px(k, y - 1, 2, 1, lit ? NIGHT[8] : level >= 3 ? accent : still);
      px(k, bottom, 2, 1, lit ? NIGHT[8] : level >= 3 ? accent : still);
    }
  };

  const drawVipSign = (lit: boolean): void => {
    const x = ROOM.booth.left + 2;
    const y = ROOM.rail + 4;
    px(x - 2, y - 2, SPRITES.vipSign[0].length + 4, SPRITES.vipSign.length + 4, PALETTE.outline);
    paintGrid(ctx, SPRITES.vipSign, x, y, (c) => (c === '.' ? null : lit ? '#ffd16d' : '#7c532e'));
  };

  // Rooftop: festoon lights strung along the top of the wall, twinkling.
  const drawFestoon = (t: number, lit: boolean): void => {
    for (let x = 2; x < SCENE_WIDTH; x += 8) {
      const sag = Math.round(Math.sin(((x % 48) / 48) * Math.PI) * 3);
      px(x, 1 + sag, 8, 1, NIGHT[4]);
      const on = lit && (Math.floor(t * 2) + x) % 5 !== 0;
      px(x + 3, 2 + sag, 2, 2, on ? '#ffe681' : '#a96922');
    }
  };

  // Promoters: a striped awning with bulbs over the way in, lit while the club is open.
  const drawAwning = (t: number, lit: boolean): void => {
    const { left, right, y } = DOOR.awning;
    px(left, y, right - left + 1, 9, PALETTE.outline);
    for (let x = left + 1; x < right; x += 1) px(x, y + 1, 1, 5, Math.floor((x - left) / 4) % 2 === 0 ? '#fa4eaa' : '#e6dcbc');
    for (let x = left + 2; x < right; x += 1) if ((x - left) % 4 === 2) px(x, y + 6, 1, 1, Math.floor((x - left) / 4) % 2 === 0 ? '#b33272' : '#a69eac');
    for (let x = left + 3; x < right - 1; x += 5) px(x, y + 7, 2, 1, lit && (Math.floor(t * 2) + x) % 7 !== 0 ? '#ffe681' : '#a96922');
  };

  const drawMascot = (beat: number, musicOn: boolean): void => {
    const hop = musicOn && beat % 2 === 0 ? 1 : 0;
    paintGrid(ctx, SPRITES.penguin, MASCOT.x - 5, MASCOT.y - SPRITES.penguin.length - hop, inkResolver, musicOn && beat % 4 >= 2);
  };

  const drawScanner = (t: number): void => {
    const { x, y } = DOOR.scanner;
    px(x, y - 12, 4, 12, PALETTE.darkGrey);
    px(x - 1, y - 14, 6, 3, PALETTE.outline);
    px(x, y - 13, 4, 1, Math.floor(t * 1.5) % 2 === 0 ? '#b6ef59' : '#62813b');
  };

  // Light masks.
  const inEllipse = (cx: number, cy: number, rx: number, ry: number) => (x: number, y: number): boolean => {
    const d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2;
    return d < 0.6 || (d < 1 && (x + y) % 2 === 0);
  };

  const beamLights = (t: number, beat: number, band: number, lighting: number, beams: readonly string[]): Light[] => {
    const lamps = lampXs(lighting);
    const count = lighting >= 3 ? lamps.length : Math.min(lamps.length, band + 1 + (lighting >= 1 ? 2 : 0));
    const lights: Light[] = [];
    for (let i = 0; i < count; i += 1) {
      const lampX = lamps[(i * 3 + 1) % lamps.length] ?? DJ.x;
      const colour = pick(beams, i + Math.floor(beat / 4));
      const tx = DJ.x + Math.sin(t * 1.1 + i * 1.9) * 62;
      const ty = 100 + Math.cos(t * 0.9 + i) * 26;
      const top = 4;
      lights.push({
        colour,
        amount: 0.25 + band * 0.05,
        box: { x0: Math.min(lampX, tx) - 12, y0: top, x1: Math.max(lampX, tx) + 12, y1: ty },
        mask: (x, y) => {
          const k = (y - top) / (ty - top);
          const cx = lampX + (tx - lampX) * k;
          return Math.abs(x - cx) <= 1 + k * 7 && x % 2 === 0 && y % 2 === 0;
        },
      });
    }
    return lights;
  };

  // Where each beam lands: a pool of light, drawn over the people standing in it.
  const beamPools = (t: number, beat: number, band: number, lighting: number, beams: readonly string[]): Light[] => {
    const lamps = lampXs(lighting);
    const count = lighting >= 3 ? lamps.length : Math.min(lamps.length, band + 1 + (lighting >= 1 ? 2 : 0));
    const pools: Light[] = [];
    for (let i = 0; i < count; i += 1) {
      const colour = pick(beams, i + Math.floor(beat / 4));
      const tx = DJ.x + Math.sin(t * 1.1 + i * 1.9) * 62;
      const ty = 100 + Math.cos(t * 0.9 + i) * 26;
      pools.push({ colour, amount: 0.3 + band * 0.05, box: { x0: tx - 15, y0: ty - 6, x1: tx + 15, y1: ty + 6 }, mask: inEllipse(tx, ty, 15, 6) });
    }
    return pools;
  };

  // Police lights: red and blue taking turns on the two halves of the back wall and at the doorway.
  const sirenLights = (t: number, strong: boolean): Light[] => {
    const flip = Math.floor(t * flashRate()) % 2 === 0;
    const amount = strong ? 0.5 : 0.4;
    const half = SCENE_WIDTH / 2;
    const left = flip ? '#e5484d' : '#4f86f7';
    const right = flip ? '#4f86f7' : '#e5484d';
    return [
      { colour: left, amount, box: { x0: 0, y0: 0, x1: half - 1, y1: ROOM.wallBottom } },
      { colour: right, amount, box: { x0: half, y0: 0, x1: SCENE_WIDTH - 1, y1: ROOM.wallBottom } },
      { colour: right, amount, box: { x0: 0, y0: 160, x1: SCENE_WIDTH - 1, y1: SCENE_HEIGHT - 1 }, mask: (x, y) => dithered(x, y, Math.min(1, (y - 158) / 12)) },
    ];
  };

  const fogLight = (t: number): Light => ({
    colour: '#c5bddb',
    amount: 0.3,
    box: { x0: 0, y0: 50, x1: SCENE_WIDTH - 1, y1: 140 },
    mask: (x, y) => {
      for (let i = 0; i < 4; i += 1) {
        const mid = 62 + i * 22 + Math.sin(t * 0.4 + i) * 3;
        const thick = 4 + Math.sin(x * 0.08 + t * 0.6 + i) * 2;
        if (Math.abs(y - mid) < thick) return dithered(x, y, 0.25);
      }
      return false;
    },
  });

  const draw = (t: number): void => {
    const beatFloat = t / BEAT_SECONDS;
    const beat = Math.floor(beatFloat);
    const beatPhase = beatFloat - beat;
    // At home the club is shut as at closing, and the staff have gone home too.
    const home = state.phase === 'home';
    const closed = state.phase !== 'open';
    const shut = state.shutDown;
    const djHere = state.reaction !== 'dj-missing' && !closed;
    const musicOn = djHere && !shut && !closed;
    const band = musicOn ? lightBand(state.credibility) : 0;
    const fight = state.reaction === 'fight' && musicOn;
    const police = shut || state.reaction === 'police';
    const lv = (id: string): number => levelOf(state.upgrades, id);
    const d = decorById(state.decor);
    const outfit = lv('outfits');
    const rig = lv('rig') >= 1;
    const ledWall = lv('ledwall') >= 1;
    const still = reducedMotion.matches;
    // The strobe add-on runs the LED wall one light band brighter.
    const ledBand = musicOn && lv('strobe') >= 1 ? Math.min(3, band + 1) : band;

    ctx.drawImage(layers.back, 0, 0);
    if (lv('rooftop') >= 1) drawFestoon(t, !shut && !home);
    if (ledWall) drawLedWall(beat, beatPhase, musicOn, ledBand, d.beams);
    drawSpeakerCones(ctx, lv('sound'), musicOn && beatPhase < 0.2 && lv('sound') >= 1 ? 1 : 0);
    if (lv('sign') >= 1) {
      const look = lv('neon') >= 1 ? (NEON_LOOKS[lv('neon')] ?? d.neon) : d.neon;
      drawNeonName(ctx, state.clubName ?? '', look.sign, !shut && !closed);
    }
    if (rig) lampXs(lv('lighting')).forEach((x, i) => px(x - 2, 3, 5, 1, musicOn ? pick(d.beams, i + Math.floor(beat / 4)) : NIGHT[5]));
    else if (lv('rooftop') < 1) ROOM.pendantXs.forEach((x) => px(x - 2, 10, 5, 1, shut ? NIGHT[4] : '#ffe681'));
    if (lv('lighting') >= 2) drawTrussStrip(beat, musicOn, d.beams);
    if (musicOn && lv('ledfloor') >= 1) drawTiles(beat, lv('floor') >= 3 ? Math.min(3, band + 1) : band, lv('tiles'));
    if (lv('floor') >= 1 && musicOn) drawFloorEdge(beat, lv('floor'), d.edge, d.neon.sign);
    if (lv('vip') >= 2) drawVipSign(!shut && !closed);

    // Effects sit behind the people, so people and the floor always read: lasers, sparkles, fog,
    // beams and camera flashes. Only the pools where beams land fall on the people.
    const strobing = musicOn && lv('strobe') >= 1 && !still && beat % 8 === 0 && beatPhase < 0.12;
    const flashSpot = musicOn && lv('photographer') >= 1 && !strobing ? cameraFlash(t) : null;
    if (musicOn && band >= 2 && lv('mirrorball') >= 1) drawSparkles(beat, band);
    if (musicOn && lv('fog') >= 1) drawLasers(t, d.lasers);
    const behind: Light[] = [];
    if (musicOn && rig) behind.push(...beamLights(t, beat, band, lv('lighting'), d.beams));
    if (musicOn && lv('fog') >= 1) behind.push(fogLight(t));
    if (flashSpot) behind.push({ colour: NIGHT[8], amount: 0.6, box: { x0: flashSpot.x - 11, y0: flashSpot.y - 36, x1: flashSpot.x + 11, y1: flashSpot.y }, mask: (x, y) => inEllipse(flashSpot.x, flashSpot.y - 18, 11, 18)(x, y) && x % 2 === 0 && y % 2 === 0 });
    applyLights(ctx, behind);
    if (flashSpot) paintGrid(ctx, SPRITES.star, flashSpot.x - 2, flashSpot.y - 26, inkResolver);

    // Everyone and the furniture in front of them, back to front.
    const scene: { y: number; paint: () => void }[] = layers.fronts.map((f) => ({ y: f.depth, paint: () => ctx.drawImage(f.canvas, 0, 0) }));
    if (djHere) {
      scene.push({
        y: DJ.y,
        paint: () => {
          const nod = musicOn && beatPhase < 0.25 ? 1 : 0;
          person(STAFF.dj, { torso: musicOn && beat % 4 === 3 ? 'point' : 'idle', legs: 'stand', flip: false, bob: nod }, DJ.x, DJ.y, ['headphones']);
          // The better booth's lights run along the front of the decks.
          if (lv('booth') >= 1) DECK_LEDS.forEach((x, i) => px(x, DECK_LED_Y, 1, 1, musicOn && (i + beat) % 3 === 0 ? '#fa4eaa' : '#70f1e3'));
        },
      });
    }
    // The bartender shakes cocktails on the beat, and wipes down slowly once the music stops.
    if (!home) {
      const shaking = musicOn ? beat % 4 < 2 : !shut && Math.floor(t / 1.5) % 2 === 0;
      const pose: Pose = { torso: shaking ? (musicOn ? 'shake' : 'point') : 'idle', legs: 'stand', flip: !musicOn && shaking, bob: 0 };
      scene.push({
        y: BARTENDER_Y,
        paint: () => {
          if (lv('bar') >= 2) {
            const [first, second] = BARTENDERS_TWO_XS;
            person(dressed(STAFF.bartender, outfit), pose, first, BARTENDER_Y);
            const offShake = musicOn ? beat % 4 >= 2 : !shaking && !shut;
            person(dressed(STAFF.bartender2, outfit), { torso: offShake ? (musicOn ? 'shake' : 'point') : 'idle', legs: 'stand', flip: true, bob: 0 }, second, BARTENDER_Y);
          } else {
            person(dressed(STAFF.bartender, outfit), pose, BARTENDER_XS[0], BARTENDER_Y);
          }
        },
      });
    }
    if (lv('vip') >= 1 && !shut && !closed) {
      VIP_GUESTS.slice(0, lv('vip') >= 3 ? 2 : 1).forEach((g, i) => {
        const cheers = musicOn && (beat + i * 2) % 8 < 2;
        scene.push({ y: g.y, paint: () => person(i === 0 ? STAFF.vip1 : STAFF.vip2, { torso: cheers ? 'armsUp' : 'idle', legs: 'stand', flip: i === 0, bob: 0 }, g.x, g.y) });
      });
    }
    if (lv('mirrorball') >= 1) scene.push({ y: MIRROR_BALL.y, paint: () => drawMirrorBall(beat, musicOn, lv('ball')) });
    if (lv('mascot') >= 1 && !shut && !closed) scene.push({ y: MASCOT.y, paint: () => drawMascot(beat, musicOn) });
    dancers
      .filter((dancer) => dancer.delay <= 0)
      .forEach((dancer) => {
        scene.push({
          y: dancer.y,
          paint: () => {
            const walking = dancer.path.length > 0;
            let pose: Pose;
            if (walking) {
              const goal = dancer.path[0] ?? spotOf(dancer);
              const stride = Math.floor((dancer.x + dancer.y) / 4) % 2 === 0;
              pose = { torso: 'idle', legs: stride ? 'step' : 'stand', flip: goal.x < dancer.x, bob: 0 };
            } else if (musicOn && !fight) pose = dancePose(dancer, beat, beatPhase);
            else pose = { torso: 'idle', legs: 'stand', flip: dancer.id % 2 === 0, bob: 0 };
            let x = dancer.x;
            if (fight && !walking && Math.abs(x - FIGHT.x) < 30 && Math.abs(dancer.y - FIGHT.y) < 20) {
              x += x < FIGHT.x ? -5 : 5;
              pose = { ...pose, torso: 'clap', flip: x > FIGHT.x };
            }
            person(dancer.look, pose, x, dancer.y);
          },
        });
      });
    const shift = doorCrew(state) * QUEUE_SHIFT;
    QUEUE_SPOTS.slice(0, queueTarget(state)).forEach((q, i) => scene.push({ y: q.y, paint: () => drawQueuer(i, beat, q.x + shift, q.y) }));
    // The ticket scanner's light holds still while the club is shut.
    if (lv('door') >= 3) scene.push({ y: DOOR.scanner.y, paint: () => drawScanner(home ? 0 : t) });
    if (!home) {
      scene.push({ y: DOOR.bouncer.y, paint: () => person(dressed(STAFF.bouncer, outfit), { torso: 'crossed', legs: 'stand', flip: true, bob: 0 }, DOOR.bouncer.x, DOOR.bouncer.y, ['shades']) });
      // Door staff: a second bouncer, then a host who waves people in.
      if (lv('door') >= 1) scene.push({ y: DOOR.bouncer2.y, paint: () => person(dressed(STAFF.bouncer2, outfit), { torso: 'crossed', legs: 'stand', flip: true, bob: 0 }, DOOR.bouncer2.x, DOOR.bouncer2.y, ['shades']) });
      if (lv('door') >= 2 && !police) {
        const wave = !closed && Math.floor(t / 1.2) % 3 === 0;
        scene.push({ y: DOOR.host.y, paint: () => person(dressed(STAFF.host, outfit), { torso: wave ? 'point' : 'idle', legs: 'stand', flip: true, bob: 0 }, DOOR.host.x, DOOR.host.y) });
      }
    }
    if (police) {
      scene.push({
        y: DOOR.police.y,
        paint: () => person(STAFF.police, { torso: Math.floor(t) % 3 === 0 ? 'point' : 'idle', legs: 'stand', flip: true, bob: 0 }, DOOR.police.x, DOOR.police.y, ['badge']),
      });
    }
    if (lv('security') >= 1 && !closed) {
      scene.push({ y: SECURITY.y, paint: () => person(STAFF.security, { torso: 'crossed', legs: 'stand', flip: true, bob: 0 }, SECURITY.x, SECURITY.y, ['shades']) });
    }
    // The player, with a small gold marker over their head, and their crew. Now and then each does
    // their class move; otherwise they hold their prop and bob to the beat. With Reduce Motion they
    // hold the still pose.
    placeFigures(state).forEach((p, k) => {
      const { figure } = p;
      scene.push({
        y: p.y,
        paint: () => {
          const move = CLASS_MOVES[figure.classId];
          const phase = (t + k * 3.7) % MOVE_CYCLE;
          const performing = !still && state.phase !== 'closed' && phase < MOVE_SECONDS;
          const base = performing ? moveFrame(figure.classId, (phase * 1000) % loopLength(figure.classId)) : move.still;
          const bob = !performing && musicOn && !still && beatPhase < 0.25 ? 1 : base.bob;
          person(figure.look, { ...base, flip: base.flip !== p.flip, bob }, p.x, p.y);
          if (k !== 0 || !state.player) return;
          const top = p.y - PERSON_HEIGHT - 3 + (Math.floor(t * 2) % 2);
          px(p.x - 2, top, 5, 1, PALETTE.gold);
          px(p.x - 1, top + 1, 3, 1, PALETTE.gold);
          px(p.x, top + 2, 1, 1, PALETTE.amberDark);
        },
      });
    });
    if (home) {
      const at = still ? { ...CLEANER_STILL, flip: false } : cleanerAt(t);
      const stroke = !still && Math.floor(t / SWEEP_SECONDS) % 2 === 0;
      scene.push({
        y: at.y,
        paint: () => {
          person(STAFF.cleaner, { torso: stroke ? 'sweep' : 'sweepIn', legs: stroke ? 'step' : 'stand', flip: at.flip, bob: 0, prop: stroke ? 'broom' : 'broomIn' }, at.x, at.y);
          // A puff of dust off the end of the broom on each push.
          if (!stroke) return;
          const ahead = at.flip ? -1 : 1;
          px(at.x + ahead * 11, at.y - 2, 1, 1, PALETTE.grey);
          px(at.x + ahead * 13, at.y - 3, 1, 1, PALETTE.grey);
          px(at.x + ahead * 12, at.y - 5, 1, 1, PALETTE.darkGrey);
        },
      });
    }
    if (lv('promoters') >= 1) scene.push({ y: SCENE_HEIGHT, paint: () => drawAwning(t, !shut && !home) });
    scene.sort((a, b) => a.y - b.y).forEach((c) => c.paint());

    if (fight) drawScuffle(t);

    // Light, as palette shifts. With a lighting rig the room is dim at low credibility and the rig
    // does the work; without one, plain house lights all night. Darker when the music stops, house
    // lights up at closing, dim between nights.
    const lights: Light[] = [];
    const lit = rig && band === 0 ? 1 : 0;
    const dark = shut ? 2 : home ? 1 : closed ? 0 : !djHere ? 1 : lit;
    lights.push({ colour: 'dark', amount: dark });
    if (closed && !shut && !home) lights.push({ colour: '#ffe681', amount: 0.15 });
    if (!rig && lv('rooftop') < 1 && !shut && !home) ROOM.pendantXs.forEach((x) => lights.push({ colour: '#ffe681', amount: home ? 0.25 : 0.3, box: { x0: x - 16, y0: 94, x1: x + 16, y1: 106 }, mask: (x2, y2) => inEllipse(x, 100, 16, 6)(x2, y2) && (x2 + y2) % 2 === 0 }));
    if (musicOn && rig) lights.push(...beamPools(t, beat, band, lv('lighting'), d.beams));
    // Light from the open door, off the bottom edge.
    if (!closed && !shut) lights.push({ colour: '#ffd16d', amount: 0.3, box: { x0: ROOM.rug.left, y0: 164, x1: ROOM.rug.right, y1: SCENE_HEIGHT - 1 }, mask: (x, y) => dithered(x, y, Math.min(0.25, (y - 164) / 24)) });
    if (police || (state.risk >= POLICE_RISK && !closed)) lights.push(...sirenLights(t, shut));
    // Strobe: a flash on every eighth beat, left out with Reduce Motion.
    if (strobing) lights.push({ colour: NIGHT[8], amount: 0.5 });
    if (state.reaction === 'flicker' && !closed) {
      const flick = Math.floor(t * (still ? 1.5 : 9));
      if ((flick * 7) % 5 < 2) lights.push({ colour: 'dark', amount: 3 });
    }
    applyLights(ctx, lights);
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
    const live = state.motion === 'live' && state.phase !== 'closed' && !state.shutDown && (slot?.dataset.fit ?? 'cover') === 'cover';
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

  // One scene pixel is one art pixel: two design pixels inside the stage (src/ui/stage.ts), so the
  // scene has the same pixel size as everything else on screen. The slot's CSS decides how much of
  // the height shows; the canvas sits at the bottom and the top is cut off if needed.
  const ART = 2;
  const fit = (): void => {
    const slot = canvas.parentElement;
    if (!slot) return;
    canvas.style.width = `${SCENE_WIDTH * ART}px`;
    canvas.style.height = `${SCENE_HEIGHT * ART}px`;
    // A slot marked data-fit="room" (the decor picker) shows the room from the ceiling down to the
    // middle of the dance floor.
    if (slot.dataset.fit === 'room') {
      canvas.style.marginTop = `${-ROOM_VIEW.top * ART}px`;
      slot.style.height = `${ROOM_VIEW.height * ART}px`;
      return;
    }
    canvas.style.marginTop = '';
    slot.style.setProperty('--scene-h', `${SCENE_HEIGHT * ART}px`);
    slot.style.setProperty('--scene-w', `${SCENE_WIDTH * ART}px`);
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
      // Between nights the floor is already empty, rather than the last of the crowd filing out, and
      // leaving it the crowd is back in place, as on the screens that show the club running.
      const leavingHome = state.phase === 'home' && next.phase !== 'home';
      state = next;
      refreshLayers(next.upgrades, next.decor, next.clubName ?? '');
      syncDancers(next.motion === 'still' || next.phase === 'home' || leavingHome);
      canvas.setAttribute('aria-label', describe(next, dancers.filter((d) => !d.leaving).length));
      refresh();
    },
  };
};
