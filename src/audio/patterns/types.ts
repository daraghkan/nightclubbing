export type StyleId = 'house' | 'techno' | 'disco' | 'dnb' | 'hiphop' | 'minimal' | 'trance';

/** Oscillator shapes. Pulse waves with a narrow duty cycle give the 16-bit console sound. */
export type Wave = 'pulse12' | 'pulse25' | 'square' | 'triangle' | 'saw' | 'sine';

export type DrumSound = 'kick' | 'snare' | 'clap' | 'hat' | 'openHat' | 'shaker' | 'rim' | 'tom' | 'crash';

export interface ToneVoice {
  readonly kind: 'tone';
  readonly wave: Wave;
  readonly gain: number;
  /** Seconds. */
  readonly attack: number;
  /** Seconds to fall from the peak towards the sustain level. */
  readonly decay: number;
  /** 0 to 1, as a share of the peak. */
  readonly sustain: number;
  /** Seconds to fade after the note ends. */
  readonly release: number;
  /** Send the voice to the shared echo. */
  readonly echo?: boolean;
  /** Play chords as a fast arpeggio on one oscillator, switching notes every `arp` seconds. */
  readonly arp?: number;
  /** Two-operator FM: a sine at `ratio` times the pitch bends the pitch by `depth` times the pitch, fading over `decay` seconds. */
  readonly fm?: { readonly ratio: number; readonly depth: number; readonly decay: number };
}

export interface DrumVoice {
  readonly kind: 'drum';
  readonly sound: DrumSound;
  readonly gain: number;
}

export type Voice = ToneVoice | DrumVoice;

/**
 * One part of a variation. Each bar is 16 steps (16th notes).
 * Tone bars: 16 space-separated tokens, each a note (`A3`, `C#4`, `Bb2`), a chord (`A3+C4+E4`),
 * `.` for a rest or `-` to hold the note before. Build them with `place()` in `notation.ts`.
 * Drum bars: 16 characters, `X` accent, `x` hit, `o` ghost note, `.` rest.
 * A layer with fewer bars than the style repeats them.
 */
export interface Layer {
  readonly name: string;
  readonly voice: Voice;
  /** Crowd intensity (0 to 1) at which this layer fades in. 0 plays always. */
  readonly from: number;
  readonly bars: readonly string[];
}

export interface Variation {
  readonly name: string;
  readonly layers: readonly Layer[];
}

export interface Style {
  readonly id: StyleId;
  readonly name: string;
  readonly bpm: number;
  /** Delay of every second 16th note, as a share of a 16th (0 is straight, 0.33 is a heavy shuffle). */
  readonly swing: number;
  /** Bars in one loop of a variation. */
  readonly bars: number;
  readonly variations: readonly Variation[];
  /** Variation index for each loop in turn. The list repeats. */
  readonly order: readonly number[];
}
