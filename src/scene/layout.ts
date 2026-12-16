// Pixel art: Copyright (c) 2026 Daragh Kan. All rights reserved.
// This file is artwork drawn in code. It is not covered by the AGPL-3.0 licence of the rest of
// the code; see TRADEMARKS.md.

// Where things sit in the club scene, on the art bible's layout: 195 x 176, a short back wall seen
// from a high camera, the DJ on a riser at the back, a tiled dance floor in the middle, the bar on
// the left, a booth on the right, and the rope and rug at the front where the queue comes in.
// People stand on their feet: every y below is the row their feet touch.

export const SCENE_WIDTH = 195;
export const SCENE_HEIGHT = 176;

export interface Spot {
  x: number;
  y: number;
}

export const ROOM = {
  wallTop: 3,
  rail: 27,
  wallBottom: 40,
  sign: { top: 4, bottom: 15 },
  shelfYs: [12, 22],
  shelfLeft: 4,
  shelfRight: 44,
  posterXs: [152, 168],
  clock: { x: 184, y: 8 },
  riser: { left: 66, right: 128, top: 43, bottom: 60 },
  decks: { left: 78, right: 116, top: 44, bottom: 58 },
  speakerXs: [54, 130],
  speakerTop: 30,
  speakerBottom: 56,
  ledWall: { left: 68, right: 126, top: 18, bottom: 39 },
  plantXs: [48, 141],
  // Dance floor: 7 x 5 bevelled tiles.
  tiles: { x: 52, y: 66, w: 13, h: 9, cols: 7, rows: 5 },
  bar: { left: 0, right: 46, top: 44, bottom: 62 },
  stoolXs: [8, 22, 36],
  booth: { left: 150, right: 194, top: 86, bottom: 108 },
  rope: { postXs: [36, 84, 132], top: 133, bottom: 149 },
  rug: { left: 40, right: 154, top: 150 },
  lampXs: [20, 66, 128, 174],
  extraLampXs: [44, 150],
  pendantXs: [36, 158],
} as const;

// Depth: a piece of furniture is drawn after everyone whose feet are above its line, so people
// behind the bar, the decks, the booth table and the rope are covered by them.
export const DEPTH = {
  decks: 53,
  bar: 52,
  booth: 108,
  rope: 150,
} as const;

export const DJ: Spot = { x: 97, y: 52 };
export const BARTENDER_XS = [22, 22] as const;
export const BARTENDERS_TWO_XS = [12, 34] as const;
export const BARTENDER_Y = 50;

// Dancer spots, filled from the middle out. The room shows a sample of the crowd, not every head:
// at most about a dozen people, spread over the floor, the bar and the edges, with heads on the
// same row at least 4 px apart (people are 20 px wide, so 24 px between feet).
export const DANCE_SPOTS: readonly Spot[] = [
  { x: 97, y: 84 },
  { x: 84, y: 104 },
  { x: 121, y: 84 },
  { x: 108, y: 104 },
  { x: 73, y: 84 },
  { x: 36, y: 76 },
  { x: 132, y: 104 },
  { x: 60, y: 104 },
];
// Extra spots opened by each dance floor level. Level 2 spots stand on the podiums.
export const FLOOR_SPOTS: readonly (readonly Spot[])[] = [
  [
    { x: 10, y: 76 },
    { x: 146, y: 122 },
  ],
  [
    { x: 30, y: 100 },
    { x: 166, y: 74 },
  ],
  [{ x: 50, y: 124 }],
];
export const PODIUMS: readonly Spot[] = [
  { x: 30, y: 100 },
  { x: 166, y: 74 },
];

// The door is off the bottom edge, past the rug: guests come in up the right of the rope.
export const ENTRY: Spot = { x: 146, y: 194 };
export const INSIDE: Spot = { x: 146, y: 128 };

// Behind the rope, the queue, front of the line first. Promoters keep the longer line.
export const QUEUE_SPOTS: readonly Spot[] = [
  { x: 116, y: 170 },
  { x: 92, y: 172 },
  { x: 68, y: 170 },
  { x: 104, y: 188 },
  { x: 80, y: 190 },
  { x: 56, y: 188 },
];
export const QUEUE_BASE = 3;
// Each ex-bouncer on the crew at the door moves the queue this far right.
export const QUEUE_SHIFT = 8;

export const DOOR = {
  bouncer: { x: 156, y: 156 },
  bouncer2: { x: 176, y: 150 },
  host: { x: 134, y: 168 },
  police: { x: 142, y: 146 },
  // Promoters: a lit awning over the way in.
  awning: { left: 136, right: 194, y: 166 },
  scanner: { x: 124, y: 152 },
  camera: { x: 186, y: 18 },
  crew: [
    { x: 44, y: 164 },
    { x: 28, y: 170 },
  ],
} as const;

// The owner at the front left, and up to three crew.
export const PLAYER_SPOT: Spot = { x: 26, y: 134 };
export const CREW_SPOTS: readonly (Spot & { flip: boolean })[] = [
  { x: 172, y: 136, flip: true },
  { x: 12, y: 110, flip: false },
  { x: 152, y: 124, flip: true },
];

export const VIP_GUESTS: readonly Spot[] = [
  { x: 166, y: 104 },
  { x: 184, y: 104 },
];
export const SECURITY: Spot = { x: 186, y: 130 };
export const MIRROR_BALL: Spot = { x: 97, y: 62 };
export const FIGHT: Spot = { x: 97, y: 96 };
export const MASCOT: Spot = { x: 36, y: 86 };
export const COOLER: Spot = { x: 2, y: 76 };
export const AIRCON_SPOTS: readonly Spot[] = [
  { x: 28, y: 30 },
  { x: 166, y: 30 },
];
export const FOOD_TRUCK = { x: 0, y: 150 } as const;

// Between nights the cleaner sweeps a slow lap of the dance floor.
export const CLEANER_ROUTE: readonly Spot[] = [
  { x: 62, y: 96 },
  { x: 132, y: 96 },
  { x: 132, y: 118 },
  { x: 62, y: 118 },
];
export const CLEANER_STILL: Spot = { x: 104, y: 110 };

// The part of the scene the decor picker shows: the whole room above the rope.
export const ROOM_VIEW = { top: 0, height: 150 } as const;

export const MAX_DANCERS = DANCE_SPOTS.length;
export const MAX_QUEUE = QUEUE_SPOTS.length;
