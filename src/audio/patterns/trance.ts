import { place, repeat } from './notation';
import type { Layer, Style } from './types';
import { ARP, CLAP, CRASH, HAT, KICK, LEAD, OPEN_HAT, PAD, PULSE_BASS, SNARE } from './voices';

// A minor, two bars per chord: Am, F, C, G. The classic hands-in-the-air turn.
const CHORDS = ['A3+C4+E4', 'F3+A3+C4', 'C4+E4+G4', 'G3+B3+D4'] as const;
const ROOTS = ['A1', 'F1', 'C2', 'G1'] as const;

const perChord = (make: (chord: string, root: string, index: number) => readonly string[]): string[] =>
  CHORDS.flatMap((chord, i) => make(chord, ROOTS[i] ?? 'A1', i));

const kick: Layer = { name: 'kick', voice: KICK, from: 0, bars: ['X...x...x...x...'] };
const openHat: Layer = { name: 'open hat', voice: OPEN_HAT, from: 0.15, bars: ['..x...x...x...x.'] };
const clap: Layer = { name: 'clap', voice: CLAP, from: 0.3, bars: ['....x.......x...'] };
const hats: Layer = { name: 'hats', voice: HAT, from: 0.5, bars: ['xoxoxoxoxoxoxoxo'] };
const crash: Layer = { name: 'crash', voice: CRASH, from: 0.6, bars: ['x...............', ...repeat(7, '................')] };
// A snare roll into every fourth bar.
const roll: Layer = {
  name: 'roll',
  voice: SNARE,
  from: 0.55,
  bars: [...repeat(3, '................'), '........x.x.xxxx'],
};

// Off-beat bass: the gallop under every trance record.
const offbeat: Layer = {
  name: 'bass',
  voice: PULSE_BASS,
  from: 0,
  bars: perChord((_, root) => repeat(2, place('..x-..x-..x-..x-', [root]))),
};

const rolling: Layer = {
  name: 'bass',
  voice: PULSE_BASS,
  from: 0,
  bars: perChord((_, root) => repeat(2, place('.xx..xx..xx..xx.', [root]))),
};

const arp: Layer = {
  name: 'arp',
  voice: ARP,
  from: 0.25,
  bars: perChord((chord) => repeat(2, place('x.x.x.x.x.x.x.x.', [chord]))),
};

const pads: Layer = {
  name: 'pads',
  voice: PAD,
  from: 0.4,
  bars: perChord((chord) => [place('x---------------', [chord]), place('x---------------', [chord])]),
};

const lead: Layer = {
  name: 'lead',
  voice: LEAD,
  from: 0.7,
  bars: [
    place('x--.x--.x-x-x---', ['E5', 'E5', 'D5', 'C5', 'A4']),
    place('x--.x--.x-------', ['C5', 'D5', 'E5']),
    place('x--.x--.x-x-x---', ['C5', 'C5', 'A4', 'C5', 'F5']),
    place('x-------x-x-x---', ['E5', 'D5', 'C5', 'A4']),
    place('x--.x--.x-x-x---', ['G5', 'G5', 'E5', 'G5', 'C6']),
    place('x-------x--.x---', ['B5', 'G5', 'E5']),
    place('x--.x--.x-x-x---', ['D5', 'D5', 'B4', 'D5', 'G5']),
    place('x---------------', ['B4']),
  ],
};

export const TRANCE: Style = {
  id: 'trance',
  name: 'Trance and hard dance',
  bpm: 138,
  swing: 0,
  bars: 8,
  variations: [
    { name: 'Build', layers: [kick, openHat, clap, offbeat, arp, pads, roll] },
    { name: 'Lift', layers: [kick, openHat, clap, hats, rolling, arp, pads, crash, roll] },
    { name: 'Hands up', layers: [kick, openHat, clap, hats, offbeat, arp, pads, lead, crash] },
  ],
  order: [0, 1, 2, 1, 2, 2],
};
