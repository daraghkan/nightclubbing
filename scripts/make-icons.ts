// Pixel art: Copyright (c) 2026 Daragh Kan. All rights reserved. Not covered by the AGPL; see TRADEMARKS.md.
// Draws the Nightclubbing app icons (a mirror ball over a lit dance floor) and writes them as PNGs to
// public/icons. Run with: pnpm icons

import { writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

import { PALETTE } from '../src/scene/sprites.ts';

type Rgb = readonly [number, number, number];

const rgb = (hex: string): Rgb => [
  Number.parseInt(hex.slice(1, 3), 16),
  Number.parseInt(hex.slice(3, 5), 16),
  Number.parseInt(hex.slice(5, 7), 16),
];

const GRID = 32;
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const dithered = (x: number, y: number, level: number): boolean => (BAYER[(y % 4) * 4 + (x % 4)] ?? 0) < level * 16;

// One 32 x 32 picture. ballR sets the mirror ball's size, smaller for the maskable icon's safe zone.
const drawIcon = (ballR: number): Rgb[] => {
  const cells: Rgb[] = [];
  const set = (x: number, y: number, colour: string): void => {
    if (x >= 0 && x < GRID && y >= 0 && y < GRID) cells[y * GRID + x] = rgb(colour);
  };
  // Background: dark ceiling fading to the wall colour.
  const ramp = [PALETTE.ink, PALETTE.wallDark, PALETTE.wall, PALETTE.wallMid];
  for (let y = 0; y < GRID; y += 1) {
    const pos = (y / (GRID - 1)) * (ramp.length - 1);
    const step = Math.min(ramp.length - 2, Math.floor(pos));
    for (let x = 0; x < GRID; x += 1) set(x, y, (dithered(x, y, pos - step) ? ramp[step + 1] : ramp[step]) ?? PALETTE.ink);
  }
  // Dance floor tiles along the bottom.
  const tiles = [PALETTE.pink, PALETTE.cyan, PALETTE.violet, PALETTE.lime];
  const floorTop = GRID - 7;
  for (let y = floorTop; y < GRID; y += 1) {
    for (let x = 0; x < GRID; x += 1) {
      const tile = (Math.floor(x / 4) + Math.floor((y - floorTop) / 3)) % 4;
      const edge = x % 4 === 3 || (y - floorTop) % 3 === 2;
      set(x, y, edge ? PALETTE.floorDark : (tiles[tile] ?? PALETTE.pink));
    }
  }
  // Mirror ball on its wire, lit from the top left.
  const cx = 16;
  const cy = Math.round(floorTop / 2) + 1;
  for (let y = 0; y < cy - ballR; y += 1) set(cx, y, PALETTE.darkGrey);
  for (let dy = -ballR; dy <= ballR; dy += 1) {
    for (let dx = -ballR; dx <= ballR; dx += 1) {
      if (dx * dx + dy * dy > ballR * ballR + 1) continue;
      const facet = (Math.floor((dx + 20) / 2) + Math.floor((dy + 20) / 2)) % 2 === 0;
      const light = dx + dy < -ballR / 2;
      const shade = dx + dy > ballR / 2;
      const colour = light
        ? facet ? PALETTE.white : PALETTE.cyanLight
        : shade
          ? facet ? PALETTE.darkGrey : PALETTE.cone
          : facet ? PALETTE.grey : PALETTE.coneLight;
      set(cx + dx, cy + dy, colour);
    }
  }
  // Glints.
  const star = (x: number, y: number): void => {
    set(x, y, PALETTE.white);
    set(x - 1, y, PALETTE.gold);
    set(x + 1, y, PALETTE.gold);
    set(x, y - 1, PALETTE.gold);
    set(x, y + 1, PALETTE.gold);
  };
  star(cx - ballR + 2, cy - ballR + 2);
  star(cx + ballR + 3, cy - 2);
  star(cx - ballR - 3, cy + 4);
  return cells;
};

const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

const crc32 = (bytes: Uint8Array): number => {
  let c = 0xffffffff;
  for (const b of bytes) c = (crcTable[(c ^ b) & 0xff] ?? 0) ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};

const chunk = (type: string, data: Uint8Array): Buffer => {
  const body = Buffer.concat([Buffer.from(type, 'ascii'), Buffer.from(data)]);
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([length, body, crc]);
};

// Scales the picture by a whole number and pads it with the background colour to the full size.
const png = (cells: readonly Rgb[], size: number, scale: number): Buffer => {
  const pad = Math.floor((size - GRID * scale) / 2);
  const background = rgb(PALETTE.ink);
  const raw = Buffer.alloc(size * (size * 3 + 1));
  for (let y = 0; y < size; y += 1) {
    raw[y * (size * 3 + 1)] = 0;
    for (let x = 0; x < size; x += 1) {
      const gx = Math.floor((x - pad) / scale);
      const gy = Math.floor((y - pad) / scale);
      const inside = x >= pad && y >= pad && gx < GRID && gy < GRID;
      const colour = inside ? (cells[gy * GRID + gx] ?? background) : background;
      const at = y * (size * 3 + 1) + 1 + x * 3;
      raw[at] = colour[0];
      raw[at + 1] = colour[1];
      raw[at + 2] = colour[2];
    }
  }
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0);
  header.writeUInt32BE(size, 4);
  header[8] = 8;
  header[9] = 2;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', new Uint8Array()),
  ]);
};

const icon = drawIcon(8);
const maskable = drawIcon(6);
const out = new URL('../public/icons/', import.meta.url);
const files: readonly [string, Buffer][] = [
  ['favicon-32.png', png(icon, 32, 1)],
  ['icon-192.png', png(icon, 192, 6)],
  ['icon-512.png', png(icon, 512, 16)],
  ['maskable-512.png', png(maskable, 512, 16)],
  ['apple-touch-icon.png', png(icon, 180, 5)],
];
files.forEach(([name, data]) => {
  writeFileSync(new URL(name, out), data);
  console.log(`wrote public/icons/${name}`);
});
