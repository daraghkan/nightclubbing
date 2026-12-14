import { place, repeat } from './notation';
import type { Layer, Style } from './types';
import { ARP, HAT, KICK, PAD, PULSE_BASS, FM_BASS, RIM, SHAKER, SNARE, THIN_LEAD, TOM, OPEN_HAT } from './voices';

// F minor, two bars a chord: Fm9, Dbmaj7, Abmaj7, then Eb to C7 back home.
const CHORDS = ['F3+Ab3+C4+Eb4', 'Db3+F3+Ab3+C4', 'Ab3+C4+Eb4+G4', 'Eb3+G3+Bb3+Db4'] as const;
const LAST_CHORD = 'C3+E3+G3+Bb3';
const ROOTS = ['F2', 'F2', 'Db2', 'Db2', 'Ab2', 'Ab2', 'Eb2', 'C2'] as const;
const perBar = (make: (root: string, chord: string, index: number) => string): string[] =>
  ROOTS.map((root, i) => make(root, i === 7 ? LAST_CHORD : (CHORDS[Math.floor(i / 2)] ?? LAST_CHORD), i));

const kick: Layer = { name: 'kick', voice: KICK, from: 0, bars: ['X.........x.....', 'X.........x..x..'] };
const snare: Layer = { name: 'snare', voice: SNARE, from: 0, bars: ['....X.......X...'] };
const ghosts: Layer = { name: 'ghost snares', voice: SNARE, from: 0.5, bars: ['.......o.o....o.', '.o.....o......oo'] };
const hats: Layer = { name: 'hats', voice: HAT, from: 0.25, bars: ['x.x.x.x.x.x.x.x.'] };
const shaker: Layer = { name: 'shaker', voice: SHAKER, from: 0.6, bars: ['.o.o.o.o.o.o.o.o'] };
const openHat: Layer = { name: 'open hat', voice: OPEN_HAT, from: 0.45, bars: ['......x.......x.'] };
const rim: Layer = { name: 'rim', voice: RIM, from: 0.55, bars: ['..x.....x..x....'] };
const fill: Layer = {
  name: 'fill',
  voice: TOM,
  from: 0.4,
  bars: [...repeat(7, '................'), '........x.xxx.xx'],
};

const subBass: Layer = {
  name: 'bass',
  voice: PULSE_BASS,
  from: 0,
  bars: perBar((root, _, i) => (i % 2 === 0 ? place('x---------x-----', [root]) : place('x-------x---x---', [root]))),
};

const roller: Layer = {
  name: 'bass',
  voice: FM_BASS,
  from: 0,
  bars: perBar((root, _, i) => {
    const up = root.replace('2', '3');
    return i % 2 === 0 ? place('x.xx..x...x.x.x.', [root, root, up, root]) : place('x.x...xx..x...x.', [root, up, root, root, up]);
  }),
};

const pads: Layer = {
  name: 'pads',
  voice: PAD,
  from: 0.35,
  bars: perBar((_, chord) => place('x---------------', [chord])),
};

const arp: Layer = {
  name: 'arp',
  voice: ARP,
  from: 0.7,
  bars: perBar((_, chord) => place('x-..x-..x-..x-x-', [chord])),
};

const lead: Layer = {
  name: 'lead',
  voice: THIN_LEAD,
  from: 0.65,
  bars: [
    place('x-----..x-...x--', ['C6', 'Ab5', 'G5']),
    place('x-------........', ['F5']),
    place('x-----..x-...x--', ['C6', 'Ab5', 'F5']),
    place('x-------........', ['Eb5']),
    place('x-----..x-...x--', ['Eb6', 'C6', 'Bb5']),
    place('x-------........', ['G5']),
    place('x-----..x-...x--', ['Bb5', 'G5', 'Eb5']),
    place('x---x---x---....', ['E5', 'G5', 'Bb5']),
  ],
};

export const DNB: Style = {
  id: 'dnb',
  name: 'Drum and bass',
  bpm: 174,
  swing: 0,
  bars: 8,
  variations: [
    { name: 'Liquid', layers: [kick, snare, ghosts, hats, subBass, pads, lead, fill] },
    { name: 'Roller', layers: [kick, snare, ghosts, hats, shaker, openHat, roller, arp, rim] },
    { name: 'Both', layers: [kick, snare, ghosts, hats, shaker, subBass, pads, arp, lead, fill] },
  ],
  order: [0, 1, 0, 2, 1, 2],
};
