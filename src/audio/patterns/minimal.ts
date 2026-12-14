import { place, repeat } from './notation';
import type { Layer, Style } from './types';
import { BELL, FM_BASS, HAT, KICK, OPEN_HAT, PAD, RIM, SHAKER, THIN_LEAD, TOM } from './voices';

// D minor, one chord for a long time: the groove moves, the harmony barely does.
const ROOTS = ['D2', 'D2', 'D2', 'D2', 'D2', 'D2', 'F2', 'C2'] as const;
const forRoots = (make: (root: string, index: number) => string): string[] => ROOTS.map((r, i) => make(r, i));

const kick: Layer = { name: 'kick', voice: KICK, from: 0, bars: ['x...x...x...x...'] };
const rim: Layer = { name: 'rim', voice: RIM, from: 0.12, bars: ['...x.....x....x.', '...x..x..x......'] };
const shaker: Layer = { name: 'shaker', voice: SHAKER, from: 0.3, bars: ['.ox..ox..ox..oxo'] };
const hats: Layer = { name: 'hats', voice: HAT, from: 0.5, bars: ['..x...x...x...x.'] };
const openHat: Layer = { name: 'open hat', voice: OPEN_HAT, from: 0.7, bars: ['..............x.'] };
const toms: Layer = {
  name: 'toms',
  voice: TOM,
  from: 0.55,
  bars: [...repeat(3, '................'), '..........x..x..'],
};

// A short, rubbery bass that leaves most of the bar empty.
const bassA: Layer = {
  name: 'bass',
  voice: FM_BASS,
  from: 0,
  bars: forRoots((r) => place('..x.....x.x.....', [r])),
};

const bassB: Layer = {
  name: 'bass',
  voice: FM_BASS,
  from: 0,
  bars: forRoots((r, i) => (i % 2 === 0 ? place('..x..x....x..x..', [r]) : place('..x.......xx....', [r]))),
};

// One note that keeps changing place: the minimal "bleep".
const bleep: Layer = {
  name: 'bleep',
  voice: THIN_LEAD,
  from: 0.4,
  bars: [
    place('.....x..........', ['A4']),
    place('.......x........', ['A4']),
    place('.....x.....x....', ['A4', 'C5']),
    place('...........x....', ['F4']),
  ],
};

const drone: Layer = {
  name: 'pad',
  voice: PAD,
  from: 0.35,
  bars: forRoots((_, i) => place('x---------------', [i === 6 ? 'F3+A3+C4' : i === 7 ? 'C3+E3+G3' : 'D3+F3+A3'])),
};

const bells: Layer = {
  name: 'bells',
  voice: BELL,
  from: 0.8,
  bars: repeat(
    2,
    place('x.........x.....', ['D6', 'A5']),
    place('................', ['.']),
    place('......x.........', ['F5']),
    place('................', ['.']),
  ),
};

export const MINIMAL: Style = {
  id: 'minimal',
  name: 'Minimal',
  bpm: 124,
  swing: 0.12,
  bars: 8,
  variations: [
    { name: 'Clicks', layers: [kick, rim, shaker, bassA, bleep] },
    { name: 'Drift', layers: [kick, rim, shaker, hats, bassB, drone, toms] },
    { name: 'Glint', layers: [kick, rim, shaker, hats, openHat, bassA, bleep, drone, bells] },
  ],
  order: [0, 1, 0, 2, 1, 2],
};
