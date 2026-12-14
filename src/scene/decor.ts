// Pixel art: Copyright (c) 2026 Daragh Kan. All rights reserved.
// This file is artwork drawn in code. It is not covered by the AGPL-3.0 licence of the rest of
// the code; see TRADEMARKS.md.

// Club decor styles: the colours and patterns of the room. Decor is looks only; it never changes
// the numbers. Each style also sets how bought add-ons are drawn: neon, beams, lasers and trim.

import { PALETTE } from './sprites';

export type DecorId = 'warehouse' | 'bunker' | 'neon' | 'velvet' | 'tropical' | 'deco' | 'afterparty';

export type WallPattern = 'panels' | 'brick' | 'concrete' | 'drapes' | 'bamboo' | 'deco';
export type FloorPattern = 'boards' | 'concrete' | 'carpet' | 'decking' | 'checker';

export interface Decor {
  id: DecorId;
  name: string;
  blurb: string;
  // Shown in the picker only once earned by inviting a friend (src/online/invites.ts).
  friendsOnly?: boolean;
  // Top of the ceiling, then where it meets the wall.
  ceiling: readonly [string, string];
  // Back wall, top to bottom.
  wall: readonly [string, string, string, string];
  // The wall pattern's [shadow, light].
  wallLine: readonly [string, string];
  wallPattern: WallPattern;
  // Dado rail along the bottom of the wall: [rail, panel, panel lines].
  wainscot: readonly [string, string, string];
  // Room floor: [far, middle, near] and the pattern's line colour.
  floor: readonly [string, string, string];
  floorLine: string;
  floorPattern: FloorPattern;
  // Light-up dance floor tiles when unlit: [top edge, face, bottom shade].
  tiles: readonly [string, string, string];
  // Behind the bottles, plain and with the backlit back bar.
  mirror: readonly string[];
  backlight: readonly string[];
  // Shelves and the lounge table: [light, dark].
  shelf: readonly [string, string];
  counter: {
    topLight: string;
    top: string;
    edge: string;
    front: readonly [string, string];
    lines: readonly [string, string];
  };
  booth: readonly [string, string, string];
  // Lounge seating: [back, back top, seams, cushion, cushion top, cushion bottom].
  seat: readonly [string, string, string, string, string, string];
  // Front wall onto the street: [top, face, bottom and joints].
  ledge: readonly [string, string, string];
  truss: readonly [string, string];
  // Metal trim: [bright, base, dark].
  trim: readonly [string, string, string];
  // Neon before any neon colour is bought.
  neon: { sign: string; bar: string };
  // Chasing lights on the dance floor rim.
  edge: string;
  beams: readonly [string, string, string, string];
  lasers: readonly [string, string];
}

export const DECORS: readonly Decor[] = [
  {
    id: 'warehouse',
    name: 'Warehouse',
    blurb: 'Raw brick, steel beams and a concrete floor.',
    ceiling: ['#08080a', '#121214'],
    wall: ['#121214', '#2a1610', '#3e2014', '#4e2a1a'],
    wallLine: ['#1a0c08', '#6a3a24'],
    wallPattern: 'brick',
    wainscot: ['#6e6e78', '#2a2a30', '#3a3a42'],
    floor: ['#18181a', '#26262a', '#34343a'],
    floorLine: '#121214',
    floorPattern: 'concrete',
    tiles: ['#4a4a52', '#36363c', '#262628'],
    mirror: ['#2a2a30', '#3a3a42'],
    backlight: [PALETTE.amberDark, PALETTE.amber, PALETTE.amberDark],
    shelf: ['#7a7a84', '#3a3a42'],
    counter: { topLight: '#a8a8b2', top: '#6e6e78', edge: '#24160e', front: ['#4a2e1c', '#2a180e'], lines: ['#64402a', '#24160e'] },
    booth: ['#5a5a62', '#34343a', '#202024'],
    seat: ['#4a2a18', '#6a3c22', '#2a160c', '#6a3c22', '#9a6a40', '#2a160c'],
    ledge: ['#6a3a24', '#4e2a1a', '#2a1610'],
    truss: ['#44444c', '#6e6e78'],
    trim: ['#d8d8e0', '#9a9aa4', '#4a4a52'],
    neon: { sign: PALETTE.amber, bar: PALETTE.white },
    edge: PALETTE.amber,
    beams: [PALETTE.amber, PALETTE.white, PALETTE.red, PALETTE.cyan],
    lasers: [PALETTE.red, PALETTE.amber],
  },
  {
    id: 'bunker',
    name: 'Bunker',
    blurb: 'Bare concrete, black steel and one red light.',
    ceiling: ['#050506', '#0c0c0e'],
    wall: ['#0c0c0e', '#1e1f22', '#2a2b2f', '#34363a'],
    wallLine: ['#141518', '#45474c'],
    wallPattern: 'concrete',
    wainscot: ['#45474c', '#1a1b1e', '#26272b'],
    floor: ['#121214', '#1c1d20', '#26272b'],
    floorLine: '#0c0c0e',
    floorPattern: 'concrete',
    tiles: ['#3a3b40', '#2a2b2f', '#1c1d20'],
    mirror: ['#1a1b1e', '#26272b'],
    backlight: ['#6a1018', '#c0202e', '#6a1018'],
    shelf: ['#5a5c62', '#26272b'],
    counter: { topLight: '#6a6c72', top: '#45474c', edge: '#121214', front: ['#26272b', '#18191c'], lines: ['#34363a', '#121214'] },
    booth: ['#3a3b40', '#1e1f22', '#121214'],
    seat: ['#1a1a1e', '#2e2e34', '#0e0e10', '#2e2e34', '#4a4a52', '#0e0e10'],
    ledge: ['#45474c', '#2a2b2f', '#18191c'],
    truss: ['#2e2f34', '#4a4c52'],
    trim: ['#a8aab2', '#6a6c72', '#34363a'],
    neon: { sign: PALETTE.sirenRed, bar: PALETTE.white },
    edge: PALETTE.sirenRed,
    beams: [PALETTE.sirenRed, PALETTE.white, PALETTE.red, PALETTE.cyanLight],
    lasers: [PALETTE.sirenRed, PALETTE.red],
  },
  {
    // The original look. Saves from before decor open in this style, unchanged.
    id: 'neon',
    name: 'Neon retro',
    blurb: 'Purple walls, hot pink and cyan, straight out of the 80s.',
    ceiling: [PALETTE.ink, PALETTE.ceiling],
    wall: [PALETTE.ceiling, PALETTE.wallDark, PALETTE.wall, PALETTE.wallMid],
    wallLine: [PALETTE.wallDark, PALETTE.wallMid],
    wallPattern: 'panels',
    wainscot: [PALETTE.wallLight, PALETTE.wallDark, PALETTE.wall],
    floor: [PALETTE.floorDark, PALETTE.floor, PALETTE.floorLight],
    floorLine: PALETTE.floorDark,
    floorPattern: 'boards',
    tiles: [PALETTE.tileEdge, PALETTE.tileOff, PALETTE.tileShade],
    mirror: [PALETTE.wallMid, PALETTE.wallLight],
    backlight: [PALETTE.amberDark, PALETTE.amber, PALETTE.amberDark],
    shelf: [PALETTE.woodLight, PALETTE.woodDark],
    counter: {
      topLight: PALETTE.counterLight,
      top: PALETTE.counterTop,
      edge: PALETTE.woodDark,
      front: [PALETTE.wood, PALETTE.woodDark],
      lines: [PALETTE.woodLight, PALETTE.woodDark],
    },
    booth: [PALETTE.boothLight, PALETTE.booth, PALETTE.boothDark],
    seat: [PALETTE.velvet, PALETTE.velvetLight, PALETTE.pinkDark, PALETTE.velvetLight, PALETTE.pinkLight, PALETTE.pinkDark],
    ledge: [PALETTE.brickLight, PALETTE.brick, PALETTE.brickDark],
    truss: [PALETTE.truss, PALETTE.trussLight],
    trim: [PALETTE.gold, PALETTE.brass, PALETTE.brassDark],
    neon: { sign: PALETTE.pink, bar: PALETTE.cyan },
    edge: PALETTE.violet,
    beams: [PALETTE.pink, PALETTE.cyan, PALETTE.lime, PALETTE.violet],
    lasers: [PALETTE.lime, PALETTE.cyan],
  },
  {
    id: 'velvet',
    name: 'Velvet lounge',
    blurb: 'Deep red curtains, red carpet and gold everywhere.',
    ceiling: ['#060204', '#10040a'],
    wall: ['#10040a', '#2a0810', '#3e0c18', '#521222'],
    wallLine: ['#1a040a', '#6e1c2e'],
    wallPattern: 'drapes',
    wainscot: ['#c89a30', '#1e0a0a', '#2e1410'],
    floor: ['#1e060c', '#2e0a14', '#3e0e1c'],
    floorLine: '#8a6420',
    floorPattern: 'carpet',
    tiles: ['#5a4424', '#3a2c16', '#241a0c'],
    mirror: ['#3a2410', '#5a3a18'],
    backlight: [PALETTE.brassDark, PALETTE.gold, PALETTE.brassDark],
    shelf: ['#7a3a1e', '#2a0e06'],
    counter: { topLight: PALETTE.brass, top: '#6a2a18', edge: '#24080a', front: ['#3e140c', '#24080a'], lines: ['#5a2414', '#1a0606'] },
    booth: ['#3a1a20', '#1e0a10', '#120608'],
    seat: ['#6a0e1e', '#9a1a2e', '#420810', '#9a1a2e', '#d04a5a', '#420810'],
    ledge: ['#5a2414', '#3e140c', '#24080a'],
    truss: ['#2a1a14', '#4a3420'],
    trim: [PALETTE.gold, PALETTE.brass, PALETTE.brassDark],
    neon: { sign: PALETTE.gold, bar: PALETTE.red },
    edge: PALETTE.brass,
    beams: [PALETTE.red, PALETTE.gold, PALETTE.pink, PALETTE.amber],
    lasers: [PALETTE.red, PALETTE.gold],
  },
  {
    id: 'tropical',
    name: 'Tropical',
    blurb: 'Bamboo, palm leaves, timber decking and coral cushions.',
    ceiling: ['#03080a', '#061216'],
    wall: ['#061216', '#0c2a2a', '#12403c', '#1a524a'],
    wallLine: ['#072020', '#2a6a5a'],
    wallPattern: 'bamboo',
    wainscot: ['#c8a060', '#5a4024', '#7a5a34'],
    floor: ['#2a1c10', '#3e2a18', '#523a22'],
    floorLine: '#1a1008',
    floorPattern: 'decking',
    tiles: ['#6a4e2e', '#4e3820', '#3a2814'],
    mirror: ['#12403c', '#1a524a'],
    backlight: [PALETTE.amberDark, PALETTE.amber, PALETTE.amberDark],
    shelf: ['#c8a060', '#6a4a24'],
    counter: { topLight: '#e8c890', top: '#c8a060', edge: '#5a4024', front: ['#8a6a3a', '#5a4024'], lines: ['#b08a50', '#4a3018'] },
    booth: ['#8a6a3a', '#5a4024', '#3a2814'],
    seat: ['#5a4024', '#8a6a3a', '#3a2814', '#ee6a5a', '#ffa898', '#a83a30'],
    ledge: ['#8a6a3a', '#5a4024', '#3a2814'],
    truss: ['#3a2814', '#6a4e2e'],
    trim: [PALETTE.gold, '#c8a060', '#6a4a24'],
    neon: { sign: '#ff7a5a', bar: PALETTE.lime },
    edge: PALETTE.cyan,
    beams: [PALETTE.lime, PALETTE.cyan, '#ff7a5a', PALETTE.amber],
    lasers: [PALETTE.lime, PALETTE.cyan],
  },
  {
    id: 'deco',
    name: 'Art deco',
    blurb: 'Navy walls, gold sunbursts and a marble checkerboard.',
    ceiling: ['#04040a', '#0a0a16'],
    wall: ['#0a0a16', '#10142a', '#161c3a', '#1e2648'],
    wallLine: ['#080c1c', '#b08a2a'],
    wallPattern: 'deco',
    wainscot: [PALETTE.brass, '#0a0a12', '#1a1a26'],
    floor: ['#0e0e14', '#16161e', '#1e1e28'],
    floorLine: '#4e4b42',
    floorPattern: 'checker',
    tiles: ['#5a5648', '#3a382e', '#22201a'],
    mirror: ['#1e2648', '#2a3460'],
    backlight: [PALETTE.brassDark, PALETTE.gold, PALETTE.brassDark],
    shelf: [PALETTE.brass, PALETTE.brassDark],
    counter: { topLight: PALETTE.gold, top: PALETTE.brass, edge: '#08080c', front: ['#16161e', '#08080c'], lines: [PALETTE.brassDark, '#08080c'] },
    booth: ['#2a2a38', '#121218', '#08080c'],
    seat: ['#0e4a3a', '#1a6a52', '#082a22', '#1a6a52', '#4aa080', '#082a22'],
    ledge: ['#2a2a38', '#121218', '#08080c'],
    truss: ['#2a2a38', '#4a4a5c'],
    trim: [PALETTE.gold, PALETTE.brass, PALETTE.brassDark],
    neon: { sign: PALETTE.gold, bar: PALETTE.houseLight },
    edge: PALETTE.gold,
    beams: [PALETTE.gold, PALETTE.white, PALETTE.cyan, PALETTE.amber],
    lasers: [PALETTE.cyan, PALETTE.gold],
  },
  {
    id: 'afterparty',
    name: 'Afterparty',
    friendsOnly: true,
    blurb: 'Friends only. Mirror tiles, violet panels and a pink-lit floor.',
    ceiling: ['#06040c', '#100a1e'],
    wall: ['#100a1e', '#1e1036', '#2a1650', '#381e66'],
    wallLine: ['#140a28', '#7a5ab8'],
    wallPattern: 'panels',
    wainscot: ['#c8c4dc', '#1e1036', '#2e1c4e'],
    floor: ['#120a20', '#1c1030', '#261640'],
    floorLine: '#5a2a7a',
    floorPattern: 'checker',
    tiles: ['#6a4a8a', '#4a2e6a', '#2a1a40'],
    mirror: ['#8a86a8', '#c8c4dc'],
    backlight: [PALETTE.pinkDark, PALETTE.pink, PALETTE.pinkDark],
    shelf: ['#c8c4dc', '#6a6688'],
    counter: { topLight: '#e8e6f2', top: '#c8c4dc', edge: '#0a0614', front: ['#2a1650', '#160c2c'], lines: ['#7a5ab8', '#0a0614'] },
    booth: ['#3a2a5a', '#1e1036', '#0a0614'],
    seat: ['#7a1e5a', '#a02e78', '#3a0e2a', '#a02e78', '#d85aa8', '#3a0e2a'],
    ledge: ['#3a2a5a', '#1e1036', '#0a0614'],
    truss: ['#3a2a5a', '#6a5a8a'],
    trim: ['#e8e6f2', '#a8a4c0', '#5a5670'],
    neon: { sign: PALETTE.pink, bar: PALETTE.violet },
    edge: PALETTE.pinkLight,
    beams: [PALETTE.pink, PALETTE.white, PALETTE.violet, PALETTE.cyan],
    lasers: [PALETTE.pink, PALETTE.cyan],
  },
];

// Saves from before decor styles keep the original look.
export const OLD_SAVE_DECOR: DecorId = 'neon';
// The style a new game starts on in the picker.
export const NEW_GAME_DECOR: DecorId = 'warehouse';

export const isDecorId = (value: unknown): value is DecorId => DECORS.some((d) => d.id === value);

export const decorById = (id: DecorId): Decor => {
  const decor = DECORS.find((d) => d.id === id) ?? DECORS.find((d) => d.id === OLD_SAVE_DECOR);
  if (!decor) throw new Error('No decor styles defined');
  return decor;
};
