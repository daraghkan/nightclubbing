// Draws people for the menus (title, save slots, class carousel, look editor) from personPixels.
// Separate from the club scene's cache, so menu looks never mix with the scene's.

import { poseKey, posePixels } from '../scene/people';
import type { Pose } from '../scene/people';
import { PERSON_HEIGHT, PERSON_WIDTH } from '../scene/sprites';
import type { Look } from '../scene/sprites';
import { nearest } from '../ui/palette';

export type { Pose };

export const STILL: Pose = { torso: 'idle', legs: 'stand', flip: false, bob: 0 };

const hexToRgb = (hex: string): [number, number, number] => [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16)) as [number, number, number];

// Darkens a colour towards the night colour, for people at the back of the stage.
const dim = (hex: string, amount: number): string => {
  const [r, g, b] = hexToRgb(hex);
  const night = [10, 6, 20] as const;
  const mixC = (c: number, n: number): string => Math.round(c * (1 - amount) + n * amount).toString(16).padStart(2, '0');
  return nearest(`#${mixC(r, night[0])}${mixC(g, night[1])}${mixC(b, night[2])}`);
};

export interface Shade {
  kind: 'dim';
  level: number;
}

const cache = new Map<string, HTMLCanvasElement>();

// One frame at one art pixel per canvas pixel. dim levels run 0 (full colour) to 5 (darkest).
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
    g.fillStyle = shade.level === 0 ? colour : dim(colour, shade.level * 0.13);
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
