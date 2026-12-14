import { DISCO } from './disco';
import { DNB } from './dnb';
import { HIPHOP } from './hiphop';
import { HOUSE } from './house';
import { TECHNO } from './techno';
import type { Style, StyleId } from './types';

export const STYLES: Readonly<Record<StyleId, Style>> = {
  house: HOUSE,
  techno: TECHNO,
  disco: DISCO,
  dnb: DNB,
  hiphop: HIPHOP,
};

export const STYLE_IDS: readonly StyleId[] = ['house', 'techno', 'disco', 'dnb', 'hiphop'];

export type { Style, StyleId } from './types';
