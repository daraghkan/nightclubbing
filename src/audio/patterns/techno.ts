import { place, repeat } from './notation';
import type { Layer, Style } from './types';
import { BELL, CLAP, FM_BASS, HAT, KICK, OPEN_HAT, PAD, RIM, SHAKER, STAB, THIN_LEAD, TOM } from './voices';

// E minor, mostly one chord, with a lift to G in bar 4 and C to D in bars 7 and 8.
const ROOTS = ['E2', 'E2', 'E2', 'G2', 'E2', 'E2', 'C2', 'D2'] as const;
const forRoots = (make: (root: string, index: number) => string): string[] => ROOTS.map((r, i) => make(r, i));

const kick: Layer = { name: 'kick', voice: KICK, from: 0, bars: ['X...x...x...x...'] };
const ride: Layer = { name: 'hats', voice: HAT, from: 0.2, bars: ['..x...x...x...x.'] };
const clap: Layer = { name: 'clap', voice: CLAP, from: 0.35, bars: ['....x.......x...'] };
const sixteenths: Layer = { name: '16th hats', voice: SHAKER, from: 0.55, bars: ['xoxoxoxoxoxoxoxx'] };
const openHat: Layer = { name: 'open hat', voice: OPEN_HAT, from: 0.5, bars: ['..x...x...x...x.'] };
const rim: Layer = { name: 'rim', voice: RIM, from: 0.55, bars: ['.x..x..x..x..x..', '.x..x..x..x.x.x.'] };
const toms: Layer = {
  name: 'toms',
  voice: TOM,
  from: 0.45,
  bars: [...repeat(3, '.......x......x.'), '.......x...x.x.x'],
};

const rolling: Layer = {
  name: 'bass',
  voice: FM_BASS,
  from: 0,
  bars: forRoots((r) => place('.xxx.xxx.xxx.xxx', [r])),
};

const gallop: Layer = {
  name: 'bass',
  voice: FM_BASS,
  from: 0,
  bars: forRoots((r, i) => (i % 2 === 0 ? place('.x.x.xx..x.x.xx.', [r]) : place('.x.x.xx..x.xx.x.', [r]))),
};

// A six-note figure on dotted eighths, so it drifts against the four-to-the-floor kick.
const hypno: Layer = {
  name: 'lead',
  voice: THIN_LEAD,
  from: 0.65,
  bars: repeat(
    2,
    place('x..x..x..x..x..x', ['B4', 'E5', 'D5', 'B4', 'G4', 'D5']),
    place('..x..x..x..x..x.', ['B4', 'E5', 'D5', 'B4', 'G4']),
    place('.x..x..x..x..x..', ['B4', 'G4', 'D5', 'E5', 'B4']),
    place('x..x..x..x..x...', ['F#5', 'E5', 'D5', 'B4', 'A4']),
  ),
};

const stabs: Layer = {
  name: 'stabs',
  voice: STAB,
  from: 0.4,
  bars: forRoots((_, i) => {
    const chord = i === 3 ? 'G3+D4+F#4' : i === 6 ? 'C4+G4+B4' : i === 7 ? 'D4+A4+C5' : 'E3+B3+D4';
    return place('x.....x.....x...', [chord]);
  }),
};

const drone: Layer = {
  name: 'pad',
  voice: PAD,
  from: 0.3,
  bars: forRoots((_, i) => place('x---------------', [i >= 6 ? 'C4+G4+B4' : 'E4+B4+D5'])),
};

const bells: Layer = {
  name: 'bells',
  voice: BELL,
  from: 0.75,
  bars: repeat(
    2,
    place('x.....x.....x...', ['E6', 'B5', 'G5']),
    place('......x.....x...', ['D6', 'B5']),
    place('x.....x.....x...', ['E6', 'B5', 'F#5']),
    place('................', ['.']),
  ),
};

export const TECHNO: Style = {
  id: 'techno',
  name: 'Techno',
  bpm: 132,
  swing: 0,
  bars: 8,
  variations: [
    { name: 'Roller', layers: [kick, ride, clap, sixteenths, rolling, drone, hypno, rim] },
    { name: 'Stabs', layers: [kick, ride, clap, openHat, gallop, stabs, bells, toms] },
    { name: 'Peak', layers: [kick, ride, clap, sixteenths, openHat, rolling, stabs, hypno, toms] },
  ],
  order: [0, 1, 0, 2, 1, 2],
};
