// Draws people for the menus (title, save slots, class carousel, look editor) from personPixels.
// Separate from the club scene's cache, so menu looks never mix with the scene's.

import { personPixels } from '../scene/people';
import type { LegsKey, TorsoKey } from '../scene/people';
import { PERSON_HEIGHT, PERSON_WIDTH } from '../scene/sprites';
import type { Look } from '../scene/sprites';

export interface Pose {
  torso: TorsoKey;
  legs: LegsKey;
  flip: boolean;
  // Rows to drop the whole person, for a bounce on the beat.
  bob: number;
}

export const STILL: Pose = { torso: 'idle', legs: 'stand', flip: false, bob: 0 };

// A short dance loop, one pose a beat.
export const DANCE: readonly Pose[] = [
  { torso: 'armsUp', legs: 'stand', flip: false, bob: 0 },
  { torso: 'idle', legs: 'bend', flip: false, bob: 1 },
  { torso: 'point', legs: 'step', flip: false, bob: 0 },
  { torso: 'idle', legs: 'bend', flip: true, bob: 1 },
  { torso: 'roof', legs: 'bend', flip: true, bob: 0 },
  { torso: 'fist', legs: 'stand', flip: true, bob: 1 },
  { torso: 'clap', legs: 'step', flip: false, bob: 0 },
  { torso: 'idle', legs: 'bend', flip: false, bob: 1 },
];

const hexToRgb = (hex: string): [number, number, number] => [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16)) as [number, number, number];

// Darkens a colour towards the night colour, for people at the back of the stage.
const dim = (hex: string, amount: number): string => {
  const [r, g, b] = hexToRgb(hex);
  const night = [10, 6, 20] as const;
  const mixC = (c: number, n: number): string => Math.round(c * (1 - amount) + n * amount).toString(16).padStart(2, '0');
  return `#${mixC(r, night[0])}${mixC(g, night[1])}${mixC(b, night[2])}`;
};

export type Shade = { kind: 'dim'; level: number } | { kind: 'silhouette' };

const cache = new Map<string, HTMLCanvasElement>();

// One frame at one art pixel per canvas pixel. dim levels run 0 (full colour) to 5 (darkest).
export const frame = (look: Look, pose: Pose, shade: Shade = { kind: 'dim', level: 0 }): HTMLCanvasElement => {
  const shadeKey = shade.kind === 'dim' ? `d${shade.level}` : 's';
  const key = `${look.key}|${pose.torso}|${pose.legs}|${pose.flip ? 1 : 0}|${shadeKey}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const canvas = document.createElement('canvas');
  canvas.width = PERSON_WIDTH;
  canvas.height = PERSON_HEIGHT;
  const g = canvas.getContext('2d');
  if (!g) throw new Error('Canvas 2D is not available');
  const pixels = personPixels(look, pose.torso, pose.legs, pose.flip, []);
  pixels.forEach((colour, i) => {
    if (colour === null) return;
    const x = i % PERSON_WIDTH;
    const y = Math.floor(i / PERSON_WIDTH);
    if (shade.kind === 'silhouette') {
      // A dark shape with a faint rim where it meets clear pixels.
      const edge = [i - 1, i + 1, i - PERSON_WIDTH, i + PERSON_WIDTH].some((j) => pixels[j] === null || pixels[j] === undefined);
      g.fillStyle = edge ? '#3f2668' : '#150b26';
    } else {
      g.fillStyle = shade.level === 0 ? colour : dim(colour, shade.level * 0.13);
    }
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
