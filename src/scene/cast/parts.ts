// Pixel art: Copyright (c) 2026 Daragh Kan. All rights reserved. Not covered by the AGPL; see TRADEMARKS.md.
// Parts for generated people (art bible draft 5, section 4): hair, hats, tops, bottoms and props,
// each for SE and NE (SW and NW are mirrors). Grids use a for shadow, b base, c light and d for the
// highlight; '.' is clear. Hair and hats sit on the bare head's fill origin, so one drawing fits all
// three bases. Tops and bottoms are rules over the body's regions, so they follow every frame of
// every base without being redrawn.

import type { Anim, Cover, Pose, Region, View } from './body';

export type Grid = readonly string[];

export interface Placed {
  // Offset of the grid's top-left from the head's fill origin.
  x: number;
  y: number;
  grid: Grid;
}

type Views = Readonly<Record<View, Placed>>;

// The bare head's fill, row by row, as [first, last] column.
const HEAD_SPANS: readonly (readonly [number, number])[] = [
  [2, 7],
  [1, 8],
  [0, 9],
  [0, 9],
  [0, 9],
  [0, 9],
  [0, 9],
  [1, 8],
  [2, 7],
];

// The back view of a hair style, from its front: the hair closes over the head down to the nape row
// (and across any strands hanging either side), leaving the near ear clear on short styles, then
// every edge facing down or right takes the shadow step. Strand clusters and the top-left highlight carry over from the front.
const back = (front: Placed, nape: number, ear: boolean): Placed => {
  const top = Math.min(front.y, 0);
  const bottom = Math.max(front.y + front.grid.length - 1, nape);
  const left = Math.min(front.x, 0);
  const wide = Math.max(...front.grid.map((r) => r.length));
  const width = Math.max(front.x + wide, 10) - left;
  const rows: string[][] = [];
  for (let y = top; y <= bottom; y += 1) {
    const src = front.grid[y - front.y] ?? '';
    rows.push(Array.from({ length: width }, (_, i) => src[i + left - front.x] ?? '.'));
  }
  rows.forEach((row, ry) => {
    const y = ry + top;
    // Rows above the head keep their tufts and gaps; only the head itself closes over.
    if (y > nape || y < 0) return;
    const filled = row.map((c, i) => (c === '.' ? -1 : i)).filter((i) => i >= 0);
    const span = y >= 0 ? HEAD_SPANS[y] : undefined;
    const from = Math.min(...filled, span ? span[0] - left : Number.POSITIVE_INFINITY);
    const to = Math.max(...filled, span ? span[1] - left : Number.NEGATIVE_INFINITY);
    const clear = (i: number): boolean => ear && (y === 4 || y === 5) && i + left >= 7 && i + left <= 8;
    for (let i = from; i <= to; i += 1) if (row[i] === '.' && !clear(i)) row[i] = 'b';
  });
  const shaded = rows.map((row, ry) =>
    row.map((c, i) => {
      if (c === '.' || c === 'c' || c === 'd') return c;
      const below = rows[ry + 1]?.[i] ?? '.';
      const right = row[i + 1] ?? '.';
      return below === '.' || right === '.' ? 'a' : c;
    }),
  );
  return { x: left, y: top, grid: shaded.map((r) => r.join('')) };
};

const hair = (front: Placed, nape: number, ear = true): Views => ({ SE: front, NE: back(front, nape, ear) });

export type HairId = 'buzz' | 'crop' | 'spiky' | 'quiff' | 'curtains' | 'bob' | 'long' | 'ponytail' | 'afro' | 'buns';

export const HAIRS: Readonly<Record<HairId, Views>> = {
  buzz: hair(
    {
      x: -2,
      y: -2,
      grid: [
      '.....a..a.....',
      '....abbabba...',
      '...abcbbbbbaa.',
      '..abdcbbbbbbba',
      '..abcbbabbabaa',
      '..ab.ba..a.a..',
      ],
    },
    5,
  ),
  crop: hair(
    {
      x: -2,
      y: -3,
      grid: [
      '....b..b.b....',
      '...bcbbbbbbb..',
      '..bcdcbbbbbba.',
      '.bcddcbbbbbbba',
      '.bccbbbbabbbba',
      '..bcbbabbabbaa',
      '..bba.ba.a.ab.',
      ],
    },
    5,
  ),
  spiky: hair(
    {
      x: -2,
      y: -3,
      grid: [
      '..c..b..b..b..',
      '.ccb.bb.bb.bb.',
      '.cdcbbbbbbbbba',
      '.cddcbbbbabbba',
      '..cbbbabbbbabb',
      '..bbabbabbabba',
      '..ba.a..a..a..',
      ],
    },
    5,
  ),
  quiff: hair(
    {
      x: -1,
      y: -3,
      grid: [
      '.....ccbbb...',
      '...ccddcbbbb.',
      '..cdcccbbbbba',
      '.cbbbbbbbbbab',
      '.cbbbbabbaaa.',
      '.bba..a......',
      '.ba..........',
      ],
    },
    5,
  ),
  curtains: hair(
    {
      x: -2,
      y: -3,
      grid: [
      '.....b..b.....',
      '...cbbbbbbbb..',
      '..ccdcbabbbbb.',
      '.ccdcbaabbbbba',
      '.cbcba..abbbba',
      '.bbba....abba.',
      '.bba.....aba..',
      '.ab.......a...',
      '.a............',
      ],
    },
    6, false,
  ),
  bob: hair(
    {
      x: -2,
      y: -3,
      grid: [
      '....b.bbb.b....',
      '...bcbbbbbbbb..',
      '.accdcbbbbbbbb.',
      '.ccddcbbbbbbbba',
      'acdcbbbbabbbbba',
      '.cbcbbabbabbaba',
      '.cbbba.a..a.aba',
      'abcbba.......ba',
      '.bbbba.......aa',
      '.abbab.......b.',
      '..ab.a........a',
      ],
    },
    7, false,
  ),
  long: hair(
    {
      x: -2,
      y: -3,
      grid: [
      '....b.bbb.b....',
      '...bcbbbbbbbb..',
      '..ccdcbbbbbbbb.',
      '.ccddcbbbbbbbba',
      '.cdcbbbbabbbbba',
      '.cbcbbabbabbaba',
      '.cbbba.a..a.aba',
      '.bcbba.......ba',
      '.bcbba.......ab',
      '.bbcba.......ba',
      '.bbbba.......b.',
      '.bcbab.......a.',
      '.abba..........',
      '..ba...........',
      ],
    },
    8, false,
  ),
  ponytail: hair(
    {
      x: -4,
      y: -3,
      grid: [
      '.......b.bb.b...',
      '.....ccbbbbbbbb.',
      '..ab.cdcbbbbbbbb',
      '.abbacddcbbbbbba',
      '.bcbbcbcbbabbbba',
      '.bcbacbbbbabaaba',
      '.bba..bba.a.a...',
      '.bba..ba........',
      '.ba.............',
      '.ba.............',
      '..a.............',
      ],
    },
    6,
  ),
  afro: hair(
    {
      x: -3,
      y: -3,
      grid: [
      '....a.bbb.ba....',
      '..abbcbbbbbbba..',
      '.abccdcbbabbbbba',
      'abcddcbbbbbabbb.',
      'abccbbabbbbbbbab',
      '.cbbabbbbabbabb.',
      'abbbbbabbabbbaba',
      'abb..........bba',
      '.ab..........ba.',
      '.a..............',
      ],
    },
    7, false,
  ),
  buns: hair(
    {
      x: -3,
      y: -3,
      grid: [
      '..abba...abba...',
      '.acdbba.abcbba..',
      '.abbbbabbbbbba..',
      '...cdcbbbbbbba..',
      '..cdcbbbbbbbbba.',
      '..cbcbbabbbabba.',
      '..bba.a.a..a.a..',
      '..a.............',
      ],
    },
    5,
  ),
};

export const HAIR_IDS = Object.keys(HAIRS) as HairId[];

export type HatId = 'none' | 'beanie' | 'cap' | 'bucket' | 'trilby';

export interface HatArt extends Readonly<Record<View, Placed>> {
  // Hair above this row (from the head's fill origin) is hidden under the hat.
  hides: number;
}

const BEANIE: Grid = ['.....cb.....', '...cdbbbb...', '..cdcbbbbba.', '.ccbbbbbbbba', '.cbbbbbbbbba', '.ccccccccbba', '.aaaaaaaaaa.'];
const BUCKET: Grid = ['.....bbbbbb.....', '....cdbbbbbb....', '....cbbbbbbba...', '...aaaaaaaaaa...', '..cbbbbbbbbbba..', '.cbbbbbbbbbbbba.', '.aa.........aa..'];

export const HATS: Readonly<Record<HatId, HatArt | null>> = {
  none: null,
  beanie: { hides: 3, SE: { x: -1, y: -3, grid: BEANIE }, NE: { x: -1, y: -3, grid: BEANIE } },
  cap: {
    hides: 2,
    SE: { x: -1, y: -2, grid: ['...bbbbbb.....', '..cdbbcbbbb...', '.cdbbbbbbbbb..', '.cbbbbbbbbbbba', '.aaaaaaaaabbba'] },
    NE: { x: -3, y: -2, grid: ['.....bbbbbb...', '....cdbbbbbb..', '...cdbbbbbbbb.', '.cbbbbbbbbbbba', 'aaaaaaaaaaaaa.'] },
  },
  bucket: { hides: 2, SE: { x: -3, y: -3, grid: BUCKET }, NE: { x: -3, y: -3, grid: BUCKET } },
  trilby: {
    hides: 2,
    SE: { x: -3, y: -3, grid: ['.....bbabb......', '....cdbabbbb....', '....cbbbbbba....', '....aaaaaaaa....', '.cbbbbbbbbbbbba.', '..aaaaaaaaaaaa..'] },
    NE: { x: -3, y: -3, grid: ['......bbabb.....', '....cdbabbbb....', '....cbbbbbba....', '....aaaaaaaa....', '.cbbbbbbbbbbbba.', '..aaaaaaaaaaaa..'] },
  },
};

export const HAT_IDS = Object.keys(HATS) as HatId[];

// A top is a cover (sleeves, hem, flare, neck) plus a pattern over the torso and sleeve regions.
// Coordinates are from the torso's top-left; w is the torso width. 'second' takes the top's second
// ramp, 'line' the main ramp's shadow step (a fold, a lapel, a seam), 'skin' bares the shoulder.
export interface PatternAt {
  x: number;
  y: number;
  w: number;
  region: Region;
  view: View;
}
export type Paint = 'main' | 'second' | 'line' | 'skin';

interface TopArt extends Omit<Cover, 'legs'> {
  pattern: (at: PatternAt) => Paint;
}

// The centre of the chest in a three-quarter view sits towards the facing side.
const front = (at: PatternAt): number => Math.floor(at.w / 2) + 1;

// A fold from the near armpit down the side of the chest.
const fold = (at: PatternAt): boolean => {
  if (at.region !== 'torso') return false;
  const x = at.view === 'SE' ? front(at) + 3 - (at.y - 3) : 3 + (at.y - 3);
  return (at.y === 3 || at.y === 4) && at.x === x;
};

export type TopId = 'tee' | 'tank' | 'crop' | 'stripes' | 'jacket' | 'waistcoat' | 'highneck';

export const TOPS: Readonly<Record<TopId, TopArt>> = {
  // A tee with a small chest print in the second colour.
  tee: {
    sleeves: 'short',
    hem: 'waist',
    pattern: (at) => {
      if (fold(at)) return 'line';
      return at.view === 'SE' && at.region === 'torso' && at.y >= 2 && at.y <= 3 && at.x >= front(at) - 1 && at.x <= front(at) ? 'second' : 'main';
    },
  },
  tank: {
    sleeves: 'none',
    hem: 'waist',
    pattern: (at) => (at.region === 'torso' && at.y <= 1 && (at.x <= 1 || at.x >= at.w - 2) ? 'skin' : fold(at) ? 'line' : 'main'),
  },
  crop: { sleeves: 'short', hem: 'crop', pattern: (at) => (fold(at) ? 'line' : 'main') },
  stripes: { sleeves: 'long', hem: 'waist', pattern: (at) => (at.y % 2 === 1 ? 'second' : 'main') },
  // An open jacket over a tee in the second colour: lapels in front, a seam down the back.
  jacket: {
    sleeves: 'long',
    hem: 'hip',
    flare: true,
    pattern: (at) => {
      if (at.region !== 'torso') return 'main';
      const c = front(at);
      if (at.view === 'NE') return at.x === c - 1 && at.y >= 2 ? 'line' : 'main';
      if (at.y < 1) return 'main';
      if (at.y === 1) return at.x >= c - 2 && at.x <= c + 1 ? 'second' : 'main';
      if (at.x === c - 2 || at.x === c + 1) return 'line';
      return at.x >= c - 1 && at.x <= c ? 'second' : 'main';
    },
  },
  // A waistcoat over a long-sleeved shirt in the second colour, with a V neck and a button line.
  waistcoat: {
    sleeves: 'long',
    hem: 'waist',
    pattern: (at) => {
      if (at.region === 'sleeve') return 'second';
      if (at.view !== 'SE') return at.y === 4 ? 'line' : 'main';
      const c = front(at);
      if (at.y <= 1) return at.x >= c - 1 && at.x <= c + 1 ? 'second' : 'main';
      if (at.y <= 3) return at.x === c ? 'second' : 'main';
      return at.x === c ? 'line' : 'main';
    },
  },
  // A high-necked long-sleeved top, up to the chin.
  highneck: { sleeves: 'long', hem: 'waist', highNeck: true, pattern: (at) => (fold(at) ? 'line' : 'main') },
};

export const TOP_IDS = Object.keys(TOPS) as TopId[];

export type BottomId = 'trousers' | 'shorts' | 'skirt';
export const BOTTOMS: Readonly<Record<BottomId, Pick<Cover, 'legs'>>> = {
  trousers: { legs: 'full' },
  shorts: { legs: 'shorts' },
  skirt: { legs: 'skirt' },
};
export const BOTTOM_IDS = Object.keys(BOTTOMS) as BottomId[];

// Props sit at a hand (the top-left of its hand blob) or on the head. Their colours are fixed
// palette colours, listed per grid letter. pose, when set, changes the stance to carry it. A class
// prop also gives its class's select act: four frames at the select timing, posed here and drawn
// with the prop, so each class acts out its type (art bible draft 5, section 4).
export interface PropArt {
  anchor: 'hand' | 'handL' | 'head';
  x: number;
  y: number;
  grid: Grid;
  colours: Readonly<Record<string, string>>;
}

interface PropDef {
  art: (anim: Anim, frame: number, view: View) => readonly PropArt[];
  pose?: (anim: Anim, frame: number, pose: Pose) => Pose;
}

const GLASS = { o: '#090d20', g: '#c5bddb', d: '#e8803a', w: '#f6ebef' };
const PHONE = { o: '#090d20', k: '#211c3e', s: '#70f1e3', w: '#f6ebef', f: '#ffe681' };
const GOLD = { o: '#090d20', a: '#a96922', b: '#edb42e', c: '#ffe681' };
const BROOM = { o: '#090d20', h: '#532d2b', l: '#804530', a: '#a96922', b: '#edb42e', c: '#ffe681' };

const PHONE_GRID: Grid = ['ooo', 'oso', 'oso', 'oko', 'ooo'];
// The screen lights up white, with a burst of flash off its top corner.
const FLASH_GRID: Grid = ['...f.', '..fff', 'ooof.', 'owo..', 'owo..', 'oko..', 'ooo..'];
const PASSES_GRID: Grid = ['.o.o.o', 'obobco', 'obobco', 'oaoaoo', 'oooo..'];
const CARD_GRID: Grid = ['oooo', 'occo', 'obbo', 'oooo'];
const CARD_TILT: Grid = ['..oo.', '.occo', 'occbo', 'obbo.', '.oo..'];
const BOTTLE_GRID: Grid = ['.o.', 'owo', 'ogo', 'ogo', 'odo', 'ooo'];
const BOTTLE_SPIN: Grid = ['oooooo', 'oddggw', 'oooooo'];
const BOTTLE_TIP: Grid = ['o...', 'oo..', '.odo', '..ogo', '...ogo', '....ow', '.....o'];

const art = (anchor: PropArt['anchor'], grid: Grid, colours: PropArt['colours'], x: number, y: number): PropArt => ({ anchor, x, y, grid, colours });

// Held in front at the chest while standing or walking; the dance and select poses carry it.
const holding = (anim: Anim, _frame: number, pose: Pose): Pose => (anim === 'idle' || anim === 'walk' ? { ...pose, armR: 'hold' } : pose);

const inHand =
  (grid: Grid, colours: Readonly<Record<string, string>>, x = 0, y = -2): PropDef['art'] =>
  (_anim, _frame, view) =>
    view === 'NE' ? [] : [art('hand', grid, colours, x, y)];

// A select act: four poses, one per select frame, and the art for each frame (seen from the front).
const act =
  (poses: readonly Partial<Pose>[], rest: (anim: Anim, frame: number, pose: Pose) => Pose = holding): NonNullable<PropDef['pose']> =>
  (anim, frame, pose) =>
    anim === 'select' ? { ...pose, dy: 0, legs: 'stand', armL: 'down', blink: false, ...poses[frame % 4] } : rest(anim, frame, pose);

const actArt =
  (frames: readonly (readonly PropArt[])[], rest: PropDef['art']): PropDef['art'] =>
  (anim, frame, view) =>
    anim === 'select' && view === 'SE' ? (frames[frame % 4] ?? []) : rest(anim, frame, view);

// A broom from the hand: the handle as a line of pixels, the head of bristles on the floor.
const broomArt = (handle: readonly (readonly [number, number])[], head: number, headY: number, width = 6): PropArt => {
  const cells: [number, number, string][] = handle.map(([x, y], i) => [x, y, i % 3 === 0 ? 'l' : 'h']);
  for (let dx = 0; dx < width; dx += 1) {
    cells.push([head + dx, headY, 'a']);
    cells.push([head + dx, headY + 1, dx % 2 === 0 ? 'b' : 'c']);
    cells.push([head + dx, headY + 2, dx % 2 === 0 ? 'c' : 'b']);
  }
  const x0 = Math.min(...cells.map(([x]) => x));
  const y0 = Math.min(...cells.map(([, y]) => y));
  const w = Math.max(...cells.map(([x]) => x)) - x0 + 1;
  const h = Math.max(...cells.map(([, y]) => y)) - y0 + 1;
  const rows = Array.from({ length: h }, () => Array.from({ length: w }, () => '.'));
  cells.forEach(([x, y, ch]) => {
    const row = rows[y - y0];
    if (row) row[x - x0] = ch;
  });
  return art('hand', rows.map((r) => r.join('')), BROOM, x0, y0);
};

// Upright at the side while standing; pushed ahead along the floor on two walk frames and drawn
// back on the other two while sweeping. Points are relative to the hand; the floor is 7 to 9 below
// it on the sweep and 6 to 8 below on the stand.
const BROOM_STAND = broomArt(
  [...Array.from({ length: 11 }, (_, i) => [2, -11 + i] as const), [2, 2], [2, 3], [2, 4], [2, 5]],
  0,
  6,
  5,
);
const sweepHandle = (reach: number): (readonly [number, number])[] => [
  [-3, -3],
  [-2, -2],
  [-1, -1],
  ...Array.from({ length: 6 }, (_, i) => [2 + Math.floor((i * reach) / 6), 1 + i] as const),
];
const BROOM_PUSH = broomArt(sweepHandle(4), 2, 7, 5);
const BROOM_PULL = broomArt(sweepHandle(2), 0, 7, 5);

export type PropId = 'none' | 'drink' | 'phone' | 'passes' | 'headphones' | 'earpiece' | 'bottle' | 'card' | 'glowstick' | 'selfie' | 'broom';

const HEADPHONES: PropDef['art'] = (_anim, _frame, view) => [
  art(
    'head',
    view === 'SE'
      ? ['...oooooo...', '..o......o..', '.o........o.', '.o........o.', '.o........o.', 'opo......ooo', 'opo......opo', 'opo.......o.', '.o..........']
      : ['...oooooo...', '..o......o..', '.o........o.', '.o........o.', '.o........o.', 'ooo......opo', 'opo......opo', '.o.......opo', '..........o.'],
    { o: '#090d20', p: '#34afbd' },
    -1,
    -2,
  ),
];

const EARPIECE: PropDef['art'] = (_anim, _frame, view) => [art('head', ['g', 'o', 'g', 'o', 'g', 'o'], { o: '#090d20', g: '#f6ebef' }, view === 'SE' ? 1 : 8, 4)];

export const PROPS: Readonly<Record<PropId, PropDef>> = {
  none: { art: () => [] },
  // Crowd: a drink or a phone, nothing else.
  drink: { art: inHand(['oooo', 'owgo', 'oddo', 'oddo', 'oooo'], GLASS, -1, -3), pose: holding },
  phone: { art: inHand(PHONE_GRID, PHONE, -1, -3), pose: holding },
  // Promoter: always on the phone, the guest-list passes in the other hand, waving off a plus one.
  passes: {
    art: actArt(
      [
        [art('hand', PHONE_GRID, PHONE, 0, -4), art('handL', PASSES_GRID, GOLD, -4, -1)],
        [art('hand', PHONE_GRID, PHONE, 0, -4), art('handL', PASSES_GRID, GOLD, -4, -1)],
        [art('hand', PHONE_GRID, PHONE, 0, -4), art('handL', PASSES_GRID, GOLD, -5, -3)],
        [art('hand', PHONE_GRID, PHONE, 0, -4), art('handL', PASSES_GRID, GOLD, -4, -1)],
      ],
      inHand(PASSES_GRID, GOLD, -1, -4),
    ),
    pose: act([
      { armR: 'ear', legs: 'lean' },
      { armR: 'ear', legs: 'lean', headDy: 1 },
      { armR: 'ear', armL: 'out', headDx: -1 },
      { armR: 'ear', legs: 'lean' },
    ]),
  },
  // Trust-fund kid: the gold card waved overhead, a hand on the hip.
  card: {
    art: actArt(
      [[art('hand', CARD_GRID, GOLD, -1, -3)], [art('hand', CARD_TILT, GOLD, 0, -4)], [art('hand', CARD_GRID, GOLD, -1, -3)], [art('hand', CARD_TILT, GOLD, 0, -4)]],
      inHand(CARD_GRID, GOLD, -1, -3),
    ),
    pose: act([
      { armR: 'up', armL: 'hip', legs: 'lean' },
      { armR: 'wave', armL: 'hip', legs: 'lean' },
      { armR: 'up', armL: 'hip', legs: 'lean', headDx: 1 },
      { armR: 'wave', armL: 'hip', legs: 'lean' },
    ]),
  },
  // Bartender: flair. The bottle at the chest, tossed, spinning over the hand, caught.
  bottle: {
    art: actArt(
      [[art('hand', BOTTLE_GRID, GLASS, 0, -4)], [art('hand', BOTTLE_TIP, GLASS, -1, -8)], [art('hand', BOTTLE_SPIN, GLASS, -4, -5)], [art('hand', BOTTLE_GRID, GLASS, 0, -4)]],
      inHand(BOTTLE_GRID, GLASS, 0, -4),
    ),
    pose: act([
      { armR: 'hold', armL: 'hip', dy: 1, legs: 'bend' },
      { armR: 'pump', armL: 'hip' },
      { armR: 'up', armL: 'hip' },
      { armR: 'wave', armL: 'hip', dy: 1, legs: 'bend' },
    ]),
  },
  // Underground raver: the Melbourne shuffle, a running man kicking out each foot, glow stick pumping.
  glowstick: {
    art: inHand(['.o', 'oc', 'oc', 'oc', 'ob'], { o: '#090d20', b: '#62813b', c: '#b6ef59' }, 0, -4),
    pose: act(
      [
        { armR: 'pump', armL: 'in', legs: 'kickR' },
        { armR: 'up', armL: 'out', dy: 1, legs: 'bend' },
        { armR: 'pump', armL: 'out', legs: 'kickL' },
        { armR: 'up', armL: 'in', dy: 1, legs: 'bend' },
      ],
      (_anim, _frame, pose) => (pose.armR === 'down' || pose.armR === 'hip' ? { ...pose, armR: 'pump' } : pose),
    ),
  },
  // Influencer: a selfie held out, then a photo of the crowd held high, each with a flash.
  selfie: {
    art: actArt(
      [[art('hand', PHONE_GRID, PHONE, 0, -4)], [art('hand', FLASH_GRID, PHONE, 0, -6)], [art('hand', PHONE_GRID, PHONE, 0, -3)], [art('hand', FLASH_GRID, PHONE, 0, -5)]],
      inHand(PHONE_GRID, PHONE, 0, -4),
    ),
    pose: act([
      { armR: 'aim', armL: 'hip', legs: 'lean', headDx: 1 },
      { armR: 'aim', armL: 'hip', legs: 'lean', headDx: 1, blink: true },
      { armR: 'up', armL: 'hip' },
      { armR: 'up', armL: 'hip', blink: true },
    ]),
  },
  // DJ: a hand to the headphone cup, listening hard, head nodding then tilting at the mix.
  headphones: {
    art: HEADPHONES,
    pose: act(
      [{ armR: 'ear' }, { armR: 'ear', dy: 1, legs: 'bend', headDy: 1 }, { armR: 'ear', armL: 'out', headDx: -1 }, { armR: 'ear', dy: 1, legs: 'bend', headDy: 1 }],
      (_anim, _frame, pose) => pose,
    ),
  },
  // Bouncer: the coiled earpiece wire, arms folded while standing, and for the act a slow shake
  // of the head over folded arms: not tonight.
  earpiece: {
    art: EARPIECE,
    pose: act(
      [
        { armL: 'crossUnder', armR: 'cross' },
        { armL: 'crossUnder', armR: 'cross', headDx: -1 },
        { armL: 'crossUnder', armR: 'cross', headDx: 1 },
        { armL: 'crossUnder', armR: 'cross', headDx: -1 },
      ],
      (anim, _frame, pose) => (anim === 'idle' ? { ...pose, armL: 'crossUnder', armR: 'cross', legs: 'stand' } : pose),
    ),
  },
  // The cleaner's broom: upright at the side when standing, swept along the floor when walking.
  broom: {
    art: (anim, frame) => [anim === 'walk' ? (frame % 4 < 2 ? BROOM_PUSH : BROOM_PULL) : BROOM_STAND],
    pose: (anim, _frame, pose) => (anim === 'walk' ? { ...pose, armR: 'sweep', armL: 'in' } : anim === 'idle' ? { ...pose, armR: 'down', legs: 'stand' } : pose),
  },
};

export const CROWD_PROPS: readonly PropId[] = ['none', 'none', 'drink', 'phone'];
