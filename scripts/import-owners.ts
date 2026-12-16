// Imports a class owner pack from the designer into frame modules.
//   pnpm import-owners <pack dir>
// For each owner in the pack's manifest.json it writes src/scene/cast/owners/<id>.ts: the owner's
// palette as letters and its SE and NE frames as letter rows (SW and NW are mirrors, checked here).
// A pack with select-redraws/<owner>/ replaces that owner's select rows in src/scene/ownerFrames.ts
// (the first three owners), mapping each colour to that file's palette letters.

import { readFileSync, readdirSync, existsSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { inflateSync } from 'node:zlib';

const SIZE = 32;
const ANIMS = ['idle', 'walk', 'dance', 'select'] as const;
const FACINGS = ['SE', 'NE'] as const;
const LETTERS = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
type Anim = (typeof ANIMS)[number];
type Facing = (typeof FACINGS)[number];

interface Image {
  width: number;
  height: number;
  // '#rrggbb' per pixel, or null where clear.
  px: (string | null)[];
}

const paeth = (a: number, b: number, c: number): number => {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  return pb <= pc ? b : c;
};

const readPng = (path: string): Image => {
  const buf = readFileSync(path);
  let at = 8;
  let width = 0;
  let height = 0;
  const idat: Buffer[] = [];
  while (at < buf.length) {
    const len = buf.readUInt32BE(at);
    const type = buf.toString('ascii', at + 4, at + 8);
    const data = buf.subarray(at + 8, at + 8 + len);
    if (type === 'IHDR') {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      if (data[8] !== 8 || data[9] !== 6 || data[12] !== 0) {
        throw new Error(`${path}: expected 8-bit RGBA, not interlaced`);
      }
    } else if (type === 'IDAT') idat.push(data);
    at += 12 + len;
  }
  const raw = inflateSync(Buffer.concat(idat));
  const stride = width * 4;
  const out = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y += 1) {
    const filter = raw[y * (stride + 1)] ?? 0;
    for (let x = 0; x < stride; x += 1) {
      const v = raw[y * (stride + 1) + 1 + x] ?? 0;
      const a = x >= 4 ? (out[y * stride + x - 4] ?? 0) : 0;
      const b = y > 0 ? (out[(y - 1) * stride + x] ?? 0) : 0;
      const c = x >= 4 && y > 0 ? (out[(y - 1) * stride + x - 4] ?? 0) : 0;
      const pred = filter === 1 ? a : filter === 2 ? b : filter === 3 ? (a + b) >> 1 : filter === 4 ? paeth(a, b, c) : 0;
      out[y * stride + x] = (v + pred) & 255;
    }
  }
  const px: (string | null)[] = [];
  for (let i = 0; i < width * height; i += 1) {
    const [r, g, b, al] = [out[i * 4] ?? 0, out[i * 4 + 1] ?? 0, out[i * 4 + 2] ?? 0, out[i * 4 + 3] ?? 0];
    if (al !== 0 && al !== 255) throw new Error(`${path}: alpha must be binary`);
    px.push(al === 0 ? null : `#${[r, g, b].map((n) => n.toString(16).padStart(2, '0')).join('')}`);
  }
  return { width, height, px };
};

const crop = (img: Image, col: number, row: number): (string | null)[][] =>
  Array.from({ length: SIZE }, (_, y) =>
    Array.from({ length: SIZE }, (_, x) => img.px[(row * SIZE + y) * img.width + col * SIZE + x] ?? null),
  );

const rows = (frame: (string | null)[][], letterOf: (hex: string) => string): string[] =>
  frame.map((line) => line.map((hex) => (hex === null ? '.' : letterOf(hex))).join(''));

const mirrored = (a: (string | null)[][], b: (string | null)[][]): boolean =>
  a.every((line, y) => line.every((hex, x) => hex === b[y]?.[SIZE - 1 - x]));

const block = (frames: string[][], indent: string): string =>
  frames.map((f) => `${indent}[\n${f.map((r) => `${indent}  '${r}',`).join('\n')}\n${indent}],`).join('\n');

const pack = process.argv[2];
if (!pack) throw new Error('usage: pnpm import-owners <pack dir>');

interface Manifest {
  sheetLayout: { rowOrder: string[] };
  owners: Record<string, { sheet: string; palette: string[] }>;
}
const manifest = JSON.parse(readFileSync(join(pack, 'manifest.json'), 'utf8')) as Manifest;
const order = manifest.sheetLayout.rowOrder;
const outDir = join('src', 'scene', 'cast', 'owners');
mkdirSync(outDir, { recursive: true });

for (const [id, owner] of Object.entries(manifest.owners)) {
  const sheet = readPng(join(pack, owner.sheet));
  const letters = new Map(owner.palette.map((hex, i) => [hex.toLowerCase(), LETTERS[i] ?? '?']));
  const letterOf = (hex: string): string => {
    const l = letters.get(hex);
    if (!l) throw new Error(`${id}: ${hex} is not in the manifest palette`);
    return l;
  };
  const frameRows = (facing: string, anim: Anim): (string | null)[][][] => {
    const row = order.indexOf(`${facing} ${anim}`);
    if (row < 0) throw new Error(`${id}: no ${facing} ${anim} row`);
    return [0, 1, 2, 3].map((col) => crop(sheet, col, row));
  };
  const frames = {} as Record<Facing, Record<Anim, string[][]>>;
  for (const facing of FACINGS) {
    const mirror = facing === 'SE' ? 'SW' : 'NW';
    frames[facing] = {} as Record<Anim, string[][]>;
    for (const anim of ANIMS) {
      const drawn = frameRows(facing, anim);
      const flipped = frameRows(mirror, anim);
      drawn.forEach((f, i) => {
        if (!mirrored(f, flipped[i] ?? [])) console.warn(`${id}: ${mirror} ${anim} ${i} is not a mirror of ${facing}`);
      });
      frames[facing][anim] = drawn.map((f) => rows(f, letterOf));
    }
  }
  const palette = owner.palette.map((hex, i) => `  ${LETTERS[i]}: '${hex.toLowerCase()}',`).join('\n');
  const body = FACINGS.map(
    (facing) =>
      `  ${facing}: {\n${ANIMS.map((anim) => `    ${anim}: [\n${block(frames[facing][anim], '      ')}\n    ],`).join('\n')}\n  },`,
  ).join('\n');
  const file = `// Pixel art: Copyright (c) 2026 Daragh Kan. All rights reserved. Not covered by the AGPL; see TRADEMARKS.md.
// The ${id} class owner from the designer's class owner pack, as data: 32 x 32 frames, feet pivot
// (16, 30), SE and NE (SW and NW are mirrors). Generated by scripts/import-owners.ts; do not edit.

import type { OwnerFrameSet } from '../../ownerFrames';

export const PALETTE: Readonly<Record<string, string>> = {
${palette}
};

export const FRAMES: OwnerFrameSet = {
${body}
};
`;
  writeFileSync(join(outDir, `${id}.ts`), file);
  console.log(`${id}: ${owner.palette.length} colours -> ${join(outDir, `${id}.ts`)}`);
}

const redraws = join(pack, 'select-redraws');
if (existsSync(redraws)) {
  const path = join('src', 'scene', 'ownerFrames.ts');
  const lines = readFileSync(path, 'utf8').split('\n');
  const letterLine = /^ {2}([a-zA-Z]): '(#[0-9a-f]{6})',/;
  const letters = new Map<string, string>();
  for (const line of lines) {
    const m = letterLine.exec(line);
    if (m?.[1] && m[2]) letters.set(m[2], m[1]);
  }
  for (const id of readdirSync(redraws)) {
    const letterOf = (hex: string): string => {
      const l = letters.get(hex);
      if (!l) throw new Error(`${id} redraw: ${hex} is not in the ownerFrames.ts palette`);
      return l;
    };
    const start = lines.indexOf(`  '${id}': {`);
    if (start < 0) throw new Error(`${id}: not in ownerFrames.ts`);
    for (const facing of FACINGS) {
      const files = [0, 1, 2, 3].map((i) => join(redraws, id, facing, `select-0${i}.png`));
      const drawn = files.map((f) => crop(readPng(f), 0, 0));
      const mirror = facing === 'SE' ? 'SW' : 'NW';
      drawn.forEach((f, i) => {
        const other = join(redraws, id, mirror, `select-0${i}.png`);
        if (existsSync(other) && !mirrored(f, crop(readPng(other), 0, 0))) console.warn(`${id}: ${mirror} select ${i} is not a mirror`);
      });
      const at = lines.indexOf(`    ${facing}: {`, start);
      const from = lines.indexOf('      select: [', at);
      const to = lines.indexOf('      ],', from);
      if (at < 0 || from < 0 || to < 0) throw new Error(`${id}: no ${facing} select block`);
      lines.splice(from + 1, to - from - 1, ...block(drawn.map((f) => rows(f, letterOf)), '        ').split('\n'));
    }
    console.log(`${id}: select rows replaced`);
  }
  writeFileSync(path, lines.join('\n'));
}
