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
// People are chunky 16-bit sprites, 18 x 30, built from parts by src/scene/people.ts.
// Heads are about a third of the body, with big eyes and a dark outline round every part.
// Every person colour is a four-step ramp: [deep, shade, base, light].
export type Shades = readonly [string, string, string, string];

export const PERSON_WIDTH = 18;
export const PERSON_HEIGHT = 30;

export const SKIN_TONES: readonly Shades[] = [
  ['#a8705e', '#dc9e84', '#f6c9a8', '#ffe4cc'],
  ['#9c6440', '#cc9064', '#eab485', '#f8d3a8'],
  ['#80502e', '#b07848', '#cf9a66', '#e6b988'],
  ['#5e3820', '#8c5a32', '#ad7848', '#c99662'],
  ['#3e2216', '#663e26', '#865634', '#a5714a'],
  ['#28140e', '#43261a', '#5e3926', '#7c5138'],
];

export const HAIR_COLOURS: readonly Shades[] = [
  ['#0c0810', '#1a1420', '#2c2434', '#4a405a'], // black
  ['#1e0f08', '#3a2014', '#5a3420', '#80502e'], // dark brown
  ['#4a2412', '#7a3e1c', '#a8602c', '#d08a48'], // chestnut
  ['#7a5418', '#b88a2c', '#e0b850', '#f8e08c'], // blonde
  ['#5e5a6e', '#9a96aa', '#d0ccdc', '#f4f2fa'], // platinum
  ['#5a140e', '#8e261a', '#c4402a', '#ea7450'], // red
  ['#6a1040', '#a8226a', '#e24896', '#ff9ccb'], // dyed pink
  ['#0c3a4a', '#14687a', '#22a0b0', '#7ce0e0'], // dyed teal
  ['#3a2068', '#5e3aa0', '#8a64d0', '#c0a0f0'], // dyed lilac
];

export const EYE_COLOURS: readonly string[] = ['#241410', '#1c2a5a', '#1c3e24', '#4a2c14'];

// Clothes: club blacks and greys, cargo khaki, denim, satin and a few loud colours.
export const CLOTH = {
  black: ['#08060c', '#141020', '#221c30', '#3c3450'],
  charcoal: ['#16141e', '#2a2836', '#423e52', '#5e5a72'],
  white: ['#7c7890', '#b8b4c8', '#e6e2f0', '#ffffff'],
  khaki: ['#3a3418', '#5e5428', '#86783e', '#ad9e5c'],
  olive: ['#1e2410', '#34401c', '#4e5e2a', '#6e8040'],
  denim: ['#121a3a', '#22325e', '#3a5088', '#5a74b0'],
  pink: ['#6a1040', '#a8226a', '#e8489a', '#ff9ccb'],
  lime: ['#2e4a0a', '#5e9a1a', '#9ad82e', '#d4ff7a'],
  orange: ['#6a2a08', '#a84a12', '#e87420', '#ffb060'],
  purple: ['#2a1050', '#4e2490', '#7a44d0', '#b48cf4'],
  red: ['#4a0a14', '#8a1626', '#c82a3a', '#f06070'],
  cyan: ['#0a3a4a', '#127088', '#20b0d0', '#8ae8f8'],
  silver: ['#4e4a60', '#8a86a0', '#c2bed4', '#f0eef8'],
  champagne: ['#6a5030', '#a48452', '#d4b47c', '#f4e0b0'],
  gold: ['#6a4a08', '#a87a14', '#e0b030', '#fff0a0'],
  police: ['#0a1430', '#142a66', '#1f3f9a', '#3a64c8'],
} as const satisfies Record<string, Shades>;
export type ClothKey = keyof typeof CLOTH;

export const SHOE_COLOURS: readonly Shades[] = [
  ['#5a5670', '#a8a4bc', '#e6e2f0', '#ffffff'],
  ['#08060c', '#141020', '#2a2436', '#4a4260'],
  ['#4a0a14', '#8a1626', '#c82a3a', '#f06070'],
  ['#4e4a60', '#8a86a0', '#c2bed4', '#f0eef8'],
];

export type HairStyle = 'crop' | 'bob' | 'afro' | 'buns' | 'long' | 'buzz' | 'curtains' | 'braids';
export type Hat = 'none' | 'bucket' | 'police' | 'beanie';
export type Top = 'tee' | 'mesh' | 'slip' | 'tank' | 'crop' | 'jacket' | 'shirt';
export type Bottom = 'cargo' | 'trousers' | 'shorts' | 'skirt' | 'dress';
export type Body = 'slim' | 'mid' | 'broad';

export const HAIR_STYLES: readonly HairStyle[] = ['crop', 'bob', 'afro', 'buns', 'long', 'buzz', 'curtains', 'braids'];
export const BODIES: readonly Body[] = ['slim', 'mid', 'broad'];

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
  shoes: Shades;
  // Extras drawn on top: a leather harness, a waistcoat, small sunglasses, a chest print.
  harness: boolean;
  vest: boolean;
  sunglasses: boolean;
  print: boolean;
}

// Hair and hats are drawn as grids over the head. Row 0 is the top of the head; rows can start
// above it (negative) for big hair. d h H i = hair deep, shade, base, light. For hats,
// x a A Z = hat deep, shade, base, light. Each entry is [first row, rows].
export const HAIR_FRONT: Readonly<Record<HairStyle, readonly [number, Sprite]>> = {
  crop: [
    0,
    [
      '......hHHHHh......',
      '....hHHiiHHHHh....',
      '...hHHiiHHhHHHh...',
      '..hHHiHHhHHHHhHh..',
      '..hHHHHHHHhHHHHh..',
      '..hhHdHHhHHdHHhd..',
      '..d............d..',
    ],
  ],
  bob: [
    0,
    [
      '.....hHHHHHHh.....',
      '...hHHHiiHHHHHh...',
      '..hHHHiiHHHHHHHh..',
      '..HHHiHHHHHHHHHh..',
      '..HHiHHHHHHHHHHh..',
      '..HHhHHHHHHHHHhh..',
      '..HHh.........hh..',
      '..HHh.........hh..',
      '..HHh.........hd..',
      '..Hhh.........hd..',
      '..hhd.........dd..',
    ],
  ],
  afro: [
    -2,
    [
      '.....hHHHHHHh.....',
      '...hHHiHHhHiHHh...',
      '..hHiHHhHHHHHHHh..',
      '.hHHHHHHHiHHhHHHh.',
      '.HHiHhHHHHHHHHHHh.',
      '.HHHHHHHhHHiHHhHh.',
      '.hHHhHHHHHHHHHHhh.',
      '.hHhHhHHhHHhHhHhd.',
      '.hhh..........hhd.',
      '.dhh..........hdd.',
      '..dd..........dd..',
    ],
  ],
  buns: [
    -2,
    [
      '..hHHh......hHHh..',
      '.hHiHHh....hHiHHh.',
      '.hHHHhh.hh.hhHHHh.',
      '..hhhhHHiiHHhhhh..',
      '...hHHiiHHHHHHh...',
      '..hHHiHHHHHHHHHh..',
      '..HHHHHHHHHHHHHh..',
      '..HHh.hHHHh.hHHh..',
      '..Hh..........hh..',
      '..h............h..',
    ],
  ],
  long: [
    0,
    [
      '......hHHHHh......',
      '....hHHHHiHHHh....',
      '...hHHHHhiHHHHh...',
      '..hHHHHh..hHHHHh..',
      '..HHHHh....hHHHh..',
      '..HHHh......hHHh..',
      '..HHh........hHh..',
      '..HHh........hHh..',
      '..HHh........hhh..',
      '..Hhh........hhd..',
      '..hhh........hdd..',
      '..hh..........dd..',
    ],
  ],
  buzz: [
    1,
    [
      '.....hhhhhhhh.....',
      '....hHhHhHhHhh....',
      '...hHiHhHhHhHhh...',
      '..dhhhhhhhhhhhhd..',
    ],
  ],
  curtains: [
    0,
    [
      '......hHHHHh......',
      '....hHHiHHiHHh....',
      '...hHHiHHhHiHHh...',
      '..hHHiHHh.hHiHHh..',
      '..HHiHHh...hHHHh..',
      '..HHHHh.....hHHh..',
      '..HHh........hhh..',
      '..Hh..........hd..',
    ],
  ],
  braids: [
    0,
    [
      '......hHHHHh......',
      '....hHhHhHhHhh....',
      '...hHhHhHhHhHhh...',
      '..hHhHhHhHhHhHhh..',
      '..HhHhHhHhHhHhHh..',
      '..HhHh......hHhh..',
      '..Hh..........hh..',
      '..Hh..........hh..',
      '..Hh..........hd..',
      '..Hh..........hd..',
      '..hh..........dd..',
      '..Hh..........hd..',
    ],
  ],
};

// Hair that falls behind the shoulders, drawn before the body.
export const HAIR_BACK: Readonly<Partial<Record<HairStyle, readonly [number, Sprite]>>> = {
  long: [
    6,
    [
      '..HHh........hHh..',
      '..HHh........hHh..',
      '..HHh........hhd..',
      '..HHh........hhd..',
      '..HHh........hhd..',
      '..HHhh......hhhd..',
      '..HHhh......hhdd..',
      '..hHh........hd...',
      '...hh........dd...',
      '...h..........d...',
    ],
  ],
  braids: [
    6,
    [
      '..Hh..........hh..',
      '..Hh..........hd..',
      '..hH..........dh..',
      '..Hh..........hd..',
      '..hH..........dh..',
      '..Hh..........hd..',
      '..hH..........dh..',
      '..Hh..........hd..',
      '..hH..........dh..',
      '..YY..........YY..',
    ],
  ],
  afro: [
    8,
    [
      '.hh............hd.',
      '.hh............dd.',
    ],
  ],
};

export const HATS: Readonly<Record<Exclude<Hat, 'none'>, readonly [number, Sprite]>> = {
  bucket: [
    -1,
    [
      '......aAAAAa......',
      '.....aAAZZAAa.....',
      '....aAAZAAAAAa....',
      '....aAAAAAAAAa....',
      '...aAAAAAAAAAAa...',
      '.aAZAAAAAAAAAAAAa.',
      '.xaaaaaaaaaaaaaax.',
    ],
  ],
  police: [
    -1,
    [
      '....aAAAAAAAAa....',
      '...aAAZZAAAAAAa...',
      '...aAAAAYYAAAAa...',
      '...aaaaaYYaaaaa...',
      '...xxxxxxxxxxxx...',
      '..xxxxxxxxxxxxxx..',
    ],
  ],
  beanie: [
    -1,
    [
      '......aAAAAa......',
      '....aAAZAAAAAa....',
      '...aAAZAAAAAAAa...',
      '..aAAAAAAAAAAAAa..',
      '..xaxaxaxaxaxaxa..',
    ],
  ],
};

// Headphones for the DJ, small sunglasses and a police badge, drawn last. Row 0 is the head top.
export const OVERLAYS = {
  headphones: [
    -1,
    [
      '.....KKKKKKKK.....',
      '...KK........KK...',
      '..K............K..',
      '..K............K..',
      '..K............K..',
      '.KcK..........KcK.',
      '.KCcK........KCcK.',
      '.KCcK........KCcK.',
      '.KccK........KccK.',
      '..KK..........KK..',
    ],
  ],
  shades: [6, ['.....KKKKKKKK.....', '.....KDKKKDKK.....', '......KK..KK......']],
  badge: [14, ['......KYK.........', '.......K..........']],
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
