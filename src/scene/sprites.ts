// Pixel art: Copyright (c) 2026 Daragh Kan. All rights reserved.
// This file is artwork drawn in code. It is not covered by the AGPL-3.0 licence of the rest of
// the code; see TRADEMARKS.md.

// Pixel-art data for the club scene: palette, sprites and layout. No drawing code here.
// Sprites are rows of characters. '.' is transparent. Letters are fixed colours from INK, except
// in the people grids, which take their colours from a Look (see the People section).

// The scene is drawn at 180 x 260 and scaled by whole device pixels. On short screens the
// top rows are cut off, so everything that matters sits below SAFE_TOP.
export const SCENE_WIDTH = 180;
export const SCENE_HEIGHT = 260;
export const SAFE_TOP = 64;

export const PALETTE = {
  outline: '#120a1c',
  ink: '#07040d',
  ceiling: '#0a0614',
  truss: '#3b3252',
  trussLight: '#5c5478',
  wallDark: '#150b26',
  wall: '#21123a',
  wallMid: '#2e1a4f',
  wallLight: '#3f2668',
  floorDark: '#120a1e',
  floor: '#1c1230',
  floorLight: '#2a1c44',
  tileShade: '#1a1030',
  tileOff: '#24163a',
  tileEdge: '#311f4d',
  woodDark: '#3a1a10',
  wood: '#5e2e1c',
  woodLight: '#8a4a2a',
  counterTop: '#d48a48',
  counterLight: '#f0b878',
  brass: '#e0b040',
  brassDark: '#8a6420',
  boothDark: '#1a1428',
  booth: '#2a2240',
  boothLight: '#463a66',
  speaker: '#100d18',
  speakerEdge: '#2a2538',
  cone: '#3c3550',
  coneLight: '#5e5678',
  white: '#f4f1ff',
  grey: '#a8a2c0',
  darkGrey: '#5a5470',
  pink: '#ff3d9a',
  pinkDark: '#a01e60',
  pinkLight: '#ff9ccb',
  cyan: '#2ee6ff',
  cyanDark: '#1488a8',
  cyanLight: '#b0f6ff',
  lime: '#b6ff3b',
  limeDark: '#5e9a1a',
  amber: '#ffb02e',
  amberDark: '#a8601a',
  violet: '#a35bff',
  violetDark: '#5a2aa0',
  red: '#ff4d5e',
  redDark: '#a0202e',
  police: '#1f3f9a',
  policeDark: '#142a66',
  gold: '#ffd23f',
  sirenRed: '#ff2d3d',
  sirenBlue: '#2d6bff',
  houseLight: '#fff2d6',
  doorGlow: '#ffcf6a',
  brick: '#4a2230',
  brickDark: '#2e141e',
  brickLight: '#6a3444',
  pavement: '#2a2838',
  pavementLight: '#3a3850',
  kerb: '#55536e',
  road: '#16141f',
  velvet: '#7a1a4a',
  velvetLight: '#b02a6a',
} as const;

export type PaletteKey = keyof typeof PALETTE;

export const INK: Readonly<Record<string, PaletteKey>> = {
  K: 'outline',
  W: 'white',
  G: 'grey',
  D: 'darkGrey',
  Y: 'gold',
  M: 'pink',
  C: 'cyan',
  c: 'cyanDark',
  U: 'police',
  u: 'policeDark',
  R: 'sirenRed',
};

// Colour ramps for the room: [shade, base, highlight].
export type Ramp = readonly [string, string, string];

// Floor tiles, unlocked in order as credibility rises.
export const TILE_RAMPS: readonly Ramp[] = [
  [PALETTE.violetDark, '#7a34d0', PALETTE.violet],
  [PALETTE.pinkDark, PALETTE.pink, PALETTE.pinkLight],
  [PALETTE.cyanDark, PALETTE.cyan, PALETTE.cyanLight],
  [PALETTE.limeDark, PALETTE.lime, '#e4ffb0'],
  [PALETTE.amberDark, PALETTE.amber, '#ffe0a0'],
  [PALETTE.redDark, PALETTE.red, '#ffa0a8'],
];
export const BEAM_COLOURS = [PALETTE.pink, PALETTE.cyan, PALETTE.lime, PALETTE.violet] as const;
export const BOTTLE_COLOURS = ['#3cf0a0', PALETTE.amber, PALETTE.red, PALETTE.cyan, PALETTE.white, PALETTE.violet] as const;

export type Sprite = readonly string[];

// ---------- People ----------
// People are 16-bit console RPG sprites in a 32 x 48 frame, about 2.8 heads tall, built from parts by
// src/scene/people.ts. Light comes from the top left. Every material has a six-step ramp,
// worked out from one base colour: [outline, deep, shade, base, light, sheen]. Shadows lean
// towards violet and lights towards gold, and each part is outlined in its own darkest colour.
export type Shades = readonly [string, string, string, string, string, string];

export const PERSON_WIDTH = 32;
export const PERSON_HEIGHT = 48;

const hsl = (hex: string): [number, number, number] => {
  const [r, g, b] = [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16) / 255) as [number, number, number];
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s, l];
};

const hex = (h: number, s: number, l: number): string => {
  const k = (n: number): number => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number): number => l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1));
  return `#${[f(0), f(8), f(4)].map((v) => Math.round(Math.max(0, Math.min(1, v)) * 255).toString(16).padStart(2, '0')).join('')}`;
};

// Moves a hue part of the way towards a target hue, the short way round.
const towards = (h: number, target: number, amount: number): number => {
  const diff = ((target - h + 540) % 360) - 180;
  return (h + diff * amount + 360) % 360;
};

// muted scales the saturation of the shadows, for materials such as skin that look too vivid when dark.
export const ramp = (base: string, muted = 1): Shades => {
  const [h, s, l] = hsl(base);
  const sat = (v: number): number => Math.min(1, v);
  return [
    hex(towards(h, 262, 0.3), sat(s * 0.8 + 0.1), Math.max(0.05, l * 0.24)),
    hex(towards(h, 262, 0.16), sat((s * 0.95 + 0.05) * muted), l * 0.5),
    hex(towards(h, 262, 0.08), sat((s + 0.03) * muted), l * 0.74),
    base,
    hex(towards(h, 48, 0.12), sat(s * 0.95), l + (1 - l) * 0.38),
    hex(towards(h, 48, 0.2), sat(s * 0.7), l + (1 - l) * 0.72),
  ];
};

export const SKIN_TONES: readonly Shades[] = ['#fcd8bc', '#f2bd92', '#dca472', '#bc8352', '#91603a', '#643e27'].map((c) => ramp(c, 0.62));

export const HAIR_COLOURS: readonly Shades[] = [
  '#2e2838', // black
  '#5c3c24', // dark brown
  '#9a5a2c', // chestnut
  '#e6be5a', // blonde
  '#dcd8ea', // platinum
  '#c8442c', // red
  '#ee5ca4', // dyed pink
  '#2aaab6', // dyed teal
  '#9a7ae0', // dyed lilac
].map((c) => ramp(c));

export const EYE_COLOURS: readonly string[] = ['#3a2418', '#2a4a9a', '#2a6a3a', '#6a4220', '#6a3a9a'];

// Clothes: club blacks and greys, cargo khaki, denim, satin and a few loud colours.
const CLOTH_BASES = {
  black: '#2c2838',
  charcoal: '#4a4658',
  white: '#e8e6f2',
  khaki: '#9a8a52',
  olive: '#5e6c34',
  denim: '#46629e',
  pink: '#ec4c9c',
  lime: '#9ad832',
  orange: '#ee7a26',
  purple: '#7e4ad6',
  red: '#cc2e40',
  cyan: '#26b4d4',
  silver: '#c4c2d6',
  champagne: '#d8bc88',
  gold: '#e4b232',
  police: '#22409c',
  leather: '#2a2230',
  metal: '#b8bccc',
  sole: '#f0eef6',
} as const;
export type ClothKey = keyof typeof CLOTH_BASES;
export const CLOTH = Object.fromEntries(Object.entries(CLOTH_BASES).map(([k, v]) => [k, ramp(v)])) as Readonly<Record<ClothKey, Shades>>;

export const SHOE_COLOURS: readonly Shades[] = [CLOTH.white, CLOTH.black, CLOTH.red, CLOTH.silver, CLOTH.lime];
export const PRINT_COLOURS: readonly string[] = [PALETTE.pink, PALETTE.cyan, PALETTE.lime, PALETTE.gold, PALETTE.white];

export type HairStyle = 'crop' | 'bob' | 'afro' | 'buns' | 'long' | 'buzz' | 'curtains' | 'braids';
export type Hat = 'none' | 'bucket' | 'police' | 'beanie';
export type Top = 'tee' | 'mesh' | 'slip' | 'tank' | 'crop' | 'jacket' | 'shirt';
export type Bottom = 'cargo' | 'trousers' | 'shorts' | 'skirt' | 'dress';
export type Body = 'slim' | 'mid' | 'broad';
// A jacket worn open over the top: none, a bomber with ribbed cuffs, or a blazer with lapels.
export type Outer = 'none' | 'bomber' | 'blazer';
export type Neck = 'none' | 'chain' | 'choker';
export type Footwear = 'trainer' | 'boot';

export const HAIR_STYLES: readonly HairStyle[] = ['crop', 'bob', 'afro', 'buns', 'long', 'buzz', 'curtains', 'braids'];
export const BODIES: readonly Body[] = ['slim', 'mid', 'broad'];
export const HAT_STYLES: readonly Hat[] = ['none', 'bucket', 'police', 'beanie'];
export const TOPS: readonly Top[] = ['tee', 'mesh', 'slip', 'tank', 'crop', 'jacket', 'shirt'];
export const BOTTOMS: readonly Bottom[] = ['cargo', 'trousers', 'shorts', 'skirt', 'dress'];
export const OUTERS: readonly Outer[] = ['none', 'bomber', 'blazer'];
export const NECKS: readonly Neck[] = ['none', 'chain', 'choker'];
export const FOOTWEAR: readonly Footwear[] = ['trainer', 'boot'];

// A person described as data. Each field feeds one or more layers (see LAYER_ORDER in
// src/scene/people.ts), so an editor can change one field and redraw.
export interface Look {
  key: string;
  body: Body;
  skin: Shades;
  eyes: string;
  hair: HairStyle;
  hairColour: Shades;
  hat: Hat;
  hatColour: Shades;
  top: Top;
  topColour: Shades;
  bottom: Bottom;
  bottomColour: Shades;
  footwear: Footwear;
  shoes: Shades;
  // Second colour of the trainers: heel, toe cap and laces.
  shoeTrim: Shades;
  outer: Outer;
  outerColour: Shades;
  // Extras: a leather harness, a waistcoat, a belt, a wallet chain, a necklace, earrings,
  // small sunglasses, and a chest print (its colour, or null for a plain top).
  harness: boolean;
  vest: boolean;
  belt: boolean;
  chain: boolean;
  neck: Neck;
  earrings: boolean;
  sunglasses: boolean;
  print: string | null;
}

// Hair and hats are silhouettes: x marks a pixel. Only the left half (16 columns) is written;
// it is mirrored for the right half. Shading, strands, curls and highlights are added in
// src/scene/people.ts. Row 0 is the top of the head, so big hair starts at negative rows.
// Each entry is [first row, rows].
export const HAIR_FRONT: Readonly<Record<HairStyle, readonly [number, Sprite]>> = {
  crop: [
    -3,
    [
      '..............xx',
      '..........xxxxxx',
      '........xxxxxxxx',
      '.......xxxxxxxxx',
      '......xxxxxxxxxx',
      '......xxxxxxxxxx',
      '......xxxxxxxxxx',
      '......xxxxxxxxxx',
      '......xxxxxxxxxx',
      '......xxxxxxx.xx',
      '......xxx.xx...x',
      '.......xxx......',
      '.......xx.......',
      '........x.......',
    ],
  ],
  bob: [
    -3,
    [
      '..............xx',
      '..........xxxxxx',
      '........xxxxxxxx',
      '.......xxxxxxxxx',
      '......xxxxxxxxxx',
      '.....xxxxxxxxxxx',
      '.....xxxxxxxxxxx',
      '.....xxxxxxxxxxx',
      '.....xxxxxxxxxxx',
      '.....xxxxxxxxxxx',
      '.....xxxx.......',
      '.....xxxx.......',
      '.....xxxx.......',
      '.....xxxx.......',
      '.....xxxx.......',
      '.....xxxx.......',
      '.....xxxxx......',
      '......xxxx......',
    ],
  ],
  afro: [
    -4,
    [
      '..........xxxxxx',
      '.......xxxxxxxxx',
      '.....xxxxxxxxxxx',
      '....xxxxxxxxxxxx',
      '...xxxxxxxxxxxxx',
      '..xxxxxxxxxxxxxx',
      '..xxxxxxxxxxxxxx',
      '..xxxxxxxxxxxxxx',
      '..xxxxxxxxxxxxxx',
      '..xxxxxxxxxxxxxx',
      '..xxxxxxxx.x.xxx',
      '..xxxxxxx.......',
      '..xxxxxxx.......',
      '...xxxxxx.......',
      '...xxxxx........',
      '....xxxx........',
      '.....xxx........',
    ],
  ],
  buns: [
    -5,
    [
      '.....xxxx.......',
      '....xxxxxx......',
      '....xxxxxx......',
      '....xxxxxx..xxxx',
      '.....xxxxxxxxxxx',
      '.......xxxxxxxxx',
      '......xxxxxxxxxx',
      '......xxxxxxxxxx',
      '......xxxxxxxxxx',
      '......xxxxxxxxxx',
      '......xxxxxxxxxx',
      '......xxxxxxx.xx',
      '......xx..x.....',
      '......xx........',
      '.......x........',
      '.......x........',
      '.......x........',
    ],
  ],
  long: [
    -3,
    [
      '..............xx',
      '..........xxxxxx',
      '........xxxxxxxx',
      '.......xxxxxxxxx',
      '......xxxxxxxxxx',
      '.....xxxxxxxxxxx',
      '.....xxxxxxxxxx.',
      '.....xxxxxxxxx..',
      '.....xxxxxxxx...',
      '....xxxxxxxx....',
      '....xxxxxxx.....',
      '....xxxxx.......',
      '....xxxxx.......',
      '....xxxx........',
      '....xxxx........',
      '....xxxx........',
      '....xxxx........',
      '....xxxx........',
      '....xxxxx.......',
    ],
  ],
  buzz: [
    -1,
    [
      '...........xxxxx',
      '.........xxxxxxx',
      '........xxxxxxxx',
      '.......xxxxxxxxx',
      '.......xxxxxxxxx',
      '.......xxxxxxxxx',
      '.......xxxxxxxxx',
      '.......xx.......',
      '.......xx.......',
    ],
  ],
  curtains: [
    -3,
    [
      '..............xx',
      '..........xxxxxx',
      '........xxxxxxxx',
      '.......xxxxxxxxx',
      '......xxxxxxxxxx',
      '......xxxxxxxxx.',
      '.....xxxxxxxxx..',
      '.....xxxxxxxx...',
      '.....xxxxxxx....',
      '.....xxxxxxx....',
      '.....xxxxx......',
      '.....xxxx.......',
      '.....xxxx.......',
      '.....xxx........',
      '......xx........',
    ],
  ],
  braids: [
    -3,
    [
      '..............xx',
      '..........xxxxxx',
      '........xxxxxxxx',
      '.......xxxxxxxxx',
      '......xxxxxxxxxx',
      '.....xxxxxxxxxxx',
      '.....xxxxxxxxxxx',
      '....xxxxxxxxxxx.',
      '....xxxxxxxxx...',
      '...xxxxxxxx.....',
      '...xxxxxx.......',
      '...xxxxxx.......',
      '...xxxxxx.......',
      '...xxxxxx.......',
      '...xxxxxx.......',
      '...xxxxxx.......',
      '...xxxxxx.......',
      '...xxxxxx.......',
      '...xxxxxx.......',
    ],
  ],
};

// Hair that falls behind the shoulders, drawn before the body.
export const HAIR_BACK: Readonly<Partial<Record<HairStyle, readonly [number, Sprite]>>> = {
  long: [
    14,
    [
      '...xxxxxx.......',
      '...xxxxxx.......',
      '...xxxxxx.......',
      '...xxxxxx.......',
      '...xxxxxx.......',
      '...xxxxxx.......',
      '...xxxxxx.......',
      '...xxxxxx.......',
      '...xxxxxx.......',
      '....xxxxx.......',
      '....xxxx........',
      '.....xx.........',
    ],
  ],
  braids: [
    15,
    [
      '...xxxxxx.......',
      '...xxxxxx.......',
      '...xxxxxx.......',
      '...xxxxxx.......',
      '...xxxxxx.......',
      '...xxxxxx.......',
      '...xxxxxx.......',
      '...xxxxxx.......',
      '...xxxxxx.......',
      '...xx.xx........',
      '...Y..Y.........',
    ],
  ],
};

// How each style's hair is textured: straight locks, curls, close stubble or box braids.
export const HAIR_TEXTURE: Readonly<Record<HairStyle, 'straight' | 'curls' | 'stubble' | 'braids'>> = {
  crop: 'straight',
  bob: 'straight',
  afro: 'curls',
  buns: 'straight',
  long: 'straight',
  buzz: 'stubble',
  curtains: 'straight',
  braids: 'braids',
};

// Hats, left half only like the hair: c crown, b band or cuff, r brim, k glossy black peak.
export const HATS: Readonly<Record<Exclude<Hat, 'none'>, readonly [number, Sprite]>> = {
  bucket: [
    -4,
    [
      '..........cccccc',
      '........cccccccc',
      '.......ccccccccc',
      '.......ccccccccc',
      '.......ccccccccc',
      '.......bbbbbbbbb',
      '.......ccccccccc',
      '....rrrrrrrrrrrr',
      '...rrrrrrrrrrrrr',
    ],
  ],
  police: [
    -4,
    [
      '.......ccccccccc',
      '......cccccccccc',
      '......cccccccccc',
      '.......ccccccccc',
      '.......bbbbbbbbb',
      '.......bbbbbbbbb',
      '......kkkkkkkkkk',
      '........kkkkkkkk',
    ],
  ],
  beanie: [
    -4,
    [
      '...........ccccc',
      '.........ccccccc',
      '........cccccccc',
      '.......ccccccccc',
      '.......ccccccccc',
      '.......ccccccccc',
      '......bbbbbbbbbb',
      '......bbbbbbbbbb',
      '......bbbbbbbbbb',
    ],
  ],
};

// Headphones for the DJ, small sunglasses and a police badge, drawn last in fixed colours.
// Full width; row 0 is the head top.
export const OVERLAYS = {
  headphones: [
    -3,
    [
      '..........KKKKKKKKKKKK..........',
      '........KKDDDDDDDDDDDDKK........',
      '.......KDD............DDK.......',
      '......KD................DK......',
      '.....KD..................DK.....',
      '.....KD..................DK.....',
      '.....KD..................DK.....',
      '.....KD..................DK.....',
      '.....KD..................DK.....',
      '.....KD..................DK.....',
      '....KKCK................KCKK....',
      '...KCCcK................KcCCK...',
      '...KCccK................KccCK...',
      '...KCccK................KccCK...',
      '...KcccK................KcccK...',
      '....KKK..................KKK....',
    ],
  ],
  shades: [
    8,
    [
      '........KKKKKKK..KKKKKKK........',
      '........KWDDDDKKKKWDDDDK........',
      '........KDWDDDK..KDWDDDK........',
      '.........KKKKK....KKKKK.........',
    ],
  ],
  badge: [
    19,
    [
      '...........KYK..................',
      '...........YWY..................',
      '...........KYK..................',
    ],
  ],
} as const satisfies Record<string, readonly [number, Sprite]>;

export type OverlayKey = keyof typeof OVERLAYS;

export const SPRITES = {
  cocktailSign: [
    'MMMMMMMMMMMMM',
    'M...........M',
    '.M..CCCCC..M.',
    '..M..CCC..M..',
    '...M..C..M...',
    '....M...M....',
    '.....M.M.....',
    '......M......',
    '......M......',
    '......M......',
    '......M......',
    '....MMMMM....',
  ],
  bottle: ['.K.', 'KWK', 'KBK', 'KBK', 'KBK', 'KbK', 'KKK'],
  star: ['..Y..', '.YWY.', 'YWWWY', '.YWY.', '..Y..'],
  vipSign: ['Y.Y.Y.YY.', 'Y.Y.Y.Y.Y', 'Y.Y.Y.YY.', 'Y.Y.Y.Y..', '.Y..Y.Y..'],
  camera: ['KKKKK.', 'KDDDKK', 'KDDDKR', 'KKKKK.', '..K...'],
  penguin: [
    '...KKKK...',
    '..KKKKKK..',
    '..KWKKWK..',
    '..KKYYKK..',
    '.KKWWWWKK.',
    'KK.WWWW.KK',
    'K..WWWW..K',
    '...WWWW...',
    '...WWWW...',
    '....WW....',
    '...Y..Y...',
    '..YY..YY..',
  ],
  aircon: ['DDDDDDDDDDDDDD', 'DGGGGGGGGGGGGD', 'DGKGKGKGKGKGGD', 'DGGGGGGGGGGGGD', 'DDDDDDDDDDDDDD', '.K..........K.'],
  cooler: ['.CCCC.', '.CccC.', 'KKKKKK', 'KWWWWK', 'KWDDWK', 'KWWWWK', 'KWWWWK', 'KWWWWK', 'KKKKKK'],
} as const satisfies Record<string, Sprite>;

// Where things sit in the 180 x 260 scene.
export const LAYOUT = {
  truss: 28,
  lampY: 32,
  lampXs: [22, 64, 116, 158],
  backWallBottom: 134,
  wainscot: 126,
  // Bar, back left.
  barLeft: 0,
  barRight: 50,
  shelfYs: [94, 108],
  counterTop: 114,
  counterBottom: 138,
  bartenderX: 24,
  // DJ booth, back centre, with an LED wall behind.
  ledLeft: 60,
  ledRight: 120,
  ledTop: 66,
  ledBottom: 104,
  boothLeft: 62,
  boothRight: 118,
  boothTop: 110,
  boothBottom: 136,
  djX: 90,
  speakerLeftX: 50,
  speakerRightX: 119,
  speakerWidth: 11,
  speakerTop: 74,
  // Lounge, back right.
  loungeLeft: 134,
  // Dance floor, drawn in perspective towards a point above the room.
  floorTop: 142,
  floorBottom: 216,
  floorHalfWidth: 82,
  vanishY: -180,
  floorRows: [142, 152, 163, 175, 188, 201, 216],
  floorCols: 8,
  // Front ledge, door and street.
  ledgeTop: 218,
  ledgeBottom: 226,
  doorLeft: 140,
  doorRight: 162,
  doorX: 151,
  insideY: 212,
  streetFeetY: 249,
  kerbY: 250,
  bouncerX: 126,
  queueXs: [108, 92, 76, 60, 44, 28],
  policeX: 151,
  exitX: 198,
  mirrorBallX: 90,
  mirrorBallY: 52,
  fightX: 90,
  fightY: 186,
} as const;

// Dancer spots: four staggered rows so that nobody stands right behind anyone else.
// Filled in this order, so the crowd grows from the middle of the floor.
export const DANCE_SPOTS: readonly { x: number; y: number }[] = [
  { x: 84, y: 180 },
  { x: 102, y: 198 },
  { x: 66, y: 198 },
  { x: 120, y: 180 },
  { x: 48, y: 180 },
  { x: 102, y: 162 },
  { x: 138, y: 198 },
  { x: 30, y: 198 },
  { x: 66, y: 162 },
  { x: 138, y: 162 },
  { x: 84, y: 214 },
  { x: 120, y: 214 },
  { x: 48, y: 214 },
  { x: 156, y: 180 },
  { x: 156, y: 214 },
  { x: 30, y: 162 },
];
// Extra dancer spots opened by dance floor upgrades, one list per level.
// Level 2 spots stand on podiums at the sides of the floor.
export const FLOOR_SPOTS: readonly (readonly { x: number; y: number }[])[] = [
  [
    { x: 12, y: 205 },
    { x: 168, y: 205 },
  ],
  [
    { x: 13, y: 160 },
    { x: 167, y: 160 },
  ],
  [
    { x: 48, y: 146 },
    { x: 84, y: 146 },
    { x: 120, y: 146 },
  ],
];

// Where upgrades sit in the scene.
export const UPGRADE_LAYOUT = {
  extraLampXs: [43, 137],
  lineArrayXs: [36, 144],
  lineArrayTop: 30,
  subXs: [49, 118],
  subTop: 128,
  podiums: [
    { x: 5, top: 160, w: 16 },
    { x: 159, top: 160, w: 16 },
  ],
  taps: [12, 17, 22],
  bartenderXs: [14, 38],
  vipRopeLeft: 136,
  vipRopeRight: 177,
  vipRopeY: 141,
  vipSignX: 147,
  vipSignY: 80,
  vipGuestXs: [148, 168],
  vipGuestY: 124,
  laserX: 90,
  laserY: 109,
  bouncer2X: 173,
  hostX: 137,
  cameraX: 163,
  cameraY: 194,
  scannerX: 133,
  airconSpots: [
    { x: 2, y: 58 },
    { x: 152, y: 62 },
  ],
  securityX: 172,
  securityY: 148,
  mascotX: 40,
  mascotY: 140,
  coolerX: 2,
  coolerY: 141,
  truckX: 0,
  truckY: 228,
  boothGlowY: 124,
} as const;

// Looks bought in the shop, by level. Level 0 is the original look.
export const NEON_LOOKS: readonly { sign: string; bar: string }[] = [
  { sign: PALETTE.pink, bar: PALETTE.cyan },
  { sign: PALETTE.cyan, bar: PALETTE.pink },
  { sign: PALETTE.lime, bar: PALETTE.violet },
  { sign: PALETTE.gold, bar: PALETTE.gold },
];
export const OUTFIT_TOPS: readonly (Shades | null)[] = [null, CLOTH.red, CLOTH.gold];

export const MAX_DANCERS = DANCE_SPOTS.length;
export const MAX_QUEUE = LAYOUT.queueXs.length;
