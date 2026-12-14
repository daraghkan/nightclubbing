import type { DrumSound, DrumVoice, ToneVoice } from './types';

const drum = (sound: DrumSound, gain: number): DrumVoice => ({ kind: 'drum', sound, gain });

export const KICK = drum('kick', 0.95);
export const SNARE = drum('snare', 0.42);
export const CLAP = drum('clap', 0.4);
export const HAT = drum('hat', 0.16);
export const OPEN_HAT = drum('openHat', 0.13);
export const SHAKER = drum('shaker', 0.1);
export const RIM = drum('rim', 0.16);
export const TOM = drum('tom', 0.4);
export const CRASH = drum('crash', 0.12);

/** Plucky FM bass, bright enough to be heard on a phone speaker. */
export const FM_BASS: ToneVoice = {
  kind: 'tone',
  wave: 'triangle',
  gain: 0.42,
  attack: 0.004,
  decay: 0.18,
  sustain: 0.5,
  release: 0.05,
  fm: { ratio: 2, depth: 1.4, decay: 0.12 },
};

/** Round triangle bass with a little pulse edge from FM. */
export const ROUND_BASS: ToneVoice = {
  kind: 'tone',
  wave: 'triangle',
  gain: 0.48,
  attack: 0.006,
  decay: 0.35,
  sustain: 0.7,
  release: 0.08,
  fm: { ratio: 1, depth: 0.6, decay: 0.25 },
};

/** Hollow pulse bass for long notes. */
export const PULSE_BASS: ToneVoice = {
  kind: 'tone',
  wave: 'pulse25',
  gain: 0.2,
  attack: 0.01,
  decay: 0.4,
  sustain: 0.75,
  release: 0.08,
};

/** Short chord stab. */
export const STAB: ToneVoice = {
  kind: 'tone',
  wave: 'square',
  gain: 0.075,
  attack: 0.004,
  decay: 0.09,
  sustain: 0.25,
  release: 0.06,
  echo: true,
};

/** Soft sustained chords. */
export const PAD: ToneVoice = {
  kind: 'tone',
  wave: 'pulse25',
  gain: 0.045,
  attack: 0.12,
  decay: 0.6,
  sustain: 0.7,
  release: 0.3,
};

/** Mellow chords, like an electric piano made of triangles. */
export const KEYS: ToneVoice = {
  kind: 'tone',
  wave: 'triangle',
  gain: 0.1,
  attack: 0.008,
  decay: 0.5,
  sustain: 0.35,
  release: 0.2,
  echo: true,
};

/** Fast console-style chord arpeggio on one oscillator. */
export const ARP: ToneVoice = {
  kind: 'tone',
  wave: 'pulse12',
  gain: 0.075,
  attack: 0.003,
  decay: 0.2,
  sustain: 0.55,
  release: 0.05,
  arp: 0.05,
};

export const LEAD: ToneVoice = {
  kind: 'tone',
  wave: 'pulse25',
  gain: 0.085,
  attack: 0.005,
  decay: 0.2,
  sustain: 0.6,
  release: 0.08,
  echo: true,
};

export const THIN_LEAD: ToneVoice = {
  kind: 'tone',
  wave: 'pulse12',
  gain: 0.08,
  attack: 0.003,
  decay: 0.12,
  sustain: 0.4,
  release: 0.06,
  echo: true,
};

export const BELL: ToneVoice = {
  kind: 'tone',
  wave: 'sine',
  gain: 0.09,
  attack: 0.002,
  decay: 0.25,
  sustain: 0.1,
  release: 0.15,
  echo: true,
  fm: { ratio: 3.5, depth: 2.2, decay: 0.2 },
};
