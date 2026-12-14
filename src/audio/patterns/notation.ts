export const STEPS_PER_BAR = 16;

/**
 * Builds a tone bar from a 16-character rhythm and a list of notes.
 * Each `x` takes the next note from the list (cycling), `-` holds, `.` rests.
 * Example: place('x.x.x---........', ['A4', 'C5', 'E5']).
 */
export const place = (rhythm: string, notes: readonly string[]): string => {
  if (rhythm.length !== STEPS_PER_BAR) throw new Error(`Rhythm "${rhythm}" must be ${STEPS_PER_BAR} steps`);
  if (notes.length === 0) throw new Error(`Rhythm "${rhythm}" has no notes`);
  let next = 0;
  return [...rhythm]
    .map((ch) => {
      if (ch === 'x') {
        const note = notes[next % notes.length] ?? '.';
        next += 1;
        return note;
      }
      return ch === '-' ? '-' : '.';
    })
    .join(' ');
};

/** Repeats a bar or a list of bars `times` times. */
export const repeat = (times: number, ...bars: readonly string[]): string[] =>
  Array.from({ length: times }, () => bars).flat();

/** Rest for a whole tone bar. */
export const REST_BAR = place('................', ['.']);

const NOTE_OFFSETS: Readonly<Record<string, number>> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

/** MIDI number for a note name such as `A4` (69), `C#3` or `Bb2`. */
export const noteToMidi = (name: string): number => {
  const match = /^([A-G])(#|b)?(-?\d)$/.exec(name);
  const letter = match?.[1];
  const octave = match?.[3];
  if (letter === undefined || octave === undefined) throw new Error(`Bad note name "${name}"`);
  const base = NOTE_OFFSETS[letter];
  if (base === undefined) throw new Error(`Bad note name "${name}"`);
  const accidental = match?.[2] === '#' ? 1 : match?.[2] === 'b' ? -1 : 0;
  return 12 * (Number(octave) + 1) + base + accidental;
};

/** Shifts every note in a chord token (`A3+C4+E4`) or single note by `semitones`. */
export const transpose = (token: string, semitones: number): string =>
  token
    .split('+')
    .map((note) => midiToNote(noteToMidi(note) + semitones))
    .join('+');

const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'] as const;

export const midiToNote = (midi: number): string => `${NAMES[midi % 12] ?? 'C'}${Math.floor(midi / 12) - 1}`;
