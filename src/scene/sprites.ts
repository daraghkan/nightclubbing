// Pixel art: Copyright (c) 2026 Daragh Kan. All rights reserved.
// This file is artwork drawn in code. It is not covered by the AGPL-3.0 licence of the rest of
// the code; see TRADEMARKS.md.

// Pixel-art data for the club scene: palette, sprites and layout. No drawing code here.
// Sprites are rows of characters. '.' is transparent. People take their colours from a Look:
// H h i = hair base, shade, highlight; F f = skin base, shade; S s T = shirt base, shade,
// highlight; P p = pants base, shade. Every other letter is a fixed colour from INK.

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

// Colour ramps for people: [shade, base, highlight].
export type Ramp = readonly [string, string, string];

export const SKINS: readonly Ramp[] = [
  ['#d9a27a', '#ffd8b0', '#fff0dc'],
  ['#c08850', '#eab47c', '#ffd8a8'],
  ['#8a5428', '#b87840', '#d89a60'],
  ['#5a3418', '#7e4c26', '#a06a3c'],
];
export const HAIRS: readonly Ramp[] = [
  ['#1a0f08', '#3a2414', '#6a4628'],
  ['#a8782a', '#e0b048', '#fff0a0'],
  ['#08060c', '#1c1826', '#4a4460'],
  ['#6a1a14', '#a8382a', '#e0705a'],
  ['#a01e60', '#ff3d9a', '#ff9ccb'],
];
export const SHIRTS: readonly Ramp[] = [
  [PALETTE.pinkDark, PALETTE.pink, PALETTE.pinkLight],
  [PALETTE.cyanDark, PALETTE.cyan, PALETTE.cyanLight],
  [PALETTE.limeDark, PALETTE.lime, '#e4ffb0'],
  [PALETTE.amberDark, PALETTE.amber, '#ffe0a0'],
  [PALETTE.violetDark, PALETTE.violet, '#d4b0ff'],
  [PALETTE.grey, PALETTE.white, PALETTE.white],
  [PALETTE.redDark, PALETTE.red, '#ffa0a8'],
];
export const PANTS: readonly Ramp[] = [
  ['#0e0e22', '#1c1c3a', '#2e2e58'],
  ['#1a1a2a', '#2e2e48', '#46466a'],
  ['#24180e', '#3d2a1a', '#5a4028'],
];

export type HeadStyle = 'short' | 'long' | 'puff' | 'cap';
export const HEAD_STYLES: readonly HeadStyle[] = ['short', 'long', 'puff'];

export interface Look {
  key: string;
  head: HeadStyle;
  hair: Ramp;
  skin: Ramp;
  shirt: Ramp;
  pants: Ramp;
}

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

const blank = (rows: number): string[] => Array.from({ length: rows }, () => '.'.repeat(16));

// Heads: 16 x 12, drawn at the top of a 16 x 28 person.
export const HEADS: Readonly<Record<HeadStyle, Sprite>> = {
  short: [
    '................',
    '.....KKKKKK.....',
    '....KHHHHHiK....',
    '...KHHHHHHHiK...',
    '...KhHHHHHHHK...',
    '...KhFFFFFFhK...',
    '...KFKFFFFKFK...',
    '...KFFFFFFFfK...',
    '....KFFFFFfK....',
    '.....KfFFfK.....',
    '......KFFK......',
    '......KffK......',
  ],
  long: [
    '................',
    '.....KKKKKK.....',
    '....KHHHHHiK....',
    '...KHHHHHHHiK...',
    '..KHHHHHHHHHHK..',
    '..KHhFFFFFFhHK..',
    '..KHFKFFFFKFHK..',
    '..KHFFFFFFFfHK..',
    '..KHHFFFFFfHhK..',
    '..KhhKfFFfKhhK..',
    '...KK.KFFK.KK...',
    '......KffK......',
  ],
  puff: [
    '.....KKKKKK.....',
    '...KKHHHHHiKK...',
    '..KHHHHHHHHiHK..',
    '..KHHHHHHHHHiK..',
    '..KhHHHHHHHHHK..',
    '..KhhFFFFFFhhK..',
    '...KFKFFFFKFK...',
    '...KFFFFFFFfK...',
    '....KFFFFFfK....',
    '.....KfFFfK.....',
    '......KFFK......',
    '......KffK......',
  ],
  cap: [
    '................',
    '.....KKKKKK.....',
    '....KUUUUUUK....',
    '...KUUUYYUUUK...',
    '..KKKKKKKKKKKK..',
    '...KhFFFFFFhK...',
    '...KFKFFFFKFK...',
    '...KFFFFFFFfK...',
    '....KFFFFFfK....',
    '.....KfFFfK.....',
    '......KFFK......',
    '......KffK......',
  ],
};

// Torsos: 16 x 20 from the top of the person, so raised arms can reach past the head.
export const TORSOS = {
  idle: [
    ...blank(12),
    '....KKSSSSKK....',
    '...KTSSSSSSsK...',
    '..KTTSSSSSSssK..',
    '..KTKSSSSSSKsK..',
    '..KSKSSSSSSKsK..',
    '..KFKSSSSSsKFK..',
    '..KfKSSSSSsKfK..',
    '...KKPPPPPpKK...',
  ],
  armsUp: [
    ...blank(2),
    '.KK..........KK.',
    'KFFK........KFFK',
    'KFfK........KfFK',
    '.KFK........KFK.',
    '.KFK........KFK.',
    '.KfK........KfK.',
    '.KSK........KSK.',
    '.KTSK......KSsK.',
    '..KSK......KSK..',
    '..KSK......KsK..',
    '..KSKKSSSSKKsK..',
    '..KTSSSSSSSSsK..',
    '..KTTSSSSSSssK..',
    '...KTSSSSSSsK...',
    '...KSSSSSSSsK...',
    '...KSSSSSSSsK...',
    '...KSSSSSSsKK...',
    '...KKPPPPPpKK...',
  ],
  point: [
    ...blank(2),
    '.............KK.',
    '............KFFK',
    '............KfFK',
    '............KFK.',
    '............KFK.',
    '............KfK.',
    '............KSK.',
    '...........KSsK.',
    '...........KSK..',
    '...........KsK..',
    '....KKSSSSKKsK..',
    '...KTSSSSSSSsK..',
    '..KTTSSSSSSssK..',
    '..KTKSSSSSSsK...',
    '..KSKSSSSSSsK...',
    '..KFKSSSSSsK....',
    '..KfKSSSSSsK....',
    '...KKPPPPPpKK...',
  ],
  clap: [
    ...blank(12),
    '....KKSSSSKK....',
    '...KTSSSSSSsK...',
    '..KTTSSSSSSssK..',
    '..KTKKSSSSKKsK..',
    '..KSKFKSSKFKsK..',
    '..KSSKFFFFKSsK..',
    '..KSSSKFfKSSsK..',
    '...KKPPPPPpKK...',
  ],
  crossed: [
    ...blank(12),
    '....KKSSSSKK....',
    '...KSSSSSSSsK...',
    '..KSSSSSSSSSsK..',
    '..KSKKKKKKKKsK..',
    '..KSFFFFFFFfsK..',
    '..KSKKKKKKKKsK..',
    '..KSSSSSSSSSsK..',
    '...KKPPPPPpKK...',
  ],
  shake: [
    ...blank(3),
    '............KK..',
    '...........KWGK.',
    '...........KGGK.',
    '...........KGDK.',
    '...........KFFK.',
    '............KfK.',
    '............KSK.',
    '...........KSsK.',
    '....KKSSSSKKsK..',
    '...KTSSSSSSSsK..',
    '..KTTSSSSSSssK..',
    '..KTKSSSSSSsK...',
    '..KSKSSSSSSsK...',
    '..KFKSSSSSsK....',
    '..KfKSSSSSsK....',
    '...KKPPPPPpKK...',
  ],
} as const satisfies Record<string, Sprite>;

export type TorsoKey = keyof typeof TORSOS;

// Legs: 16 x 8, drawn from row 20.
export const LEGS = {
  stand: [
    '....KPPPPPPpK...',
    '....KPPPKPPpK...',
    '....KPPpKPPpK...',
    '....KPPpKPPpK...',
    '....KPPpKPPpK...',
    '....KPPpKPPpK...',
    '...KDDDKKDDDK...',
    '...KKKKK.KKKKK..',
  ],
  bend: [
    '....KPPPPPPpK...',
    '...KPPpK.KPPpK..',
    '...KPpK...KPpK..',
    '...KPpK...KPpK..',
    '....KPpK.KPpK...',
    '....KPpK.KPpK...',
    '...KDDDK.KDDDK..',
    '...KKKKK.KKKKK..',
  ],
  step: [
    '....KPPPPPPpK...',
    '....KPPpKPPpK...',
    '...KPPpK.KPPK...',
    '...KPPK..KPpK...',
    '..KPPK....KPpK..',
    '..KPpK....KPpK..',
    '.KDDDK....KDDDK.',
    '.KKKK......KKKK.',
  ],
} as const satisfies Record<string, Sprite>;

export type LegsKey = keyof typeof LEGS;

// Small extras laid over a person, aligned to the top-left of the 16 x 28 frame.
export const OVERLAYS = {
  headphones: [
    '................',
    '....KKKKKKKK....',
    '...KcK....KcK...',
    '..KcK......KcK..',
    '..KcK......KcK..',
    '.KCcK......KCcK.',
    '.KCcK......KCcK.',
    '..KK........KK..',
  ],
  shades: [...blank(6), '...KKKKKKKKKK...'],
  badge: [...blank(14), '......Y.........'],
} as const satisfies Record<string, Sprite>;

export type OverlayKey = keyof typeof OVERLAYS;

export const PERSON_WIDTH = 16;
export const PERSON_HEIGHT = 28;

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
export const OUTFIT_SHIRTS: readonly (Ramp | null)[] = [
  null,
  [PALETTE.redDark, PALETTE.red, '#ffa0a8'],
  [PALETTE.amberDark, PALETTE.gold, '#fff0a0'],
];

export const MAX_DANCERS = DANCE_SPOTS.length;
export const MAX_QUEUE = LAYOUT.queueXs.length;
