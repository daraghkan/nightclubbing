// Draws people for the menus (title, save slots, class carousel, look editor) from personPixels.
// Separate from the club scene's cache, so menu looks never mix with the scene's.

import { poseKey, posePixels } from '../scene/people';
import type { Pose } from '../scene/people';
import { PERSON_HEIGHT, PERSON_WIDTH } from '../scene/sprites';
import type { Look } from '../scene/sprites';
import { rampStep } from '../ui/palette';

export type { Pose };

export const STILL: Pose = { torso: 'idle', legs: 'stand', flip: false, bob: 0 };


export interface Shade {
  kind: 'dim';
  level: number;
}

const cache = new Map<string, HTMLCanvasElement>();

// One frame at one art pixel per canvas pixel. dim levels are steps down each colour's ramp: 0 is
// full colour, 2 is the back of the class stage.
export const frame = (look: Look, pose: Pose, shade: Shade = { kind: 'dim', level: 0 }): HTMLCanvasElement => {
  const key = `${look.key}|${poseKey(pose)}|d${shade.level}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const canvas = document.createElement('canvas');
  canvas.width = PERSON_WIDTH;
  canvas.height = PERSON_HEIGHT;
  const g = canvas.getContext('2d');
  if (!g) throw new Error('Canvas 2D is not available');
  const pixels = posePixels(look, pose);
  pixels.forEach((colour, i) => {
    if (colour === null) return;
    const x = i % PERSON_WIDTH;
    const y = Math.floor(i / PERSON_WIDTH);
    g.fillStyle = shade.level === 0 ? colour : rampStep(colour, -shade.level);
    g.fillRect(x, y, 1, 1);
  });
  cache.set(key, canvas);
  return canvas;
};

// Draws a person with their feet at (x, feetY), scaled by a whole or fractional number of pixels.
export const drawPerson = (
  g: CanvasRenderingContext2D,
  look: Look,
  pose: Pose,
  x: number,
  feetY: number,
  scale: number,
  shade: Shade = { kind: 'dim', level: 0 },
): void => {
  const w = PERSON_WIDTH * scale;
  const h = PERSON_HEIGHT * scale;
  g.drawImage(frame(look, pose, shade), Math.round(x - w / 2), Math.round(feetY - h + pose.bob * scale), Math.round(w), Math.round(h));
};

const images = new Map<string, string>();

// A still portrait as a data URL, for menus built from HTML strings.
export const lookImage = (look: Look, scale: number): string => {
  const key = `${look.key}|${scale}`;
  const hit = images.get(key);
  if (hit) return hit;
  const canvas = document.createElement('canvas');
  canvas.width = PERSON_WIDTH * scale;
  canvas.height = PERSON_HEIGHT * scale;
  const g = canvas.getContext('2d');
  if (!g) return '';
  g.imageSmoothingEnabled = false;
  g.drawImage(frame(look, STILL), 0, 0, canvas.width, canvas.height);
  const url = canvas.toDataURL('image/png');
  images.set(key, url);
  return url;
};
