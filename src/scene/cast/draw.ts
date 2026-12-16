// Draws generated people in the browser: each person's frames composed once, then cached as
// canvases per frame, facing and dim level. SW and NW are mirrors of SE and NE. Dimming steps each
// colour down its own ramp (the back of the class stage), never by fading or scaling.

import { rampStep } from '../../ui/palette';
import { PIVOT } from '../owners';
import type { Facing } from '../owners';
import { SIZE } from './body';
import type { Anim } from './body';
import { composePerson, mirror } from './compose';
import type { Person, Pixels, Sheet } from './compose';

export type { Facing };

// A stable key for a person, for the caches.
const keyOf = (p: Person): string =>
  [p.base, p.skin, p.hair, p.hairColour, p.hat, p.hatColour, p.top, p.topColour, p.topColour2, p.bottom, p.bottomColour, p.shoes, p.prop, p.owner ?? '', JSON.stringify(p.recolour ?? {})].join('|');

const sheets = new Map<string, Sheet>();
const canvases = new Map<string, HTMLCanvasElement>();

const sheetOf = (person: Person, key: string): Sheet => {
  const hit = sheets.get(key);
  if (hit) return hit;
  const sheet = composePerson(person);
  sheets.set(key, sheet);
  return sheet;
};

export const castFrame = (person: Person, anim: Anim, frame: number, facing: Facing, dim = 0): HTMLCanvasElement => {
  const id = keyOf(person);
  const key = `${id}|${anim}|${frame % 4}|${facing}|${dim}`;
  const hit = canvases.get(key);
  if (hit) return hit;
  const back = facing === 'NE' || facing === 'NW';
  const flipped = facing === 'SW' || facing === 'NW';
  const raw: Pixels = sheetOf(person, id).frames[back ? 'NE' : 'SE'][anim][frame % 4] ?? [];
  const pixels = flipped ? mirror(raw) : raw;
  const canvas = document.createElement('canvas');
  canvas.width = SIZE;
  canvas.height = SIZE;
  const g = canvas.getContext('2d');
  if (!g) throw new Error('Canvas 2D is not available');
  pixels.forEach((colour, i) => {
    if (colour === null) return;
    g.fillStyle = dim === 0 ? colour : rampStep(colour, -dim);
    g.fillRect(i % SIZE, Math.floor(i / SIZE), 1, 1);
  });
  canvases.set(key, canvas);
  return canvas;
};

// Draws a frame with its feet pivot at (feetX, feetY), at a whole-number zoom.
export const drawCast = (
  g: CanvasRenderingContext2D,
  person: Person,
  anim: Anim,
  frame: number,
  facing: Facing,
  feetX: number,
  feetY: number,
  zoom = 1,
  dim = 0,
): void => {
  const flipped = facing === 'SW' || facing === 'NW';
  const pivotX = flipped ? SIZE - 1 - PIVOT.x : PIVOT.x;
  g.drawImage(castFrame(person, anim, frame, facing, dim), Math.round(feetX) - pivotX * zoom, Math.round(feetY) - PIVOT.y * zoom, SIZE * zoom, SIZE * zoom);
};

const images = new Map<string, string>();

// A still portrait (idle, first frame, facing SE) as a data URL, for menus built from HTML. One
// image pixel per art pixel; the page sets its display size.
export const castImage = (person: Person): string => {
  const key = keyOf(person);
  const hit = images.get(key);
  if (hit) return hit;
  const url = castFrame(person, 'idle', 0, 'SE').toDataURL('image/png');
  images.set(key, url);
  return url;
};
