// Pixel art: Copyright (c) 2026 Daragh Kan. All rights reserved. Not covered by the AGPL; see TRADEMARKS.md.
// The three body bases for generated people (art bible draft 5, section 4), matched to the owners:
// slim (Promoter), medium (DJ) and stocky (Ex-bouncer). A base is a small rig: a bare head, a torso,
// two arms and two legs, posed per animation frame and drawn as labelled pixels (skin, torso,
// sleeve, hips, leg, shoe, sole), so a top or bottoms part recolours regions instead of being
// redrawn for every frame. 32 x 32 frame, feet pivot (16, 30), light sole line on row 28 and the
// outline on row 29, as the owners stand.
//
// Three-quarter view: the body turns towards screen right. The face sits towards the right, the far
// (left) shoulder is a pixel narrower with its arm tucked behind the torso, and the near (right)
// arm comes forward over the torso's edge. NE is the same turn seen from behind.

export type BaseId = 'slim' | 'medium' | 'stocky';
export type Anim = 'idle' | 'walk' | 'dance' | 'select';
export type View = 'SE' | 'NE';

export const BASE_IDS: readonly BaseId[] = ['slim', 'medium', 'stocky'];
export const ANIMS: readonly Anim[] = ['idle', 'walk', 'dance', 'select'];
export const SIZE = 32;
export const SOLE_ROW = 28;

export type Region = 'skin' | 'eye' | 'torso' | 'sleeve' | 'hips' | 'leg' | 'shoe' | 'sole';
// 0 shadow, 1 base, 2 light, 3 highlight.
export type Step = 0 | 1 | 2 | 3;
export interface Cell {
  region: Region;
  step: Step;
}

export type Span = readonly [number, number];

interface BaseSpec {
  // Top-left of the bare head's fill (10 x 9; the outline goes around it).
  head: { x: number; y: number };
  torso: { x0: number; x1: number; top: number; bottom: number };
  legs: { left: Span; right: Span };
  shoes: { left: Span; right: Span };
  // Arm thickness and length in pixels.
  arm: { w: number; len: number };
  // Slim and medium taper at the waist and slope at the shoulders; stocky stays a box with a neck dip.
  taper: boolean;
  narrowHips: boolean;
}

// Widths include the outer outline: slim about 14 at the shoulders, medium about 16, stocky 22.
export const BASES: Readonly<Record<BaseId, BaseSpec>> = {
  slim: {
    head: { x: 12, y: 4 },
    torso: { x0: 12, x1: 20, top: 13, bottom: 20 },
    legs: { left: [13, 14], right: [17, 18] },
    shoes: { left: [13, 15], right: [17, 19] },
    arm: { w: 2, len: 7 },
    taper: true,
    narrowHips: true,
  },
  medium: {
    head: { x: 12, y: 4 },
    torso: { x0: 11, x1: 21, top: 13, bottom: 21 },
    legs: { left: [12, 14], right: [17, 19] },
    shoes: { left: [12, 15], right: [17, 20] },
    arm: { w: 2, len: 8 },
    taper: true,
    narrowHips: false,
  },
  stocky: {
    head: { x: 12, y: 4 },
    torso: { x0: 9, x1: 22, top: 12, bottom: 21 },
    legs: { left: [11, 14], right: [17, 20] },
    shoes: { left: [11, 15], right: [17, 21] },
    arm: { w: 3, len: 9 },
    taper: false,
    narrowHips: false,
  },
};

// The bare head, fill only (the outer outline is added around the whole person). 3 light,
// 2 base, 1 shadow (inner lines, the ear and the chin), E eye. SE looks right and down: the eyes,
// a nose bump past the outline and the mouth sit to the right, the ear on the left. NE looks away:
// only the near ear and the jaw edge show.
const HEAD: Readonly<Record<View, readonly string[]>> = {
  SE: [
    '..333322..',
    '.33332222.',
    '3333222222',
    '3322222222',
    '31222E22E2',
    '21222E22E2',
    '21222222222',
    '.22222212.',
    '..111111..',
  ],
  NE: [
    '..333322..',
    '.33332222.',
    '3333222222',
    '3322222222',
    '3222222112',
    '2222222112',
    '2222222221',
    '.22222221.',
    '..111111..',
  ],
};
export const HEAD_W = 10;
export const HEAD_H = 9;

// Arm poses as stamp paths: each point places a w x w square, dx outward from the body (negative
// crosses in front of the torso), dy down from the shoulder. The last point is the hand, a 2 x 2
// blob. 'cross' folds the near forearm over the chest; 'crossUnder' is the far arm, whose forearm
// shows above it.
// 'ear' brings the hand up beside the face (a phone call, a headphone cup); 'aim' holds it out at
// head height (a photo); 'sweep' reaches forward and down (a broom); 'reach' grips a little higher on
// the far arm's side of the handle.
export type ArmPose = 'down' | 'in' | 'out' | 'up' | 'wave' | 'pump' | 'hold' | 'hip' | 'cross' | 'crossUnder' | 'ear' | 'aim' | 'sweep';

type Path = readonly (readonly [number, number])[];

const armPath = (pose: ArmPose, w: number, len: number, reach: number): Path => {
  const n = len - w + 1;
  const down: Path = Array.from({ length: n }, (_, i) => [0, i] as const);
  const across = (row: number): Path => [
    [0, 0],
    [0, 1],
    [0, row - 1],
    ...Array.from({ length: reach }, (_, i) => [-1 - i, row] as const),
  ];
  switch (pose) {
    case 'down':
      return down;
    case 'in':
      return down.map(([, y], i) => [i >= n - 2 ? -1 : 0, y] as const);
    case 'out':
      return down.map(([, y], i) => [i >= n - 3 ? 1 : 0, i >= n - 2 ? y - 1 : y] as const);
    case 'up':
      return Array.from({ length: n + 1 }, (_, i) => [i < 2 ? 0 : 1, -i] as const);
    case 'wave':
      return [[0, 0], [1, 1], [2, 1], [3, 0], [3, -1], [3, -2], [3, -3]];
    case 'pump':
      return [[0, 0], [1, 1], [2, 2], [2, 1], [2, 0], [2, -1]];
    case 'hold':
      return [[0, 0], [0, 1], [0, 2], [0, 3], [-1, 3], [-2, 3]];
    case 'hip':
      return [[0, 0], [1, 1], [2, 2], [2, 3], [1, 4], [0, 4]];
    case 'ear':
      return [[0, 0], [1, 1], [2, 0], [2, -1], [2, -2], [2, -3], [2, -4]];
    case 'aim':
      return [[0, 0], [1, 0], [2, -1], [3, -2], [4, -3], [5, -4]];
    case 'sweep':
      return [[0, 0], [0, 1], [1, 2], [1, 3], [2, 4], [2, 5]];
    case 'cross':
      return across(w + 1);
    case 'crossUnder':
      return across(w);
  }
};

// 'kickL' and 'kickR' kick a foot out to its side, off the floor (the shuffle's running man).
export type LegPose = 'stand' | 'lean' | 'spread' | 'liftL' | 'liftR' | 'bend' | 'kickL' | 'kickR';

export interface Pose {
  // Body drop in pixels: the head, torso and arms move down, the legs get shorter.
  dy: number;
  armL: ArmPose;
  armR: ArmPose;
  legs: LegPose;
  blink?: boolean;
  // The head turns or nods by a pixel: a shake, a nod to the beat.
  headDx?: number;
  headDy?: number;
}

const P = (dy: number, armL: ArmPose, armR: ArmPose, legs: LegPose, blink = false): Pose => ({ dy, armL, armR, legs, blink });

// Four frames each, played at the owner timings (OWNER_TIMES in owners.ts). Idle stands with a hand
// on the hip and the weight on one leg, and blinks on its short frame.
export const POSES: Readonly<Record<Anim, readonly Pose[]>> = {
  idle: [P(0, 'down', 'hip', 'lean'), P(0, 'down', 'hip', 'lean', true), P(0, 'down', 'hip', 'lean'), P(0, 'down', 'hip', 'stand')],
  walk: [P(1, 'out', 'in', 'spread'), P(0, 'down', 'down', 'liftR'), P(1, 'in', 'out', 'spread'), P(0, 'down', 'down', 'liftL')],
  dance: [P(1, 'pump', 'pump', 'bend'), P(0, 'down', 'up', 'stand'), P(1, 'pump', 'pump', 'bend'), P(0, 'up', 'down', 'stand')],
  select: [P(0, 'down', 'down', 'stand'), P(1, 'down', 'down', 'bend'), P(0, 'down', 'wave', 'stand'), P(0, 'down', 'out', 'stand')],
};

// How a top and bottoms change the bare body's regions.
export interface Cover {
  sleeves: 'long' | 'short' | 'none';
  // How far down the top reaches: crop shows a row of skin, waist meets the hips, hip covers them.
  hem: 'crop' | 'waist' | 'hip';
  // A jacket's hem flares a pixel; a high neck covers the neck.
  flare?: boolean;
  highNeck?: boolean;
  legs: 'full' | 'shorts' | 'skirt';
}

export interface Anchors {
  head: { x: number; y: number };
  handL: { x: number; y: number };
  handR: { x: number; y: number };
  torso: { x0: number; x1: number; top: number; bottom: number };
}

export interface BodyFrame {
  cells: (Cell | null)[];
  anchors: Anchors;
}

const index = (x: number, y: number): number => y * SIZE + x;
const inside = (x: number, y: number): boolean => x >= 0 && x < SIZE && y >= 0 && y < SIZE;

// Rasterises one base in one pose as labelled cells. NE draws the same rig with the back of the head.
export const bodyFrame = (base: BaseId, view: View, pose: Pose, cover: Cover): BodyFrame => {
  const spec = BASES[base];
  const cells: (Cell | null)[] = Array.from({ length: SIZE * SIZE }, () => null);
  const set = (x: number, y: number, region: Region, step: Step): void => {
    if (inside(x, y)) cells[index(x, y)] = { region, step };
  };
  const at = (x: number, y: number): Cell | null => (inside(x, y) ? (cells[index(x, y)] ?? null) : null);
  const dy = pose.dy;
  const torso = { ...spec.torso, top: spec.torso.top + dy };
  const h = torso.bottom - torso.top + 1;
  const legTop = spec.torso.bottom + 1;
  const hx = spec.head.x + (pose.headDx ?? 0);
  const hy = spec.head.y + dy + (pose.headDy ?? 0);

  // ---- Legs, then shoes ----
  const legSpan = (side: 'left' | 'right', row: number, rows: number): Span => {
    const [a, b] = spec.legs[side];
    const out = side === 'left' ? -1 : 1;
    const t = rows <= 1 ? 1 : (row - legTop) / (rows - 1);
    if (pose.legs === 'spread' && t > 0.5) return [a + out, b + out];
    if (pose.legs === 'lean' && side === 'right' && t > 0.6) return [a + 1, b + 1];
    if (pose.legs === 'bend' && t > 0.25 && t < 0.85) return [a + out, b + out];
    if (kicked(side) && t > 0.4) return [a + out * 2, b + out * 2];
    return [a, b];
  };
  const kicked = (side: 'left' | 'right'): boolean => (side === 'left' ? pose.legs === 'kickL' : pose.legs === 'kickR');
  const lifted = (side: 'left' | 'right'): boolean => (side === 'left' ? pose.legs === 'liftL' : pose.legs === 'liftR') || kicked(side);
  const legRows = SOLE_ROW - 2 - legTop + 1;
  (['left', 'right'] as const).forEach((side) => {
    const lift = lifted(side) ? 1 : 0;
    for (let y = legTop; y <= SOLE_ROW - 2 - lift; y += 1) {
      const [a, b] = legSpan(side, y, legRows);
      const bare = cover.legs !== 'full' && y >= legTop + 2;
      for (let x = a; x <= b; x += 1) {
        // Lit on the outside of the near-light leg, shadowed down the inside of both legs.
        const step: Step = side === 'left' ? (x === a ? 2 : x === b ? 0 : 1) : x === a ? 0 : x === b && b - a >= 2 ? 0 : 1;
        const hem = cover.legs === 'shorts' && y === legTop + 1;
        set(x, y, bare ? 'skin' : 'leg', hem ? 0 : step);
      }
    }
    const out = side === 'left' ? -1 : 1;
    const shift = kicked(side) ? out * 3 : pose.legs === 'spread' ? out : pose.legs === 'lean' && side === 'right' ? 1 : 0;
    const [s0, s1] = spec.shoes[side];
    for (let x = s0 + shift; x <= s1 + shift; x += 1) {
      set(x, SOLE_ROW - 1 - lift, 'shoe', x === s1 + shift ? 2 : 1);
      set(x, SOLE_ROW - lift, 'sole', 2);
    }
  });
  // A skirt fills the gap at the top of the legs and flares a pixel at its hem.
  if (cover.legs === 'skirt') {
    const a = spec.legs.left[0];
    const b = spec.legs.right[1];
    for (let y = legTop; y <= legTop + 1; y += 1) {
      const flare = y === legTop + 1 ? 1 : 0;
      for (let x = a - flare; x <= b + flare; x += 1) set(x, y, 'leg', x <= a ? 2 : x >= b ? 0 : y === legTop + 1 ? 0 : 1);
    }
  }

  // ---- Torso ----
  // Row spans: sloped shoulders, a narrower far side, a waist taper on slim and medium.
  const spanAt = (y: number): Span => {
    const rel = y - torso.top;
    let l = spec.torso.x0;
    let r = spec.torso.x1;
    const hips = rel >= h - 2;
    if (!hips) l += 1;
    if (rel === 0 && spec.taper) {
      l += 1;
      r -= 1;
    }
    if (spec.taper && (rel === h - 4 || rel === h - 3)) {
      l += 1;
      r -= 1;
    }
    if (hips && spec.narrowHips) {
      l += 1;
      r -= 1;
    }
    return [l, r];
  };
  const topEnd = cover.hem === 'crop' ? torso.bottom - 3 : cover.hem === 'waist' ? torso.bottom - 2 : torso.bottom - 1;
  const neck: Span = [spec.head.x + 3, spec.head.x + 6];
  const underHead: Span = [spec.head.x + 1, spec.head.x + 8];
  const wide = spec.torso.x1 - spec.torso.x0 >= 10;
  for (let y = torso.top; y <= torso.bottom; y += 1) {
    const rel = y - torso.top;
    let [l, r] = spanAt(y);
    if (cover.flare && y === topEnd) {
      l -= 1;
      r += 1;
    }
    for (let x = l; x <= r; x += 1) {
      const inNeck = rel === 0 && x >= neck[0] && x <= neck[1];
      // Stocky: a pixel's dip either side of the neck, so the head sits into the shoulders.
      if (!spec.taper && rel === 0 && !inNeck && x >= underHead[0] && x <= underHead[1] && !cover.highNeck) continue;
      if (inNeck && !cover.highNeck) {
        set(x, y, 'skin', 0);
        continue;
      }
      const dark = x === r || (wide && x === r - 1);
      if (y > topEnd && y >= torso.bottom - 1) {
        // Hips: a shadow line under the top, then lit left, shadow right and between the legs.
        const between = x > spec.legs.left[1] && x < spec.legs.right[0];
        set(x, y, 'hips', y === topEnd + 1 || dark || (y === torso.bottom && between) ? 0 : x === l ? 2 : 1);
      } else if (y > topEnd) {
        set(x, y, 'skin', dark ? 0 : 1);
      } else {
        const shade = rel <= 1 && x >= underHead[0] && x <= underHead[1];
        const hi = x === l + 1 && rel === 1 && !shade;
        const lit = x === l || rel === 0;
        set(x, y, 'torso', shade ? 0 : hi ? 3 : dark ? 0 : lit ? 2 : 1);
      }
    }
  }

  // ---- Arms ----
  // The far (left) arm tucks behind the torso; the near (right) arm comes forward over its edge.
  const hands: Record<'L' | 'R', { x: number; y: number }> = { L: { x: 0, y: 0 }, R: { x: 0, y: 0 } };
  const shoulder = torso.top + 1;
  const [shoulderL, shoulderR] = spanAt(shoulder);
  const reach = Math.floor((spec.torso.x1 - spec.torso.x0) / 2);
  (['L', 'R'] as const).forEach((side) => {
    const armPose = side === 'L' ? pose.armL : pose.armR;
    const path = armPath(armPose, spec.arm.w, spec.arm.len, reach);
    // From this point on the far arm is in front of the torso (a crossed forearm).
    const frontFrom = armPose === 'crossUnder' ? 3 : Number.POSITIVE_INFINITY;
    const sleeveCount = cover.sleeves === 'long' ? path.length - 1 : cover.sleeves === 'short' ? 2 : 0;
    const armCells = new Set<number>();
    path.forEach(([dx, py], i) => {
      const hand = i === path.length - 1;
      const size = hand ? Math.min(2, spec.arm.w) : spec.arm.w;
      const x0 = side === 'L' ? shoulderL - dx - (size - 1) : shoulderR + dx;
      for (let sy = 0; sy < size; sy += 1) {
        for (let sx = 0; sx < size; sx += 1) {
          const x = x0 + sx;
          const y = shoulder + py + sy;
          if (!inside(x, y)) continue;
          if (side === 'L' && i < frontFrom && at(x, y) && !armCells.has(index(x, y))) continue;
          armCells.add(index(x, y));
          set(x, y, i < sleeveCount ? 'sleeve' : 'skin', 1);
        }
      }
      if (hand) hands[side] = { x: x0, y: shoulder + py };
    });
    // Shade the arm: lit on an open left edge, shadow on its right edge and along its lower edge
    // where it lies over the body. A sleeve ends in a light cuff.
    armCells.forEach((i) => {
      const x = i % SIZE;
      const y = Math.floor(i / SIZE);
      const cell = cells[i];
      if (!cell) return;
      const leftOpen = !armCells.has(index(x - 1, y)) && !at(x - 1, y);
      const rightEdge = !armCells.has(index(x + 1, y));
      const overBody = !armCells.has(index(x, y + 1)) && at(x, y + 1) !== null;
      const below = at(x, y + 1);
      const cuff = cell.region === 'sleeve' && armCells.has(index(x, y + 1)) && below?.region === 'skin';
      let step: Step = leftOpen ? 2 : rightEdge || overBody ? 0 : 1;
      if (side === 'L') step = leftOpen ? 1 : 0;
      if (cuff) step = 2;
      cells[i] = { region: cell.region, step };
    });
  });

  // ---- Head ---- last, so a raised arm sits beside it, never over the face.
  HEAD[view].forEach((row, ry) => {
    [...row].forEach((ch, rx) => {
      if (ch === '.') return;
      const x = hx + rx;
      const y = hy + ry;
      if (ch === 'E') {
        if (pose.blink && ry === 4) set(x, y, 'skin', 1);
        else set(x, y, 'eye', 1);
        return;
      }
      set(x, y, 'skin', ch === '3' ? 2 : ch === '1' ? 0 : 1);
    });
  });

  return { cells, anchors: { head: { x: hx, y: hy }, handL: hands.L, handR: hands.R, torso: { ...torso, x0: spec.torso.x0, x1: spec.torso.x1 } } };
};
