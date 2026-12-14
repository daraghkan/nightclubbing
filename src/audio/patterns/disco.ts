import { place, repeat, transpose } from './notation';
import type { Layer, Style } from './types';
import { ARP, CLAP, HAT, KICK, LEAD, OPEN_HAT, PAD, ROUND_BASS, SHAKER, SNARE, STAB, TOM } from './voices';

// D major turnaround, one chord a bar: Em7, A7, Dmaj7, Bm7, Em7, A7, F#m7, Bm7.
const CHORDS = [
  'E3+G3+B3+D4',
  'E3+G3+A3+C#4',
  'D3+F#3+A3+C#4',
  'D3+F#3+A3+B3',
  'E3+G3+B3+D4',
  'E3+G3+A3+C#4',
  'E3+F#3+A3+C#4',
  'D3+F#3+A3+B3',
] as const;
const ROOTS = ['E2', 'A1', 'D2', 'B1', 'E2', 'A1', 'F#1', 'B1'] as const;
const OCTAVE_UP = ['E3', 'A2', 'D3', 'B2', 'E3', 'A2', 'F#2', 'B2'] as const;

const perBar = (make: (chord: string, lo: string, hi: string, index: number) => string): string[] =>
  CHORDS.map((chord, i) => make(chord, ROOTS[i] ?? 'E2', OCTAVE_UP[i] ?? 'E3', i));

const kick: Layer = { name: 'kick', voice: KICK, from: 0, bars: ['X...x...x...x...'] };
const snare: Layer = { name: 'snare', voice: SNARE, from: 0.1, bars: ['....x.......x...'] };
const clap: Layer = { name: 'clap', voice: CLAP, from: 0.45, bars: ['....x.......x...'] };
const openHat: Layer = { name: 'open hat', voice: OPEN_HAT, from: 0.2, bars: ['..x...x...x...x.'] };
const hats: Layer = { name: 'hats', voice: HAT, from: 0.5, bars: ['xo.oxo.oxo.oxo.o'] };
const shaker: Layer = { name: 'shaker', voice: SHAKER, from: 0.6, bars: ['oxoxoxoxoxoxoxox'] };
const tomFill: Layer = {
  name: 'tom fill',
  voice: TOM,
  from: 0.35,
  bars: [...repeat(7, '................'), '........x.x.xx.x'],
};

const octaveBass: Layer = {
  name: 'bass',
  voice: ROUND_BASS,
  from: 0,
  bars: perBar((_, lo, hi, i) =>
    i % 2 === 0 ? place('x.x.x.x.x.x.x.x.', [lo, hi]) : place('x.x.x.x.x.xxx.x.', [lo, hi, lo, hi, lo, hi, lo, hi, lo]),
  ),
};

const walkingBass: Layer = {
  name: 'bass',
  voice: ROUND_BASS,
  from: 0,
  bars: perBar((_, lo, hi) => place('x.xxx.x.x.xxx.xx', [lo, hi, lo, hi, lo, hi, hi, lo, hi, lo, hi])),
};

const guitar: Layer = {
  name: 'chops',
  voice: STAB,
  from: 0.3,
  bars: perBar((chord) => place('..x...x...x...x.', [chord])),
};

const strings: Layer = {
  name: 'strings',
  voice: PAD,
  from: 0.35,
  bars: perBar((chord) => place('x-------x-------', [chord])),
};

const sparkle: Layer = {
  name: 'arp',
  voice: ARP,
  from: 0.75,
  bars: perBar((chord) => place('x-x-x-x-x-x-x-x-', [transpose(chord, 12)])),
};

const melody: Layer = {
  name: 'lead',
  voice: LEAD,
  from: 0.65,
  bars: [
    place('x.x.x.....x.x...', ['B4', 'D5', 'E5', 'D5', 'B4']),
    place('x-x-x.......x.x.', ['C#5', 'E5', 'G5', 'E5', 'C#5']),
    place('x---..x.x.x-....', ['F#5', 'E5', 'D5', 'A4']),
    place('x.x.x---........', ['B4', 'D5', 'F#5']),
    place('x.x.x.....x.x...', ['G5', 'F#5', 'E5', 'D5', 'E5']),
    place('x-x-x.......x.x.', ['C#5', 'A4', 'G4', 'A4', 'C#5']),
    place('x.x.x.x.x---....', ['A4', 'C#5', 'E5', 'F#5', 'E5']),
    place('x---x.x.x---....', ['D5', 'C#5', 'B4', 'F#4']),
  ],
};

const answer: Layer = {
  name: 'lead',
  voice: LEAD,
  from: 0.65,
  bars: [
    place('........x.x.x.x.', ['E5', 'G5', 'B5', 'G5']),
    place('x---............', ['A5']),
    place('........x.x.x.x.', ['F#5', 'A5', 'C#6', 'A5']),
    place('x---............', ['B5']),
    place('........x.x.x.x.', ['G5', 'B5', 'D6', 'B5']),
    place('x---x-x-........', ['C#6', 'B5', 'A5']),
    place('........x.x.x.x.', ['F#5', 'E5', 'C#5', 'E5']),
    place('x-------x.x.x...', ['F#5', 'E5', 'D5', 'B4']),
  ],
};

export const DISCO: Style = {
  id: 'disco',
  name: 'Disco',
  bpm: 118,
  swing: 0.06,
  bars: 8,
  variations: [
    { name: 'Groove', layers: [kick, snare, clap, openHat, hats, octaveBass, guitar, melody, tomFill] },
    { name: 'Strings', layers: [kick, snare, clap, openHat, hats, shaker, walkingBass, strings, answer, sparkle] },
    { name: 'Full band', layers: [kick, snare, clap, openHat, hats, shaker, octaveBass, guitar, strings, melody, tomFill] },
  ],
  order: [0, 1, 2, 0, 1, 2],
};
