// Music styles for the night. The music is looks and sound only: it never changes the night's numbers.
// The sound of each style lives in src/audio/patterns/.

export type StyleId = 'house' | 'techno' | 'disco' | 'dnb' | 'hiphop' | 'minimal' | 'trance';

export interface MusicStyle {
  id: StyleId;
  name: string;
}

export const STYLES: readonly MusicStyle[] = [
  { id: 'house', name: 'House' },
  { id: 'techno', name: 'Techno' },
  { id: 'disco', name: 'Disco' },
  { id: 'dnb', name: 'Drum and bass' },
  { id: 'hiphop', name: 'Hip hop' },
  { id: 'minimal', name: 'Minimal' },
  { id: 'trance', name: 'Trance and hard dance' },
];

export const styleById = (id: StyleId): MusicStyle | undefined => STYLES.find((s) => s.id === id);

export const STYLE_IDS: readonly StyleId[] = STYLES.map((s) => s.id);

export const isStyleId = (value: unknown): value is StyleId => STYLE_IDS.some((id) => id === value);
