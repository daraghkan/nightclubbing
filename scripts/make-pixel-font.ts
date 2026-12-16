// Builds the game's own pixel font (src/ui/font5x7.ts) as a TrueType file, so every menu, button
// and text box can use it, typed text included. Run with: pnpm font
// Each font pixel is 100 units on a 1000-unit em, so at font-size 10px one font pixel is one CSS
// pixel. Ascent 8 px and descent 2 px give the 10 px line pitch of the art bible.

import { writeFileSync } from 'node:fs';

import { FONT_HEIGHT, GLYPHS, MISSING, SPACE_ALIASES } from '../src/ui/font5x7.ts';

const OUT = 'public/fonts/nightclubbing-5x7.ttf';
const UNIT = 100;
const EM = 1000;
const ASCENT = 800;
const DESCENT = 200;
const FAMILY = 'Nightclubbing 5x7';
const VERSION = 'Version 1.000';

interface Glyph {
  rows: readonly string[];
  advance: number;
  contours: { x0: number; y0: number; x1: number; y1: number }[];
}

// Merges each row's runs of lit pixels into rectangles; the baseline sits under row FONT_HEIGHT - 1.
const outline = (rows: readonly string[]): Glyph['contours'] => {
  const rects: Glyph['contours'] = [];
  rows.forEach((row, r) => {
    let start = -1;
    for (let c = 0; c <= row.length; c += 1) {
      const on = row[c] === '1';
      if (on && start < 0) start = c;
      if (!on && start >= 0) {
        rects.push({ x0: start * UNIT, x1: c * UNIT, y0: (FONT_HEIGHT - 1 - r) * UNIT, y1: (FONT_HEIGHT - r) * UNIT });
        start = -1;
      }
    }
  });
  return rects;
};

const glyph = (rows: readonly string[]): Glyph => ({
  rows,
  advance: ((rows[0]?.length ?? 0) + 1) * UNIT,
  contours: outline(rows),
});

// Glyph 0 is .notdef, glyph 1 the box for missing characters, then the font in table order.
const chars = [...GLYPHS.keys()];
const glyphs: Glyph[] = [glyph(MISSING), glyph(MISSING), ...chars.map((ch) => glyph(GLYPHS.get(ch) ?? MISSING))];
const glyphIndex = new Map<number, number>();
chars.forEach((ch, i) => glyphIndex.set(ch.codePointAt(0) ?? 0, i + 2));
const spaceIndex = glyphIndex.get(32) ?? 1;
for (const alias of SPACE_ALIASES) glyphIndex.set(alias.codePointAt(0) ?? 0, spaceIndex);

class Writer {
  private bytes: number[] = [];
  u8(v: number): this {
    this.bytes.push(v & 0xff);
    return this;
  }
  u16(v: number): this {
    return this.u8(v >> 8).u8(v);
  }
  i16(v: number): this {
    return this.u16(v < 0 ? v + 0x10000 : v);
  }
  u32(v: number): this {
    return this.u16(Math.floor(v / 0x10000) & 0xffff).u16(v & 0xffff);
  }
  tag(t: string): this {
    for (const ch of t) this.u8(ch.charCodeAt(0));
    return this;
  }
  raw(data: Uint8Array): this {
    for (const b of data) this.bytes.push(b);
    return this;
  }
  pad4(): this {
    while (this.bytes.length % 4) this.bytes.push(0);
    return this;
  }
  get length(): number {
    return this.bytes.length;
  }
  done(): Uint8Array {
    return Uint8Array.from(this.bytes);
  }
}

const all = glyphs.flatMap((g) => g.contours);
const xMax = Math.max(...all.map((c) => c.x1));
const yMin = Math.min(...all.map((c) => c.y0));
const yMax = Math.max(...all.map((c) => c.y1));
const maxAdvance = Math.max(...glyphs.map((g) => g.advance));
const maxContours = Math.max(...glyphs.map((g) => g.contours.length));

// glyf and loca (long offsets).
const glyf = new Writer();
const loca: number[] = [];
for (const g of glyphs) {
  loca.push(glyf.length);
  if (g.contours.length === 0) continue;
  const gx0 = Math.min(...g.contours.map((c) => c.x0));
  const gx1 = Math.max(...g.contours.map((c) => c.x1));
  const gy0 = Math.min(...g.contours.map((c) => c.y0));
  const gy1 = Math.max(...g.contours.map((c) => c.y1));
  glyf.i16(g.contours.length).i16(gx0).i16(gy0).i16(gx1).i16(gy1);
  g.contours.forEach((_, i) => glyf.u16(i * 4 + 3));
  glyf.u16(0);
  // Clockwise with y up: up the left side, across the top, down the right side.
  const points = g.contours.flatMap((c) => [
    [c.x0, c.y0],
    [c.x0, c.y1],
    [c.x1, c.y1],
    [c.x1, c.y0],
  ]);
  for (let i = 0; i < points.length; i += 1) glyf.u8(1);
  let px = 0;
  let py = 0;
  for (const [x] of points) {
    glyf.i16((x ?? 0) - px);
    px = x ?? 0;
  }
  for (const [, y] of points) {
    glyf.i16((y ?? 0) - py);
    py = y ?? 0;
  }
  glyf.pad4();
}
loca.push(glyf.length);

const locaTable = new Writer();
for (const offset of loca) locaTable.u32(offset);

const hmtx = new Writer();
for (const g of glyphs) hmtx.u16(g.advance).i16(g.contours.length ? Math.min(...g.contours.map((c) => c.x0)) : 0);

const head = new Writer()
  .u32(0x00010000)
  .u32(0x00010000)
  .u32(0) // checkSumAdjustment, set below
  .u32(0x5f0f3cf5)
  .u16(0x000b)
  .u16(EM)
  .u32(0)
  .u32(0)
  .u32(0)
  .u32(0)
  .i16(0)
  .i16(yMin)
  .i16(xMax)
  .i16(yMax)
  .u16(0)
  .u16(8)
  .i16(2)
  .i16(1)
  .i16(0);

const hhea = new Writer()
  .u32(0x00010000)
  .i16(ASCENT)
  .i16(-DESCENT)
  .i16(0)
  .u16(maxAdvance)
  .i16(0)
  .i16(0)
  .i16(xMax)
  .i16(1)
  .i16(0)
  .i16(0)
  .i16(0)
  .i16(0)
  .i16(0)
  .i16(0)
  .i16(0)
  .u16(glyphs.length);

const maxp = new Writer().u32(0x00010000).u16(glyphs.length).u16(maxContours * 4).u16(maxContours).u16(0).u16(0).u16(2);
for (let i = 0; i < 8; i += 1) maxp.u16(0);

const codes = [...glyphIndex.keys()].sort((a, b) => a - b);
const bmp = codes.filter((c) => c <= 0xffff);
const os2 = new Writer()
  .u16(4)
  .i16(Math.round(glyphs.reduce((s, g) => s + g.advance, 0) / glyphs.length))
  .u16(400)
  .u16(5)
  .u16(0)
  .i16(500)
  .i16(500)
  .i16(0)
  .i16(140)
  .i16(500)
  .i16(500)
  .i16(0)
  .i16(380)
  .i16(UNIT)
  .i16(400)
  .i16(0);
for (let i = 0; i < 10; i += 1) os2.u8(0);
os2
  .u32(0b11) // Basic Latin and Latin-1 Supplement
  .u32(0)
  .u32(0)
  .u32(0)
  .tag('NCLB')
  .u16(0x00c0) // REGULAR, USE_TYPO_METRICS
  .u16(bmp[0] ?? 32)
  .u16(bmp[bmp.length - 1] ?? 126)
  .i16(ASCENT)
  .i16(-DESCENT)
  .i16(0)
  .u16(ASCENT)
  .u16(DESCENT)
  .u32(1)
  .u32(0)
  .i16(5 * UNIT)
  .i16(FONT_HEIGHT * UNIT)
  .u16(0)
  .u16(32)
  .u16(1);

// cmap: format 4 for the drawn characters, and format 13 mapping every other code point to the
// box, so a missing character never falls back to a system font.
const format4 = (): Uint8Array => {
  const segments: { start: number; end: number; delta: number }[] = [];
  for (const code of bmp) {
    const id = glyphIndex.get(code) ?? 0;
    const last = segments[segments.length - 1];
    if (last && last.end === code - 1 && last.delta === id - code) last.end = code;
    else segments.push({ start: code, end: code, delta: id - code });
  }
  segments.push({ start: 0xffff, end: 0xffff, delta: 1 });
  const n = segments.length;
  let search = 1;
  let selector = 0;
  while (search * 2 <= n) {
    search *= 2;
    selector += 1;
  }
  const w = new Writer().u16(4).u16(16 + n * 8).u16(0).u16(n * 2).u16(search * 2).u16(selector).u16(n * 2 - search * 2);
  for (const s of segments) w.u16(s.end);
  w.u16(0);
  for (const s of segments) w.u16(s.start);
  for (const s of segments) w.u16((s.delta + 0x10000) & 0xffff);
  for (let i = 0; i < n; i += 1) w.u16(0);
  return w.done();
};

const format13 = (): Uint8Array => {
  const groups: { start: number; end: number; id: number }[] = [];
  let next = 0;
  for (const code of codes) {
    if (code > next) groups.push({ start: next, end: code - 1, id: 1 });
    groups.push({ start: code, end: code, id: glyphIndex.get(code) ?? 1 });
    next = code + 1;
  }
  groups.push({ start: next, end: 0x10ffff, id: 1 });
  const w = new Writer().u16(13).u16(0).u32(16 + groups.length * 12).u32(0).u32(groups.length);
  for (const g of groups) w.u32(g.start).u32(g.end).u32(g.id);
  return w.done();
};

const f4 = format4();
const f13 = format13();
const cmap = new Writer().u16(0).u16(2).u16(3).u16(1).u32(4 + 2 * 8).u16(3).u16(10).u32(4 + 2 * 8 + f4.length).raw(f4).raw(f13);

const names: [number, string][] = [
  [0, 'Copyright (c) 2026 Daragh Kan'],
  [1, FAMILY],
  [2, 'Regular'],
  [3, `${FAMILY} Regular`],
  [4, FAMILY],
  [5, VERSION],
  [6, 'Nightclubbing5x7-Regular'],
];
const nameStrings = names.map(([, s]) => {
  const w = new Writer();
  for (const ch of s) w.u16(ch.charCodeAt(0));
  return w.done();
});
const name = new Writer().u16(0).u16(names.length).u16(6 + names.length * 12);
let nameOffset = 0;
names.forEach(([id], i) => {
  const len = nameStrings[i]?.length ?? 0;
  name.u16(3).u16(1).u16(0x409).u16(id).u16(len).u16(nameOffset);
  nameOffset += len;
});
for (const s of nameStrings) name.raw(s);

const post = new Writer().u32(0x00030000).u32(0).i16(-UNIT).i16(UNIT).u32(0);
for (let i = 0; i < 4; i += 1) post.u32(0);

const tables: [string, Uint8Array][] = (
  [
    ['OS/2', os2.done()],
    ['cmap', cmap.done()],
    ['glyf', glyf.done()],
    ['head', head.done()],
    ['hhea', hhea.done()],
    ['hmtx', hmtx.done()],
    ['loca', locaTable.done()],
    ['maxp', maxp.done()],
    ['name', name.done()],
    ['post', post.done()],
  ] as [string, Uint8Array][]
).sort(([a], [b]) => (a < b ? -1 : 1));

const checksum = (data: Uint8Array): number => {
  let sum = 0;
  for (let i = 0; i < data.length; i += 4) {
    const word = ((data[i] ?? 0) << 24) | ((data[i + 1] ?? 0) << 16) | ((data[i + 2] ?? 0) << 8) | (data[i + 3] ?? 0);
    sum = (sum + (word >>> 0)) >>> 0;
  }
  return sum;
};

const n = tables.length;
let search = 1;
let selector = 0;
while (search * 2 <= n) {
  search *= 2;
  selector += 1;
}
const font = new Writer().u32(0x00010000).u16(n).u16(search * 16).u16(selector).u16(n * 16 - search * 16);
let offset = 12 + n * 16;
for (const [tag, data] of tables) {
  font.tag(tag).u32(checksum(data)).u32(offset).u32(data.length);
  offset += Math.ceil(data.length / 4) * 4;
}
for (const [, data] of tables) font.raw(data).pad4();
const bytes = font.done();

// head.checkSumAdjustment = 0xB1B0AFBA minus the sum of the whole font.
const headOffset = 12 + n * 16 + tables.slice(0, tables.findIndex(([t]) => t === 'head')).reduce((s, [, d]) => s + Math.ceil(d.length / 4) * 4, 0);
const adjust = (0xb1b0afba - checksum(bytes) + 0x100000000) >>> 0;
new DataView(bytes.buffer).setUint32(headOffset + 8, adjust);

writeFileSync(OUT, bytes);
console.log(`${OUT}: ${glyphs.length} glyphs, ${bytes.length} bytes`);
