import { place, repeat } from './notation';
import type { Layer, Style } from './types';
import { ARP, CLAP, HAT, KEYS, KICK, LEAD, OPEN_HAT, PAD, RIM, ROUND_BASS, SNARE, STAB } from './voices';

// A minor, two bars per chord: Am7, Fmaj7, Dm7, Em7.
const CHORDS = ['A3+C4+E4+G4', 'F3+A3+C4+E4', 'D3+F3+A3+C4', 'E3+G3+B3+D4'] as const;
const ROOTS = [
  ['A1', 'A2'],
  ['F1', 'F2'],
  ['D2', 'D3'],
  ['E2', 'E3'],
] as const;

const perChord = (make: (chord: string, lo: string, hi: string, index: number) => readonly string[]): string[] =>
  CHORDS.flatMap((chord, i) => make(chord, ROOTS[i]?.[0] ?? 'A1', ROOTS[i]?.[1] ?? 'A2', i));

const kick: Layer = { name: 'kick', voice: KICK, from: 0, bars: ['X...x...x...x...'] };
const clap: Layer = { name: 'clap', voice: CLAP, from: 0.12, bars: ['....x.......x...'] };
const openHat: Layer = { name: 'open hat', voice: OPEN_HAT, from: 0.25, bars: ['..x...x...x...x.'] };
const hats: Layer = { name: 'hats', voice: HAT, from: 0.55, bars: ['o.o.o.oxo.o.o.oo'] };

const bassA: Layer = {
  name: 'bass',
  voice: ROUND_BASS,
  from: 0,
  bars: perChord((_, lo, hi) => [
    place('..x-..x-..x-.xx.', [lo, lo, hi, lo, hi]),
    place('..x-..x-..x-x.x.', [lo, lo, hi, hi, lo]),
  ]),
};

const bassB: Layer = {
  name: 'bass',
  voice: ROUND_BASS,
  from: 0,
  bars: perChord((_, lo, hi) => [
    place('x..x..x.x..x..x.', [lo, hi, lo, hi, lo, hi, lo]),
    place('x..x..x.x..x.xx.', [lo, hi, lo, hi, lo, hi, hi, lo]),
  ]),
};

const stabs: Layer = {
  name: 'stabs',
  voice: STAB,
  from: 0.4,
  bars: perChord((chord) => [place('...x..x-...x..x.', [chord]), place('...x..x-.x....x.', [chord])]),
};

const pads: Layer = {
  name: 'pads',
  voice: PAD,
  from: 0.4,
  bars: perChord((chord) => repeat(2, place('x---------------', [chord]))),
};

const leadA: Layer = {
  name: 'lead',
  voice: LEAD,
  from: 0.7,
  bars: [
    place('x.x...x.x.x-....', ['E5', 'C5', 'A4', 'C5', 'D5']),
    place('x-..x.x-x-......', ['E5', 'G5', 'E5', 'D5']),
    place('x.x...x.x.x-....', ['C5', 'A4', 'F4', 'A4', 'C5']),
    place('x-..x.x-x-......', ['E5', 'C5', 'A4', 'G4']),
    place('x.x...x.x.x-....', ['D5', 'F5', 'A5', 'F5', 'E5']),
    place('x-..x.x-x-......', ['D5', 'C5', 'A4', 'C5']),
    place('x.x...x.x.x-....', ['B4', 'D5', 'E5', 'G5', 'E5']),
    place('x---x.x.x-x-x---', ['D5', 'E5', 'D5', 'B4', 'G4', 'B4']),
  ],
};

const leadC: Layer = {
  name: 'lead',
  voice: LEAD,
  from: 0.7,
  bars: [
    place('........x.x.x---', ['A5', 'G5', 'E5']),
    place('x-x-x-..........', ['G5', 'E5', 'C5']),
    place('........x.x.x---', ['A5', 'G5', 'F5']),
    place('x-x-x-..........', ['E5', 'C5', 'A4']),
    place('........x.x.x---', ['F5', 'E5', 'D5']),
    place('x-x-x-..........', ['C5', 'D5', 'A4']),
    place('........x.x.x---', ['G5', 'E5', 'B4']),
    place('x-x-x-x-x-x-x---', ['D5', 'E5', 'G5', 'A5', 'G5', 'E5', 'D5']),
  ],
};

const arp: Layer = {
  name: 'arp',
  voice: ARP,
  from: 0.7,
  bars: perChord((chord) => [place('x-x-x-x-x-x-x-x-', [chord]), place('x-x-x-x-x-x-x.x.', [chord])]),
};

const keysB: Layer = {
  name: 'keys',
  voice: KEYS,
  from: 0.4,
  bars: perChord((chord) => [place('x-----x-..x-....', [chord]), place('..x-....x-----..', [chord])]),
};

const rim: Layer = { name: 'rim', voice: RIM, from: 0.55, bars: ['...x..x....x.x..'] };
const fill: Layer = {
  name: 'fill',
  voice: SNARE,
  from: 0.3,
  bars: [...repeat(7, '................'), '........x.x.xxxx'],
};

export const HOUSE: Style = {
  id: 'house',
  name: 'House',
  bpm: 124,
  swing: 0.08,
  bars: 8,
  variations: [
    { name: 'Stabs', layers: [kick, clap, openHat, hats, bassA, stabs, leadA, fill] },
    { name: 'Pads and arp', layers: [kick, clap, openHat, hats, bassB, pads, arp, rim] },
    { name: 'Keys', layers: [kick, clap, openHat, hats, bassA, keysB, leadC, rim, fill] },
  ],
  order: [0, 1, 0, 2, 1, 2],
};
