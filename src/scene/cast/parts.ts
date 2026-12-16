// Pixel art: Copyright (c) 2026 Daragh Kan. All rights reserved. Not covered by the AGPL; see TRADEMARKS.md.
// Parts for generated people (art bible draft 5, section 4): hair, hats, tops, bottoms and props,
// each drawn for SE and NE (SW and NW are mirrors). Grids use a for shadow, b base, c light and
// d for the one highlight; '.' is clear. Hair and hats sit on the bare head's fill origin, so one
// drawing fits all three bases. Tops and bottoms are rules over the body's regions, so they follow
// every frame of every base without being redrawn.

import type { Anim, ArmPose, Cover, Region, View } from './body';

export type Grid = readonly string[];

export interface Placed {
  // Offset of the grid's top-left from the head's fill origin.
  x: number;
  y: number;
  grid: Grid;
}

type Views = Readonly<Record<View, Placed>>;

export type HairId = 'buzz' | 'crop' | 'spiky' | 'quiff' | 'curtains' | 'bob' | 'long' | 'ponytail' | 'afro' | 'buns';

export const HAIRS: Readonly<Record<HairId, Views>> = {
  buzz: {
    SE: { x: 0, y: 0, grid: ['..aaaaaa..', '.abbbbbaa.', 'abbbaa....', 'ab........'] },
    NE: { x: 0, y: 0, grid: ['..aaaaaa..', '.abbbbbaa.', 'abbbbbbbaa', 'abbbbbbba.', 'abbbbbba..', '.aaaaaa...'] },
  },
  crop: {
    SE: { x: -1, y: -1, grid: ['...bbbbb....', '..cccbbbbb..', '.ccbbbbbbba.', '.cbbbbaabaa.', '.bba........', '.ba.........'] },
    NE: { x: -1, y: -1, grid: ['...bbbbb....', '..cccbbbbb..', '.ccbbbbbbba.', '.cbbbbbbbbaa', '.bbbbbbbbaa.', '.abbbbbaa...', '..aaaaa.....'] },
  },
  spiky: {
    SE: {
      x: -2,
      y: -3,
      grid: ['...b..b..b....', '...bb.bb.bb...', '..cbbcbbbbba..', '.cccbbbbbbbaa.', '..ccbbbbbbbaa.', '..cbbbbaabaa..', '..bba.........', '..ba..........'],
    },
    NE: {
      x: -2,
      y: -3,
      grid: ['...b..b..b....', '...bb.bb.bb...', '..cbbcbbbbba..', '.cccbbbbbbbaa.', '..ccbbbbbbbaa.', '..cbbbbbbbbba.', '..bbbbbbbbaa..', '..abbbbbaa....', '...aaaaa......'],
    },
  },
  quiff: {
    SE: { x: -1, y: -3, grid: ['.....bbb....', '...ccbbbbb..', '..cccbbbbbb.', '.ccbbbbbbbba', '.cbbbbaaaaa.', '.bba........', '.ba.........'] },
    NE: { x: -1, y: -3, grid: ['.....bbb....', '...ccbbbbb..', '..cccbbbbbb.', '.ccbbbbbbbba', '.cbbbbbbbbaa', '.abbbbbbbaa.', '.aabbbbaa...', '..aaaaa.....'] },
  },
  curtains: {
    SE: { x: -1, y: -1, grid: ['...bbbbbb...', '..ccbbbbbba.', '.ccbbbaabbba', '.cbbbba.abba', '.bbbba...aba', '.bbba.....a.', '.bba........', '.aa.........'] },
    NE: { x: -1, y: -1, grid: ['...bbbbbb...', '..ccbbbbbba.', '.ccbbbbbbbba', '.cbbbbbbbbba', '.bbbbbbbbbaa', '.bbbbbbbbaa.', '.abbbbbbaa..', '..aaaaaa....'] },
  },
  bob: {
    SE: {
      x: -2,
      y: -1,
      grid: ['....bbbbbb....', '...ccbbbbbba..', '..ccbbbbbbbba.', '.ccbbbbbbbbbba', '.cbbbbbaaaaba.', '.bbbba.....ba.', '.bbbba.....a..', '.abbba........', '..aaaa........'],
    },
    NE: {
      x: -2,
      y: -1,
      grid: ['....bbbbbb....', '...ccbbbbbba..', '..ccbbbbbbbba.', '.ccbbbbbbbbbba', '.cbbbbbbbbbbba', '.bbbbbbbbbbbaa', '.bbbbbbbbbbbaa', '.abbbbbbbbbaa.', '..aaaaaaaaaa..'],
    },
  },
  long: {
    SE: {
      x: -2,
      y: -1,
      grid: [
        '....bbbbbb....',
        '...ccbbbbbba..',
        '..ccbbbbbbbba.',
        '.ccbbbbbbbbbba',
        '.cbbbbbaaaaba.',
        '.bbbba.....ba.',
        '.bbbba.....ba.',
        '.bbbba.....a..',
        '.bbbba........',
        '.bbbba........',
        '.bbba.........',
        '.abaa.........',
        '..aa..........',
      ],
    },
    NE: {
      x: -2,
      y: -1,
      grid: [
        '....bbbbbb....',
        '...ccbbbbbba..',
        '..ccbbbbbbbba.',
        '.ccbbbbbbbbbba',
        '.cbbbbbbbbbbba',
        '.bbbbbbbbbbbaa',
        '.bbbbbbbbbbbaa',
        '.bbbbbbbbbbbaa',
        '.bbbbbbbbbbbaa',
        '.bbbbbbbbbbbaa',
        '.abbbbbbbbbba.',
        '..abbbbbbbbaa.',
        '...aaaaaaaa...',
      ],
    },
  },
  ponytail: {
    SE: {
      x: -4,
      y: -1,
      grid: ['......bbbbbb...', '.....ccbbbbbba.', '..bbccbbbbbbbba', '.cbbcbbbbaabba.', '.cbbbbba.......', '.bbbbaa........', '.bbba..........', '.bba...........', '..aa...........'],
    },
    NE: {
      x: -2,
      y: -1,
      grid: ['....bbbbbb....', '...ccbbbbbba..', '..ccbbbbbbbba.', '.ccbbbbbbbbbba', '.cbbbbbbbbbbaa', '..bbbbbbbbbaa.', '..abbbbcbaa...', '....abbbaa....', '....abbba.....', '.....abba.....', '......aa......'],
    },
  },
  afro: {
    SE: {
      x: -3,
      y: -4,
      grid: [
        '.....bbbbbb.....',
        '...ccbbbbbbbb...',
        '..cccbbbbbbbbba.',
        '.cccbbbbbbbbbbba',
        '.ccbbbbbbbbbbbba',
        'ccbbbbbbbbbbbbaa',
        'cbbbbbbbaaaaabaa',
        'bbbbbba......aa.',
        'bbbbba.......a..',
        '.bbbba..........',
        '.abba...........',
        '..aa............',
      ],
    },
    NE: {
      x: -3,
      y: -4,
      grid: [
        '.....bbbbbb.....',
        '...ccbbbbbbbb...',
        '..cccbbbbbbbbba.',
        '.cccbbbbbbbbbbba',
        '.ccbbbbbbbbbbbba',
        'ccbbbbbbbbbbbbaa',
        'cbbbbbbbbbbbbbaa',
        'bbbbbbbbbbbbbbaa',
        'bbbbbbbbbbbbbaa.',
        '.bbbbbbbbbbbaa..',
        '.abbbbbbbbbba...',
        '..aaaaaaaaaa....',
      ],
    },
  },
  buns: {
    SE: {
      x: -3,
      y: -4,
      grid: [
        '..cbb.....cbb...',
        '.cbbba...cbbba..',
        '.bbbba....bbaa..',
        '..aabbbbbbbaa...',
        '....ccbbbbbbba..',
        '...ccbbbbbbbbba.',
        '...cbbbbaabbaa..',
        '...bba..........',
        '...ba...........',
      ],
    },
    NE: {
      x: -3,
      y: -4,
      grid: [
        '..cbb.....cbb...',
        '.cbbba...cbbba..',
        '.bbbba....bbaa..',
        '..aabbbbbbbaa...',
        '....ccbbbbbbba..',
        '...ccbbbbbbbbba.',
        '...cbbbbbbbbbbaa',
        '...bbbbbbbbbbaa.',
        '...abbbbbbbaa...',
        '....aaaaaaa.....',
      ],
    },
  },
};

export const HAIR_IDS = Object.keys(HAIRS) as HairId[];

export type HatId = 'none' | 'beanie' | 'cap' | 'bucket' | 'trilby';

export interface HatArt extends Readonly<Record<View, Placed>> {
  // Hair above this row (from the head's fill origin) is hidden under the hat.
  hides: number;
}

export const HATS: Readonly<Record<HatId, HatArt | null>> = {
  none: null,
  beanie: {
    hides: 3,
    SE: { x: -1, y: -5, grid: ['.....cb.....', '.....ba.....', '...cbbbbb...', '..cbbbbbbba.', '.ccbbbbbbbba', '.cbbbbbbbbba', '.cbbbbbbbbba', '.dccccccbbba', '.aaaaaaaaaa.'] },
    NE: { x: -1, y: -5, grid: ['.....cb.....', '.....ba.....', '...cbbbbb...', '..cbbbbbbba.', '.ccbbbbbbbba', '.cbbbbbbbbba', '.cbbbbbbbbba', '.dccccccbbba', '.aaaaaaaaaa.'] },
  },
  cap: {
    hides: 2,
    SE: { x: -1, y: -2, grid: ['...bbbbbb.....', '..cbbbcbbbb...', '.cbbbbbbbbbb..', '.cbbbbbbbbbbba', '.aaaaaaaaabbba'] },
    NE: { x: -3, y: -2, grid: ['.....bbbbbb...', '....cbbbbbbb..', '...cbbbbbbbbb.', '.cbbbbbbbbbbba', 'aaaaaaaaaaaaa.'] },
  },
  bucket: {
    hides: 2,
    SE: { x: -3, y: -3, grid: ['.....bbbbbb.....', '....cbbbbbbb....', '....cbbbbbbba...', '...aaaaaaaaaa...', '..cbbbbbbbbbba..', '.cbbbbbbbbbbbba.', '.aa.........aa..'] },
    NE: { x: -3, y: -3, grid: ['.....bbbbbb.....', '....cbbbbbbb....', '....cbbbbbbba...', '...aaaaaaaaaa...', '..cbbbbbbbbbba..', '.cbbbbbbbbbbbba.', '.aa.........aa..'] },
  },
  trilby: {
    hides: 2,
    SE: { x: -3, y: -3, grid: ['.....bbabb......', '....cbbabbbb....', '....cbbbbbba....', '....aaaaaaaa....', '.cbbbbbbbbbbbba.', '..aaaaaaaaaaaa..'] },
    NE: { x: -3, y: -3, grid: ['......bbabb.....', '....cbbabbbb....', '....cbbbbbba....', '....aaaaaaaa....', '.cbbbbbbbbbbbba.', '..aaaaaaaaaaaa..'] },
  },
};

export const HAT_IDS = Object.keys(HATS) as HatId[];

// A top is a cover (sleeves and hem) plus a pattern over the torso and sleeve regions. Coordinates
// are from the torso's top-left; w is the torso width. 'second' takes the top's second ramp,
// 'line' the main ramp's shadow step.
export interface PatternAt {
  x: number;
  y: number;
  w: number;
  region: Region;
  view: View;
}
export type Paint = 'main' | 'second' | 'line';

interface TopArt extends Pick<Cover, 'sleeves' | 'hem'> {
  pattern: (at: PatternAt) => Paint;
}

// The centre of the chest in a front three-quarter view sits a pixel towards the facing side.
const front = (at: PatternAt): number => Math.floor(at.w / 2) + 1;

export type TopId = 'tee' | 'tank' | 'crop' | 'stripes' | 'jacket' | 'waistcoat';

export const TOPS: Readonly<Record<TopId, TopArt>> = {
  // A tee with a small chest print in the second colour.
  tee: {
    sleeves: 'short',
    hem: 'waist',
    pattern: (at) => (at.view === 'SE' && at.region === 'torso' && at.y >= 2 && at.y <= 3 && at.x >= front(at) - 1 && at.x <= front(at) ? 'second' : 'main'),
  },
  tank: { sleeves: 'none', hem: 'waist', pattern: () => 'main' },
  crop: { sleeves: 'short', hem: 'crop', pattern: () => 'main' },
  stripes: { sleeves: 'long', hem: 'waist', pattern: (at) => (at.y % 2 === 1 ? 'second' : 'main') },
  // An open jacket over a tee in the second colour.
  jacket: {
    sleeves: 'long',
    hem: 'hip',
    pattern: (at) => {
      if (at.view !== 'SE' || at.region !== 'torso' || at.y < 1) return 'main';
      const c = front(at);
      if (at.x === c - 2 || at.x === c + 1) return 'line';
      return at.x >= c - 1 && at.x <= c ? 'second' : 'main';
    },
  },
  // A waistcoat over a long-sleeved shirt in the second colour.
  waistcoat: {
    sleeves: 'long',
    hem: 'waist',
    pattern: (at) => {
      if (at.region === 'sleeve') return 'second';
      if (at.view !== 'SE') return 'main';
      const c = front(at);
      return at.x === c && at.y < 4 ? 'second' : at.x === c ? 'line' : 'main';
    },
  },
};

export const TOP_IDS = Object.keys(TOPS) as TopId[];

export type BottomId = 'trousers' | 'shorts' | 'skirt';
export const BOTTOMS: Readonly<Record<BottomId, Pick<Cover, 'legs'>>> = {
  trousers: { legs: 'full' },
  shorts: { legs: 'shorts' },
  skirt: { legs: 'skirt' },
};
export const BOTTOM_IDS = Object.keys(BOTTOMS) as BottomId[];

// Props sit at the right hand (the top-left of its last stamp) or on the head. Their colours are
// fixed palette colours, listed per grid letter. armR, when set, poses the right arm to hold it.
export interface PropArt {
  anchor: 'hand' | 'head';
  x: number;
  y: number;
  grid: Grid;
  colours: Readonly<Record<string, string>>;
}

interface PropDef {
  art: (anim: Anim, frame: number, view: View) => PropArt | null;
  armR?: (anim: Anim, frame: number, current: ArmPose) => ArmPose;
}

const GLASS = { o: '#090d20', g: '#c5bddb', d: '#e8803a', w: '#f6ebef' };
const PHONE = { o: '#090d20', k: '#211c3e', s: '#70f1e3' };
const GOLD = { o: '#090d20', a: '#a96922', b: '#edb42e', c: '#ffe681' };

// Holds the prop in front at the chest while standing, and lets the dance and select poses carry it.
const holding = (anim: Anim, _frame: number, current: ArmPose): ArmPose => (anim === 'idle' || anim === 'walk' ? 'hold' : current);

const inHand = (grid: Grid, colours: Readonly<Record<string, string>>, x = 0, y = -2): PropDef['art'] =>
  (_anim, _frame, view) => (view === 'NE' ? null : { anchor: 'hand', x, y, grid, colours });

export type PropId = 'none' | 'drink' | 'phone' | 'passes' | 'headphones' | 'earpiece' | 'bottle' | 'card' | 'glowstick' | 'selfie';

export const PROPS: Readonly<Record<PropId, PropDef>> = {
  none: { art: () => null },
  // Crowd: a drink or a phone, nothing else.
  drink: { art: inHand(['oooo', 'owgo', 'oddo', 'oddo', 'oooo'], GLASS, -1, -3), armR: holding },
  phone: { art: inHand(['ooo', 'oso', 'oso', 'oko', 'ooo'], PHONE, -1, -3), armR: holding },
  // Class props: only on the player and crew of that class.
  passes: { art: inHand(['.o.o.o', 'obobco', 'obobco', 'oaoaoo', 'oooo..'], GOLD, -1, -4), armR: holding },
  card: { art: inHand(['oooo', 'occo', 'obbo', 'oooo'], GOLD, -1, -3), armR: (anim, frame, current) => (anim === 'select' && frame === 2 ? 'wave' : holding(anim, frame, current)) },
  bottle: { art: inHand(['.o.', 'owo', 'ogo', 'ogo', 'odo', 'ooo'], GLASS, 0, -4), armR: holding },
  glowstick: { art: inHand(['.o', 'oc', 'oc', 'oc', 'ob'], { o: '#090d20', b: '#62813b', c: '#b6ef59' }, 0, -4), armR: (_a, _f, current) => (current === 'down' ? 'pump' : current) },
  selfie: { art: inHand(['ooo', 'oko', 'oko', 'oso', 'ooo'], PHONE, 0, -4), armR: () => 'up' },
  headphones: {
    art: (_anim, _frame, view) => ({
      anchor: 'head',
      x: -1,
      y: -1,
      grid: view === 'SE' ? ['...oooooo...', '..o......o..', '.o........o.', '.o........o.', 'opo......ooo', 'opo......opo', 'opo.......o.', '.o..........'] : ['...oooooo...', '..o......o..', '.o........o.', '.o........o.', 'ooo......opo', 'opo......opo', '.o.......opo', '..........o.'],
      colours: { o: '#090d20', p: '#34afbd' },
    }),
  },
  earpiece: {
    art: (_anim, _frame, view) => (view === 'SE' ? { anchor: 'head', x: 1, y: 4, grid: ['o', 'g', 'o', 'g'], colours: { o: '#090d20', g: '#c5bddb' } } : { anchor: 'head', x: 8, y: 4, grid: ['o', 'g', 'o', 'g'], colours: { o: '#090d20', g: '#c5bddb' } }),
  },
};

export const CROWD_PROPS: readonly PropId[] = ['none', 'none', 'drink', 'phone'];
