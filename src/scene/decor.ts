// Pixel art: Copyright (c) 2026 Daragh Kan. All rights reserved.
// This file is artwork drawn in code. It is not covered by the AGPL-3.0 licence of the rest of
// the code; see TRADEMARKS.md.

// Club decor styles: the colours and patterns of the room. Decor is looks only; it never changes
// the numbers. Each style also sets how bought add-ons are drawn: neon, beams, lasers and trim.

import { PALETTE } from './sprites';

export type DecorId = 'warehouse' | 'bunker' | 'neon' | 'velvet' | 'tropical' | 'deco' | 'afterparty';

export type WallPattern = 'panels' | 'brick' | 'concrete' | 'drapes' | 'bamboo' | 'deco';
export type FloorPattern = 'boards' | 'concrete' | 'carpet' | 'decking' | 'checker' | 'gloss';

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
    ceiling: ['#090d20', '#090d20'],
    wall: ['#090d20', '#3b2420', '#3b2420', '#532d2b'],
    wallLine: ['#090d20', '#7a3418'],
    wallPattern: 'brick',
    wainscot: ['#685080', '#1d2b1f', '#31462e'],
    floor: ['#090d20', '#1d2b1f', '#31462e'],
    floorLine: '#090d20',
    floorPattern: 'concrete',
    tiles: ['#5a5560', '#31462e', '#1d2b1f'],
    mirror: ['#1d2b1f', '#31462e'],
    backlight: [PALETTE.amberDark, PALETTE.amber, PALETTE.amberDark],
    shelf: ['#9383a8', '#31462e'],
    counter: { topLight: '#a69eac', top: '#685080', edge: '#1d2b1f', front: ['#532d2b', '#3b2420'], lines: ['#614238', '#1d2b1f'] },
    booth: ['#5a5560', '#31462e', '#1d2b1f'],
    seat: ['#3b2420', '#7a3418', '#3b2420', '#7a3418', '#93604c', '#3b2420'],
    ledge: ['#7a3418', '#532d2b', '#3b2420'],
    truss: ['#614238', '#685080'],
    trim: ['#ffd6ea', '#a69eac', '#5a5560'],
    neon: { sign: PALETTE.amber, bar: PALETTE.white },
    edge: PALETTE.amber,
    beams: [PALETTE.amber, PALETTE.white, PALETTE.red, PALETTE.cyan],
    lasers: [PALETTE.red, PALETTE.amber],
  },
  {
    id: 'bunker',
    name: 'Bunker',
    blurb: 'Bare concrete, black steel and one red light.',
    ceiling: ['#090d20', '#090d20'],
    wall: ['#090d20', '#1d2b1f', '#1d2b1f', '#31462e'],
    wallLine: ['#090d20', '#5a5560'],
    wallPattern: 'concrete',
    wainscot: ['#5a5560', '#13152e', '#1d2b1f'],
    floor: ['#090d20', '#1d2b1f', '#1d2b1f'],
    floorLine: '#090d20',
    floorPattern: 'concrete',
    tiles: ['#31462e', '#1d2b1f', '#1d2b1f'],
    mirror: ['#13152e', '#1d2b1f'],
    backlight: ['#4a1a24', '#a8303a', '#4a1a24'],
    shelf: ['#5a5560', '#1d2b1f'],
    counter: { topLight: '#5a5560', top: '#5a5560', edge: '#090d20', front: ['#1d2b1f', '#090d20'], lines: ['#31462e', '#090d20'] },
    booth: ['#31462e', '#1d2b1f', '#090d20'],
    seat: ['#13152e', '#211c3e', '#090d20', '#211c3e', '#5a5560', '#090d20'],
    ledge: ['#5a5560', '#1d2b1f', '#090d20'],
    truss: ['#1d2b1f', '#5a5560'],
    trim: ['#a69eac', '#5a5560', '#31462e'],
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
    floorPattern: 'gloss',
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
    ceiling: ['#090d20', '#090d20'],
    wall: ['#090d20', '#090d20', '#4a1a24', '#4a1a24'],
    wallLine: ['#090d20', '#532d2b'],
    wallPattern: 'drapes',
    wainscot: ['#c38b3c', '#090d20', '#3b2420'],
    floor: ['#090d20', '#090d20', '#4a1a24'],
    floorLine: '#a96922',
    floorPattern: 'carpet',
    tiles: ['#614238', '#3b2420', '#1d2b1f'],
    mirror: ['#3b2420', '#532d2b'],
    backlight: [PALETTE.brassDark, PALETTE.gold, PALETTE.brassDark],
    shelf: ['#7a3418', '#090d20'],
    counter: { topLight: PALETTE.brass, top: '#7a3418', edge: '#090d20', front: ['#4a1a24', '#090d20'], lines: ['#4a1a24', '#090d20'] },
    booth: ['#3b2420', '#090d20', '#090d20'],
    seat: ['#4a1a24', '#a8303a', '#4a1a24', '#a8303a', '#e5484d', '#4a1a24'],
    ledge: ['#4a1a24', '#4a1a24', '#090d20'],
    truss: ['#3b2420', '#532d2b'],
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
    ceiling: ['#090d20', '#090d20'],
    wall: ['#090d20', '#1d2b1f', '#143947', '#143947'],
    wallLine: ['#13152e', '#216576'],
    wallPattern: 'bamboo',
    wainscot: ['#c98b66', '#614238', '#7c532e'],
    floor: ['#3b2420', '#3b2420', '#532d2b'],
    floorLine: '#090d20',
    floorPattern: 'decking',
    tiles: ['#7c532e', '#532d2b', '#3b2420'],
    mirror: ['#143947', '#143947'],
    backlight: [PALETTE.amberDark, PALETTE.amber, PALETTE.amberDark],
    shelf: ['#c98b66', '#7c532e'],
    counter: { topLight: '#f2bd8c', top: '#c98b66', edge: '#614238', front: ['#93604c', '#614238'], lines: ['#c38b3c', '#3b2420'] },
    booth: ['#93604c', '#614238', '#3b2420'],
    seat: ['#614238', '#93604c', '#3b2420', '#da6e67', '#f2bd8c', '#a8303a'],
    ledge: ['#93604c', '#614238', '#3b2420'],
    truss: ['#3b2420', '#7c532e'],
    trim: [PALETTE.gold, '#c98b66', '#7c532e'],
    neon: { sign: '#da6e67', bar: PALETTE.lime },
    edge: PALETTE.cyan,
    beams: [PALETTE.lime, PALETTE.cyan, '#da6e67', PALETTE.amber],
    lasers: [PALETTE.lime, PALETTE.cyan],
  },
  {
    id: 'deco',
    name: 'Art deco',
    blurb: 'Navy walls, gold sunbursts and a marble checkerboard.',
    ceiling: ['#090d20', '#090d20'],
    wall: ['#090d20', '#13152e', '#211c3e', '#16204f'],
    wallLine: ['#090d20', '#c38b3c'],
    wallPattern: 'deco',
    wainscot: [PALETTE.brass, '#090d20', '#13152e'],
    floor: ['#090d20', '#090d20', '#13152e'],
    floorLine: '#614238',
    floorPattern: 'checker',
    tiles: ['#5a5560', '#31462e', '#1d2b1f'],
    mirror: ['#16204f', '#2e2463'],
    backlight: [PALETTE.brassDark, PALETTE.gold, PALETTE.brassDark],
    shelf: [PALETTE.brass, PALETTE.brassDark],
    counter: { topLight: PALETTE.gold, top: PALETTE.brass, edge: '#090d20', front: ['#090d20', '#090d20'], lines: [PALETTE.brassDark, '#090d20'] },
    booth: ['#211c3e', '#090d20', '#090d20'],
    seat: ['#143947', '#216576', '#1d2b1f', '#216576', '#39818a', '#1d2b1f'],
    ledge: ['#211c3e', '#090d20', '#090d20'],
    truss: ['#211c3e', '#5a5560'],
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
    ceiling: ['#090d20', '#090d20'],
    wall: ['#090d20', '#13152e', '#16204f', '#2e2463'],
    wallLine: ['#090d20', '#81558e'],
    wallPattern: 'panels',
    wainscot: ['#c5bddb', '#13152e', '#34264f'],
    floor: ['#090d20', '#13152e', '#211c3e'],
    floorLine: '#4c3668',
    floorPattern: 'checker',
    tiles: ['#685080', '#4c3668', '#211c3e'],
    mirror: ['#9383a8', '#c5bddb'],
    backlight: [PALETTE.pinkDark, PALETTE.pink, PALETTE.pinkDark],
    shelf: ['#c5bddb', '#685080'],
    counter: { topLight: '#f6ebef', top: '#c5bddb', edge: '#090d20', front: ['#16204f', '#13152e'], lines: ['#81558e', '#090d20'] },
    booth: ['#34264f', '#13152e', '#090d20'],
    seat: ['#752750', '#b33272', '#4a1a24', '#b33272', '#fa4eaa', '#4a1a24'],
    ledge: ['#34264f', '#13152e', '#090d20'],
    truss: ['#34264f', '#685080'],
    trim: ['#f6ebef', '#a69eac', '#5a5560'],
    neon: { sign: PALETTE.pink, bar: PALETTE.violet },
    edge: PALETTE.pinkLight,
    beams: [PALETTE.pink, PALETTE.white, PALETTE.violet, PALETTE.cyan],
    lasers: [PALETTE.pink, PALETTE.cyan],
  },
];

// The room on the art bible's layout (195 x 176), per style. Every colour comes from a palette ramp,
// darkest first. wall: [back, pattern dark, pattern light]. panel: the panelling under the rail,
// [rail light, rail dark, face, inset, inset top]. floor: [face, joints, grain, grain dark].
// trim: brass or steel, [dark, base, light, bright]. seat: [back, back top, cushion, cushion top,
// seam]. bar: counter [top light, top, top line, front, inset, inset line].
export interface RoomColours {
  wall: readonly [string, string, string];
  panel: readonly [string, string, string, string, string];
  floor: readonly [string, string, string, string];
  trim: readonly [string, string, string, string];
  seat: readonly [string, string, string, string, string];
  bar: readonly [string, string, string, string, string, string];
}

export const ROOM_COLOURS: Readonly<Record<DecorId, RoomColours>> = {
  warehouse: {
    wall: ['#532d2b', '#3b2420', '#804530'],
    panel: ['#a69eac', '#5a5560', '#34264f', '#211c3e', '#4c3668'],
    floor: ['#5a5560', '#34264f', '#a69eac', '#4c3668'],
    trim: ['#34264f', '#5a5560', '#a69eac', '#e6dcbc'],
    seat: ['#3b2420', '#804530', '#7a3418', '#bf7545', '#3b2420'],
    bar: ['#a69eac', '#5a5560', '#34264f', '#532d2b', '#3b2420', '#614238'],
  },
  bunker: {
    wall: ['#34264f', '#211c3e', '#4c3668'],
    panel: ['#5a5560', '#211c3e', '#13152e', '#090d20', '#34264f'],
    floor: ['#211c3e', '#13152e', '#34264f', '#090d20'],
    trim: ['#4a1a24', '#a8303a', '#e5484d', '#ff8f7a'],
    seat: ['#13152e', '#34264f', '#211c3e', '#4c3668', '#090d20'],
    bar: ['#685080', '#34264f', '#13152e', '#211c3e', '#13152e', '#34264f'],
  },
  neon: {
    wall: ['#13152e', '#211c3e', '#34264f'],
    panel: ['#685080', '#34264f', '#211c3e', '#13152e', '#4c3668'],
    floor: ['#13152e', '#090d20', '#752750', '#216576'],
    trim: ['#216576', '#34afbd', '#70f1e3', '#c8fff6'],
    seat: ['#431c45', '#752750', '#b33272', '#ff9bce', '#752750'],
    bar: ['#70f1e3', '#34264f', '#34afbd', '#211c3e', '#13152e', '#4c3668'],
  },
  velvet: {
    wall: ['#4a1a24', '#431c45', '#a8303a'],
    panel: ['#ffd16d', '#a96922', '#3b2420', '#4a1a24', '#532d2b'],
    floor: ['#a8303a', '#4a1a24', '#e5484d', '#752750'],
    trim: ['#7c532e', '#c38b3c', '#edb42e', '#ffe681'],
    seat: ['#4a1a24', '#a8303a', '#a8303a', '#ff8f7a', '#4a1a24'],
    bar: ['#ffe681', '#c38b3c', '#edb42e', '#3b2420', '#4a1a24', '#532d2b'],
  },
  tropical: {
    wall: ['#62813b', '#31462e', '#8fbf3f'],
    panel: ['#ffd16d', '#a96922', '#c38b3c', '#7c532e', '#edb42e'],
    floor: ['#c38b3c', '#7c532e', '#edb42e', '#a96922'],
    trim: ['#7c532e', '#a96922', '#c38b3c', '#ffd16d'],
    seat: ['#7a3418', '#e8803a', '#da6e67', '#ff8f7a', '#a8303a'],
    bar: ['#ffd16d', '#c38b3c', '#a96922', '#804530', '#532d2b', '#614238'],
  },
  deco: {
    wall: ['#16204f', '#13152e', '#2a4cb0'],
    panel: ['#ffd16d', '#a96922', '#16204f', '#13152e', '#2a4cb0'],
    floor: ['#c5bddb', '#9383a8', '#f6ebef', '#9383a8'],
    trim: ['#7c532e', '#c38b3c', '#edb42e', '#ffe681'],
    seat: ['#16204f', '#2a4cb0', '#2a4cb0', '#4f86f7', '#16204f'],
    bar: ['#e6dcbc', '#a69eac', '#c5bddb', '#16204f', '#13152e', '#2a4cb0'],
  },
  afterparty: {
    wall: ['#2e2463', '#211c3e', '#8d66e8'],
    panel: ['#c5bddb', '#685080', '#431c45', '#2e2463', '#752750'],
    floor: ['#431c45', '#752750', '#752750', '#752750'],
    trim: ['#685080', '#9383a8', '#c5bddb', '#f6ebef'],
    seat: ['#431c45', '#752750', '#b33272', '#ff9bce', '#431c45'],
    bar: ['#f6ebef', '#9383a8', '#c5bddb', '#2e2463', '#211c3e', '#5140a0'],
  },
};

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
