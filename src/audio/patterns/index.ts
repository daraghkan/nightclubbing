import { DISCO } from './disco';
import { DNB } from './dnb';
import { HIPHOP } from './hiphop';
import { HOUSE } from './house';
import { MINIMAL } from './minimal';
import { TECHNO } from './techno';
import { TRANCE } from './trance';
import type { Style, StyleId } from './types';

export const STYLES: Readonly<Record<StyleId, Style>> = {
  house: HOUSE,
  techno: TECHNO,
  disco: DISCO,
  dnb: DNB,
  hiphop: HIPHOP,
  minimal: MINIMAL,
  trance: TRANCE,
};

export const STYLE_IDS: readonly StyleId[] = ['house', 'techno', 'disco', 'dnb', 'hiphop', 'minimal', 'trance'];

export type { Style, StyleId } from './types';
