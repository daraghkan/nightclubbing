// Pixel art: Copyright (c) 2026 Daragh Kan. All rights reserved. Not covered by the AGPL; see TRADEMARKS.md.
// Draws review sheets for the generated people (art bible draft 5, section 4) as PNGs:
// people.png (owners, two people per base and one per class, true size and 4x, SE and NE, feet on
// one line), anims.png (every frame of each base), acts.png (the class acts and the cleaner), owners.png (the class owners recoloured), parts.png (every part) and room.png (a crowded
// room at 1:1, shown at 2x and 4x). Run with: pnpm people-sheet [output folder]

import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { deflateSync } from 'node:zlib';

import { ANIMS, BASE_IDS, SIZE } from '../src/scene/cast/body.ts';
import type { Anim, View } from '../src/scene/cast/body.ts';
import { CLASS_CAST, STAFF_CAST, crowd, isNeighbourOk, usesReserved } from '../src/scene/cast/cast.ts';
import { composePerson, mirror } from '../src/scene/cast/compose.ts';
import type { Person, Pixels } from '../src/scene/cast/compose.ts';
import { BOTTOM_IDS, HAIR_IDS, HAT_IDS, TOP_IDS } from '../src/scene/cast/parts.ts';
import type { PropId } from '../src/scene/cast/parts.ts';
import type { Recolour } from '../src/scene/cast/ownerLook.ts';
import { OWNER_FRAMES, OWNER_PALETTE } from '../src/scene/ownerFrames.ts';
import type { OwnerId } from '../src/scene/ownerFrames.ts';
import { glyphFor } from '../src/ui/font5x7.ts';
import { nearest } from '../src/ui/palette.ts';
import { OUTLINE } from '../src/scene/cast/ramps.ts';

const OUT = process.argv[2] ?? 'docs/people-review';
const BG = '#211c3e';
const GUIDE = '#4c3668';
const TEXT = '#f6ebef';

// A canvas of palette colours, nearest-neighbour scaled on write.
interface Canvas {
  w: number;
  h: number;
  px: string[];
}
const canvas = (w: number, h: number, fill = BG): Canvas => ({ w, h, px: Array.from({ length: w * h }, () => fill) });
const put = (c: Canvas, x: number, y: number, colour: string): void => {
  if (x >= 0 && y >= 0 && x < c.w && y < c.h) c.px[y * c.w + x] = colour;
};
const blit = (c: Canvas, px: Pixels, x0: number, y0: number, scale = 1): void => {
  px.forEach((colour, i) => {
    if (!colour) return;
    const x = i % SIZE;
    const y = Math.floor(i / SIZE);
    for (let sy = 0; sy < scale; sy += 1) for (let sx = 0; sx < scale; sx += 1) put(c, x0 + x * scale + sx, y0 + y * scale + sy, colour);
  });
};
const text = (c: Canvas, s: string, x0: number, y0: number, colour = TEXT): void => {
  let x = x0;
  for (const ch of s) {
    const glyph = glyphFor(ch);
    glyph.forEach((row, gy) => [...row].forEach((bit, gx) => bit === '1' && put(c, x + gx, y0 + gy, colour)));
    x += (glyph[0]?.length ?? 3) + 1;
  }
};
const hline = (c: Canvas, x0: number, x1: number, y: number, colour = GUIDE): void => {
  for (let x = x0; x <= x1; x += 1) put(c, x, y, colour);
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
const chunk = (type: string, body: Buffer): Buffer => {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(body.length);
  const typed = Buffer.concat([Buffer.from(type, 'ascii'), body]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(typed));
  return Buffer.concat([length, typed, crc]);
};
const save = (c: Canvas, name: string, scale = 1): string => {
  const w = c.w * scale;
  const h = c.h * scale;
  const raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const colour = c.px[Math.floor(y / scale) * c.w + Math.floor(x / scale)] ?? BG;
      const o = y * (w * 3 + 1) + 1 + x * 3;
      raw[o] = Number.parseInt(colour.slice(1, 3), 16);
      raw[o + 1] = Number.parseInt(colour.slice(3, 5), 16);
      raw[o + 2] = Number.parseInt(colour.slice(5, 7), 16);
    }
  }
  const header = Buffer.alloc(13);
  header.writeUInt32BE(w, 0);
  header.writeUInt32BE(h, 4);
  header[8] = 8;
  header[9] = 2;
  const png = Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', header), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
  const path = join(OUT, name);
  writeFileSync(path, png);
  return path;
};

// The owners as drawn, recoloured into the palette as the game does.
const ownerPixels = (id: OwnerId, view: View, anim: Anim = 'idle', frame = 0): Pixels =>
  (OWNER_FRAMES[id][view][anim][frame] ?? []).flatMap((row) => [...row].map((ch) => (ch === '.' ? null : nearest(OWNER_PALETTE[ch] ?? '#090d20'))));

interface Figure {
  label: string;
  se: Pixels;
  ne: Pixels;
}

const report: string[] = [];
const sheetFor = (label: string, person: Person): ReturnType<typeof composePerson> => {
  const sheet = composePerson(person);
  report.push(
    `${label}: ${sheet.colours} colours${sheet.colours > sheet.folded ? ` folded to ${sheet.folded}` : ''}${sheet.offPalette.length ? `, off palette ${sheet.offPalette.join(' ')}` : ''}`,
  );
  return sheet;
};
const figure = (label: string, person: Person, anim: Anim = 'idle', frame = 0): Figure => {
  const sheet = sheetFor(label, person);
  return { label, se: sheet.frames.SE[anim][frame] ?? [], ne: sheet.frames.NE[anim][frame] ?? [] };
};

mkdirSync(OUT, { recursive: true });

// people.png
const people = crowd(60, 7);
const perBase = (base: Person['base']): Person[] => people.filter((p) => p.base === base).slice(0, 2);
const owners: Figure[] = (['promoter', 'dj', 'ex-bouncer'] as const).map((id) => ({
  label: id === 'ex-bouncer' ? 'Bouncer' : id === 'dj' ? 'DJ' : 'Promoter',
  se: ownerPixels(id, 'SE'),
  ne: ownerPixels(id, 'NE'),
}));
const classLabel = (id: string): string => `${id === 'trustfund' ? 'Trust fund' : id === 'dj' ? 'DJ' : `${id[0]?.toUpperCase() ?? ''}${id.slice(1)}`} class`;
const figures: Figure[] = [
  ...owners,
  ...perBase('slim').map((p, i) => figure(`Slim ${i + 1}`, p)),
  ...perBase('medium').map((p, i) => figure(`Medium ${i + 1}`, p)),
  ...perBase('stocky').map((p, i) => figure(`Stocky ${i + 1}`, p)),
  ...Object.entries(CLASS_CAST).map(([id, p]) => figure(classLabel(id), p)),
];
const lineup = (list: readonly Figure[], title: string, name: string): void => {
  const step = 4 * SIZE + 8;
  const w = Math.max(list.length * step + 8, title.length * 6 + 16);
  const c = canvas(w, 24 + 40 + 2 * (4 * SIZE + 20) + 10);
  text(c, title, 8, 4);
  const trueY = 18;
  list.forEach((f, i) => {
    const x = 8 + i * step;
    blit(c, f.se, x, trueY);
    blit(c, f.ne, x + SIZE + 4, trueY);
  });
  hline(c, 0, w - 1, trueY + 30);
  const rowY = [trueY + 40, trueY + 40 + 4 * SIZE + 20];
  (['se', 'ne'] as const).forEach((key, r) => {
    const y = rowY[r] ?? 0;
    hline(c, 0, w - 1, y + 4 * 30);
    list.forEach((f, i) => {
      blit(c, f[key], 8 + i * step, y, 4);
      if (r === 1) text(c, f.label, 8 + i * step, y + 4 * SIZE + 4);
    });
    text(c, key.toUpperCase(), 1, y);
  });
  report.unshift(`${name}: ${save(c, name, 2)}`);
};
lineup(figures, 'Owners, then two people per base, then one per class. True size, then 4x SE and NE. Line = soles (row 28) and outline (row 29).', 'people.png');
{
  const short: Figure[] = [
    ...owners,
    figure('Medium, outfit 1', { ...STAFF_CAST.bartender2, base: 'medium', prop: 'none' }),
    figure('Medium, outfit 2', { ...STAFF_CAST.bartender2, base: 'medium', skin: 4, hair: 'afro', hairColour: 'black', top: 'jacket', topColour: 'olive', topColour2: 'cream', bottom: 'trousers', bottomColour: 'charcoal', prop: 'drink' }),
    figure('Host', STAFF_CAST.host),
    figure('Door bouncer', STAFF_CAST.bouncer),
  ];
  lineup(short, 'Revised shaping: owners, medium base in two outfits, host and door bouncer. Idle frame 1.', 'people-short.png');
}

lineup(
  HAIR_IDS.map((hair, i) => figure(hair, { ...STAFF_CAST.bartender2, base: (['slim', 'medium', 'stocky'] as const)[i % 3] ?? 'medium', hair, hairColour: (['brown', 'black', 'ginger', 'blonde', 'pink'] as const)[i % 5] ?? 'brown', top: 'tee', topColour: 'grey', prop: 'none' })),
  'Every hair style at 4x, SE and NE, across the three bases.',
  'hair.png',
);

// anims.png: every frame of one person per base, SE and NE, with the owners' own frames above.
{
  const step = SIZE * 4 + 4;
  const rows: { label: string; frames: Pixels[] }[] = [];
  (['promoter', 'dj', 'ex-bouncer'] as const).forEach((id) => {
    rows.push({ label: `${id} SE (owner)`, frames: ANIMS.flatMap((a) => [0, 1, 2, 3].map((f) => ownerPixels(id, 'SE', a, f))) });
  });
  (['slim', 'medium', 'stocky'] as const).forEach((base) => {
    const p = perBase(base)[0];
    if (!p) return;
    const sheet = composePerson(p);
    (['SE', 'NE'] as const).forEach((view) => rows.push({ label: `${base} ${view}`, frames: ANIMS.flatMap((a) => [...sheet.frames[view][a]]) }));
  });
  const c = canvas(16 * step + 8, rows.length * (SIZE * 4 + 14) + 22);
  text(c, 'idle 380 160 380 240 / walk 140 x4 / dance 180 x4 / select 260 180 440 220 (ms)', 8, 4);
  rows.forEach((row, r) => {
    const y = 18 + r * (SIZE * 4 + 14);
    text(c, row.label, 8, y);
    hline(c, 0, c.w - 1, y + 10 + 4 * 30);
    row.frames.forEach((px, i) => blit(c, px, 8 + i * step, y + 10, 4));
  });
  report.unshift(`anims.png: ${save(c, 'anims.png')}`);
}

// parts.png: every part on one medium body, SE above NE.
{
  const base: Person = { ...STAFF_CAST.bartender2, hair: 'crop', hairColour: 'brown', top: 'tee', topColour: 'violet', topColour2: 'cream', bottomColour: 'charcoal', shoes: 'white', prop: 'none' };
  const groups: { title: string; people: { label: string; p: Person }[] }[] = [
    { title: 'Hair', people: HAIR_IDS.map((h) => ({ label: h, p: { ...base, hair: h, hairColour: 'ginger' } })) },
    { title: 'Hats', people: HAT_IDS.filter((h) => h !== 'none').map((h) => ({ label: h, p: { ...base, hat: h, hatColour: 'gold' } })) },
    { title: 'Tops', people: TOP_IDS.map((t) => ({ label: t, p: { ...base, top: t } })) },
    { title: 'Bottoms', people: BOTTOM_IDS.map((b) => ({ label: b, p: { ...base, bottom: b } })) },
    {
      title: 'Props',
      people: (['drink', 'phone', 'passes', 'headphones', 'earpiece', 'bottle', 'card', 'glowstick', 'selfie'] as PropId[]).map((prop) => ({ label: prop, p: { ...base, prop } })),
    },
  ];
  const step = SIZE * 4 + 8;
  const cols = Math.max(...groups.map((g) => g.people.length));
  const groupH = 2 * (SIZE * 4 + 4) + 24;
  const c = canvas(cols * step + 8, groups.length * groupH + 8);
  groups.forEach((g, gi) => {
    const y = 4 + gi * groupH;
    text(c, g.title, 8, y);
    g.people.forEach(({ label, p }, i) => {
      const sheet = composePerson(p);
      const x = 8 + i * step;
      blit(c, sheet.frames.SE.idle[0] ?? [], x, y + 10, 4);
      blit(c, sheet.frames.NE.idle[0] ?? [], x, y + 14 + SIZE * 4, 4);
      text(c, label, x, y + 2 * (SIZE * 4) + 14);
    });
  });
  report.unshift(`parts.png: ${save(c, 'parts.png')}`);
}

// room.png: a crowded floor at 1:1 on the 195-wide stage, everyone sorted by their feet.
{
  const W = 195;
  const H = 150;
  const c = canvas(W, H, '#13152e');
  for (let y = 40; y < H; y += 1) for (let x = 0; x < W; x += 1) put(c, x, y, (Math.floor(x / 8) + Math.floor((y - 40) / 8)) % 2 ? '#211c3e' : '#2e2463');
  hline(c, 0, W - 1, 40, '#4c3668');
  const room = crowd(26, 42);
  const spots: { p: Person; x: number; y: number; view: View; flip: boolean; anim: Anim; frame: number }[] = [];
  room.forEach((p, i) => {
    const row = Math.floor(i / 7);
    const col = i % 7;
    const x = 14 + col * 27 + (row % 2) * 12;
    const y = 58 + row * 22;
    const view: View = (i * 5) % 7 < 2 ? 'NE' : 'SE';
    spots.push({ p, x, y, view, flip: (i * 3) % 5 < 2, anim: i % 3 === 0 ? 'idle' : 'dance', frame: i % 4 });
  });
  spots.push({ p: STAFF_CAST.bouncer, x: 180, y: 70, view: 'SE', flip: true, anim: 'idle', frame: 0 });
  spots.push({ p: STAFF_CAST.dj, x: 98, y: 44, view: 'SE', flip: false, anim: 'dance', frame: 1 });
  spots
    .sort((a, b) => a.y - b.y)
    .forEach((s) => {
      const frame = composePerson(s.p).frames[s.view][s.anim][s.frame] ?? [];
      const px = s.flip ? mirror(frame) : frame;
      const pivotX = s.flip ? SIZE - 1 - 16 : 16;
      blit(c, px, s.x - pivotX, s.y - 30);
    });
  const badNeighbours = room.slice(1).filter((p, i) => {
    const before = room[i];
    return before ? !isNeighbourOk(before, p) : false;
  }).length;
  // Nothing may touch the frame's top row except outline: hair or a hat there has lost its outline.
  const clipped: string[] = [];
  BASE_IDS.forEach((b) =>
    HAIR_IDS.forEach((hair) =>
      HAT_IDS.forEach((hat) => {
        const sheet = composePerson({ ...STAFF_CAST.bartender2, base: b, hair, hat, prop: 'none' });
        const bad = (['SE', 'NE'] as const).some((v) => ANIMS.some((a) => sheet.frames[v][a].some((px) => px.slice(0, SIZE).some((c) => c !== null && c !== OUTLINE))));
        if (bad) clipped.push(`${b}/${hair}/${hat}`);
      }),
    ),
  );
  report.push(`top row: ${clipped.length ? `clipped ${clipped.join(' ')}` : 'no part clipped'}`);
  report.push(`room: ${room.length} crowd, ${badNeighbours} neighbour clashes, ${room.filter(usesReserved).length} in reserved colours`);
  report.unshift(`room.png (2x): ${save(c, 'room.png', 2)}`, `room-4x.png: ${save(c, 'room-4x.png', 4)}`);
}

// acts.png: each class's select act, four frames, and the cleaner standing and sweeping. True size
// on the left, then 4x. Any frame with a coloured pixel on its edge has lost its outline.
{
  const rows: { label: string; frames: Pixels[]; owner?: boolean }[] = Object.entries(CLASS_CAST).map(([id, p]) => ({ label: classLabel(id).replace(' class', ''), frames: [...sheetFor(`${id} act`, p).frames.SE.select], owner: p.owner !== undefined }));
  const cleaner = sheetFor('cleaner', STAFF_CAST.cleaner);
  rows.push({ label: 'Cleaner sweeping', frames: [...cleaner.frames.SE.walk] });
  rows.push({ label: 'Cleaner still', frames: [cleaner.frames.SE.idle[0] ?? []] });
  const step = SIZE * 4 + 4;
  const left = 4 * (SIZE + 2) + 12;
  const rowH = SIZE * 4 + 14;
  const c = canvas(left + 4 * step + 8, rows.length * rowH + 22);
  text(c, 'Select acts, SE: 260 180 440 220 ms. Cleaner walk 225 ms a frame (scene time slowed).', 8, 4);
  const edged: string[] = [];
  rows.forEach((row, r) => {
    const y = 18 + r * rowH;
    text(c, row.label, 8, y);
    hline(c, 0, c.w - 1, y + 10 + 4 * 30);
    row.frames.forEach((px, i) => {
      blit(c, px, 8 + i * (SIZE + 2), y + 40);
      blit(c, px, left + i * step, y + 10, 4);
      const edge = px.some((col, k) => col !== null && col !== OUTLINE && (k < SIZE || k % SIZE === 0 || k % SIZE === SIZE - 1));
      if (edge && !row.owner) edged.push(`${row.label} ${i}`);
    });
  });
  report.push(`acts edge (generated people; owners are as drawn): ${edged.length ? `outline lost on ${edged.join(', ')}` : 'every frame inside its outline'}`);
  report.unshift(`acts.png: ${save(c, 'acts.png', 2)}`);
}

// owners.png: each class owner as drawn, then with two recolours, every SE frame then NE idle at 4x.
{
  const recolours: readonly { label: string; recolour: Recolour }[] = [
    { label: 'as drawn', recolour: {} },
    { label: 'blonde, green, cream, skin 4', recolour: { hair: 'blonde', top: 'green', bottoms: 'cream', skin: 4 } },
    { label: 'violet, gold, plum, skin 0', recolour: { hair: 'violet', top: 'gold', bottoms: 'plum', skin: 0 } },
  ];
  const rows: { label: string; frames: Pixels[] }[] = [];
  Object.entries(CLASS_CAST)
    .filter(([, p]) => p.owner)
    .forEach(([id, p]) =>
      recolours.forEach(({ label, recolour }) => {
        const sheet = sheetFor(`${id} owner ${label}`, { ...p, recolour });
        rows.push({ label: `${classLabel(id)}: ${label}`, frames: [...ANIMS.flatMap((a) => [...sheet.frames.SE[a]]), sheet.frames.NE.idle[0] ?? []] });
      }),
    );
  const step = SIZE * 4 + 4;
  const rowH = SIZE * 4 + 14;
  const c = canvas(17 * step + 8, rows.length * rowH + 22);
  text(c, 'Owners recoloured by slot: idle, walk, dance, select (SE), then NE idle.', 8, 4);
  rows.forEach((row, r) => {
    const y = 18 + r * rowH;
    text(c, row.label, 8, y);
    row.frames.forEach((px, i) => blit(c, px, 8 + i * step, y + 10, 4));
  });
  report.unshift(`owners.png: ${save(c, 'owners.png')}`);
}

console.log(report.join('\n'));
