import { place, repeat } from './notation';
import type { Layer, Style } from './types';
import { BELL, HAT, KEYS, KICK, OPEN_HAT, PAD, RIM, ROUND_BASS, SHAKER, SNARE, THIN_LEAD } from './voices';

// C minor, two bars a chord: Cm9, Abmaj7, Fm9, then G7sus to G7.
const CHORDS = ['C3+Eb3+G3+Bb3+D4', 'Ab2+C3+Eb3+G3', 'F3+Ab3+C4+Eb4', 'G2+C3+D3+F3'] as const;
const LAST_CHORD = 'G2+B2+D3+F3';
const ROOTS = ['C2', 'C2', 'Ab1', 'Ab1', 'F1', 'F1', 'G1', 'G1'] as const;
const perBar = (make: (root: string, chord: string, index: number) => string): string[] =>
  ROOTS.map((root, i) => make(root, i === 7 ? LAST_CHORD : (CHORDS[Math.floor(i / 2)] ?? LAST_CHORD), i));

const kick: Layer = { name: 'kick', voice: KICK, from: 0, bars: ['X.....x...x.....', 'X.....x..x..x...'] };
const snare: Layer = { name: 'snare', voice: SNARE, from: 0, bars: ['....X.......X...', '....X.......X..o'] };
const hats: Layer = { name: 'hats', voice: HAT, from: 0.2, bars: ['x.x.x.x.x.x.x.x.', 'x.x.x.x.x.x.x.xo'] };
const openHat: Layer = { name: 'open hat', voice: OPEN_HAT, from: 0.5, bars: ['..............x.'] };
const shaker: Layer = { name: 'shaker', voice: SHAKER, from: 0.6, bars: ['.o.o.o.o.o.o.o.o'] };
const rim: Layer = { name: 'rim', voice: RIM, from: 0.45, bars: ['...x......x..x..'] };

const bassA: Layer = {
  name: 'bass',
  voice: ROUND_BASS,
  from: 0,
  bars: perBar((root, _, i) => (i % 2 === 0 ? place('x-----x-..x-....', [root]) : place('x-----x--x--x-..', [root]))),
};

const bassB: Layer = {
  name: 'bass',
  voice: ROUND_BASS,
  from: 0,
  bars: perBar((root, _, i) => {
    const up = root.replace(/(\d)$/, (d) => String(Number(d) + 1));
    return i % 2 === 0 ? place('x-----x-..x-..x-', [root, root, up, root]) : place('x-----x--x--x-..', [root]);
  }),
};

const keys: Layer = {
  name: 'keys',
  voice: KEYS,
  from: 0.3,
  bars: perBar((_, chord, i) => (i % 2 === 0 ? place('x-----x-.x------', [chord]) : place('..x-------x-----', [chord]))),
};

const pads: Layer = {
  name: 'pads',
  voice: PAD,
  from: 0.35,
  bars: perBar((_, chord) => place('x---------------', [chord])),
};

const hook: Layer = {
  name: 'lead',
  voice: THIN_LEAD,
  from: 0.65,
  bars: [
    place('..x.x.x-....x-..', ['G4', 'Bb4', 'C5', 'Eb5']),
    place('x-----..........', ['D5']),
    place('..x.x.x-....x-..', ['G4', 'Bb4', 'C5', 'Eb5']),
    place('x---x-x---......', ['G5', 'F5', 'Eb5']),
    place('..x.x.x-....x-..', ['Ab4', 'C5', 'Eb5', 'G5']),
    place('x-----..........', ['F5']),
    place('..x.x.x-....x-..', ['D5', 'C5', 'Bb4', 'C5']),
    place('x---x---x-------', ['B4', 'D5', 'G4']),
  ],
};

const bells: Layer = {
  name: 'bells',
  voice: BELL,
  from: 0.7,
  bars: repeat(
    4,
    place('x.....x.....x...', ['G5', 'Eb5', 'C5']),
    place('..........x...x.', ['D5', 'Bb4']),
  ),
};

export const HIPHOP: Style = {
  id: 'hiphop',
  name: 'Hip hop',
  bpm: 90,
  swing: 0.22,
  bars: 8,
  variations: [
    { name: 'Keys', layers: [kick, snare, hats, openHat, rim, bassA, keys, hook] },
    { name: 'Pads', layers: [kick, snare, hats, shaker, bassB, pads, bells] },
    { name: 'Everything', layers: [kick, snare, hats, openHat, shaker, rim, bassB, keys, hook, bells] },
  ],
  order: [0, 1, 2, 1, 0, 2],
};
