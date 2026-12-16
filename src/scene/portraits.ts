// Pixel art: Copyright (c) 2026 Daragh Kan. All rights reserved. Not covered by the AGPL; see TRADEMARKS.md.
// Moment portraits: a recoloured owner sprite in a gold frame on dithered pink (art bible, the VIP
// screen). Colours follow the role: police blue, a rival red, a DJ teal. No two moments share a look.

import { ownerFrame } from './owners';
import type { OwnerLook } from './owners';

export const PORTRAIT_WIDTH = 36;
export const PORTRAIT_HEIGHT = 42;

export const PORTRAITS: Readonly<Record<string, OwnerLook>> = {
  'vip-door': { owner: 'promoter', outfit: 'gold' },
  'rowdy-regulars': { owner: 'ex-bouncer', outfit: 'green', skin: 'deep' },
  'dj-late': { owner: 'dj', outfit: 'teal' },
  'no-ice': { owner: 'promoter', outfit: 'black', skin: 'light' },
  fight: { owner: 'ex-bouncer', outfit: 'orange' },
  influencer: { owner: 'promoter', outfit: 'violet' },
  capacity: { owner: 'ex-bouncer', outfit: 'black', skin: 'deep' },
  noise: { owner: 'dj', outfit: 'grey', skin: 'light' },
  hens: { owner: 'promoter', outfit: 'pink', skin: 'light' },
  blogger: { owner: 'dj', outfit: 'violet', skin: 'deep' },
  'fire-door': { owner: 'ex-bouncer', outfit: 'brown', skin: 'light' },
  'rival-promo': { owner: 'promoter', outfit: 'red' },
  birthday: { owner: 'dj', outfit: 'pink' },
  'power-flicker': { owner: 'dj', outfit: 'orange', skin: 'deep' },
  underage: { owner: 'dj', outfit: 'black' },
  'surprise-guest': { owner: 'promoter', outfit: 'teal', skin: 'light' },
  spill: { owner: 'promoter', outfit: 'orange' },
  'cops-walkthrough': { owner: 'ex-bouncer', outfit: 'blue' },
  'last-drinks': { owner: 'ex-bouncer', outfit: 'cream', skin: 'light' },
  afterparty: { owner: 'dj', outfit: 'green' },
  'mystery-cash': { owner: 'ex-bouncer', outfit: 'gold', skin: 'deep' },
  'lost-phone': { owner: 'promoter', outfit: 'cream', skin: 'light' },
  'rooftop-rain': { owner: 'dj', outfit: 'brown', skin: 'deep' },
  'courtyard-noise': { owner: 'promoter', outfit: 'grey' },
  'fire-alarm': { owner: 'ex-bouncer', outfit: 'violet' },
  'cocktail-special': { owner: 'promoter', outfit: 'brown', skin: 'light' },
  'signature-serve': { owner: 'dj', outfit: 'gold', skin: 'light' },
  'photo-viral': { owner: 'promoter', outfit: 'green' },
  'sick-call': { owner: 'dj', outfit: 'cream' },
  'pay-rise': { owner: 'ex-bouncer', outfit: 'pink', skin: 'light' },
};

const FALLBACK: OwnerLook = { owner: 'promoter' };

// The box: ink outline, gold edge with a light top, then dithered pink behind the sprite.
export const drawPortrait = (g: CanvasRenderingContext2D, look: OwnerLook, x = 0, y = 0): void => {
  const fill = (fx: number, fy: number, w: number, h: number, colour: string): void => {
    g.fillStyle = colour;
    g.fillRect(x + fx, y + fy, w, h);
  };
  fill(0, 0, PORTRAIT_WIDTH, PORTRAIT_HEIGHT, '#090d20');
  fill(1, 1, PORTRAIT_WIDTH - 2, PORTRAIT_HEIGHT - 2, '#c38b3c');
  fill(1, 1, PORTRAIT_WIDTH - 2, 1, '#ffe681');
  fill(2, 2, PORTRAIT_WIDTH - 4, PORTRAIT_HEIGHT - 4, '#431c45');
  for (let py = 2; py < PORTRAIT_HEIGHT - 2; py += 1) {
    for (let px = 2 + (py % 2); px < PORTRAIT_WIDTH - 2; px += 2) fill(px, py, 1, 1, '#752750');
  }
  // The select pose, cut at the frame's bottom edge.
  g.drawImage(ownerFrame(look, 'select', 2, 'SE'), 0, 0, 32, 32, x + 2, y + PORTRAIT_HEIGHT - 2 - 32, 32, 32);
};

const urls = new Map<string, string>();

export const portraitUrl = (momentId: string): string => {
  const hit = urls.get(momentId);
  if (hit !== undefined) return hit;
  const canvas = document.createElement('canvas');
  canvas.width = PORTRAIT_WIDTH;
  canvas.height = PORTRAIT_HEIGHT;
  const g = canvas.getContext('2d');
  if (!g) throw new Error('Canvas 2D is not available');
  drawPortrait(g, PORTRAITS[momentId] ?? FALLBACK);
  const url = canvas.toDataURL('image/png');
  urls.set(momentId, url);
  return url;
};
