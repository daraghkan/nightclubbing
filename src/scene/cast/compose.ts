// Pixel art: Copyright (c) 2026 Daragh Kan. All rights reserved. Not covered by the AGPL; see TRADEMARKS.md.
// Builds a generated person's frame from a body base and parts, in the bible's layer order: body
// and face, bottoms, top, hair, hat, prop. Then the outer outline, then the 16-colour check. Pure
// pixel arrays in and out, so the game and the review sheet script draw the same thing.

import { capColours, inPalette } from '../../ui/palette';
import { ANIMS, POSES, SIZE, bodyFrame } from './body';
import type { Anim, BaseId, Cell, View } from './body';
import { BOTTOMS, HAIRS, HATS, PROPS, TOPS } from './parts';
import type { BottomId, Grid, HairId, HatId, PropId, TopId } from './parts';
import { ownerSheet } from './ownerLook';
import type { OwnerId, Recolour } from './ownerLook';
import { CLOTH, HAIR, OUTLINE, SHOES, SKINS, shade } from './ramps';
import type { ClothId, HairColourId, Ramp, ShoeId } from './ramps';

export interface Person {
  base: BaseId;
  // Position in SKINS, 0 deepest to 5 lightest.
  skin: number;
  hair: HairId;
  hairColour: HairColourId;
  hat: HatId;
  hatColour: ClothId;
  top: TopId;
  topColour: ClothId;
  // The second ramp a two-colour top uses (the tee under a jacket, the stripes).
  topColour2: ClothId;
  bottom: BottomId;
  bottomColour: ClothId;
  shoes: ShoeId;
  prop: PropId;
  // A designed owner shown instead of the generated person, recoloured only (ownerLook.ts).
  owner?: OwnerId;
  recolour?: Recolour;
}

export type Pixels = (string | null)[];

export const MAX_COLOURS = 16;

const stampGrid = (
  out: Pixels,
  grid: Grid,
  ox: number,
  oy: number,
  colour: (ch: string) => string | null,
  keep?: (x: number, y: number) => boolean,
): void => {
  grid.forEach((row, ry) => {
    [...row].forEach((ch, rx) => {
      if (ch === '.') return;
      const x = ox + rx;
      const y = oy + ry;
      if (x < 0 || x >= SIZE || y < 0 || y >= SIZE) return;
      if (keep && !keep(x, y)) return;
      const c = colour(ch);
      if (c) out[y * SIZE + x] = c;
    });
  });
};

// Grid letters for parts: a shadow, b base, c light, d highlight. o is the outline colour.
const partColour =
  (ramp: Ramp) =>
  (ch: string): string | null => {
    if (ch === 'o') return OUTLINE;
    const step = 'abcd'.indexOf(ch);
    return step < 0 ? null : shade(ramp, step);
  };

// The outer outline: every clear pixel touching the figure on a side becomes the outline colour.
export const outline = (px: Pixels): Pixels => {
  const out = [...px];
  for (let y = 0; y < SIZE; y += 1) {
    for (let x = 0; x < SIZE; x += 1) {
      if (px[y * SIZE + x]) continue;
      const near = [
        [x - 1, y],
        [x + 1, y],
        [x, y - 1],
        [x, y + 1],
      ].some(([nx = -1, ny = -1]) => nx >= 0 && nx < SIZE && ny >= 0 && ny < SIZE && px[ny * SIZE + nx]);
      if (near) out[y * SIZE + x] = OUTLINE;
    }
  }
  return out;
};

export const coloursIn = (px: Pixels): Set<string> => new Set(px.filter((c): c is string => c !== null));

export interface Frame {
  pixels: Pixels;
  // The hand and head anchors after the pose, for a game that wants to hang things on them.
  anchors: ReturnType<typeof bodyFrame>['anchors'];
}

export const composeFrame = (person: Person, anim: Anim, frame: number, view: View): Frame => {
  const pose = POSES[anim][frame % 4] ?? POSES.idle[0];
  if (!pose) throw new Error('No pose');
  const top = TOPS[person.top];
  const bottom = BOTTOMS[person.bottom];
  const prop = PROPS[person.prop];
  const posed = prop.pose ? prop.pose(anim, frame, pose) : pose;
  const body = bodyFrame(person.base, view, posed, { sleeves: top.sleeves, hem: top.hem, flare: top.flare, highNeck: top.highNeck, legs: bottom.legs });
  const skin = SKINS[person.skin] ?? SKINS[3];
  if (!skin) throw new Error('No skin');
  const main = CLOTH[person.topColour];
  const second = CLOTH[person.topColour2];
  const legs = CLOTH[person.bottomColour];
  const shoes = SHOES[person.shoes];
  const { torso } = body.anchors;

  // Body and face, bottoms and top, by region.
  const pixels: Pixels = body.cells.map((cell: Cell | null, i): string | null => {
    if (!cell) return null;
    const x = i % SIZE;
    const y = Math.floor(i / SIZE);
    switch (cell.region) {
      case 'skin':
        return shade(skin, Math.min(cell.step, 2));
      case 'eye':
        return OUTLINE;
      case 'hips':
      case 'leg':
        return shade(legs, cell.step);
      case 'shoe':
        return shade(shoes, Math.min(cell.step, 1));
      case 'sole':
        return shade(shoes, 2);
      case 'torso':
      case 'sleeve': {
        const which = top.pattern({ x: x - torso.x0, y: y - torso.top, w: torso.x1 - torso.x0 + 1, region: cell.region, view });
        if (which === 'skin') return shade(skin, Math.min(cell.step, 2));
        const ramp = which === 'second' ? second : main;
        const step = which === 'line' ? 0 : cell.step;
        return shade(ramp, step);
      }
    }
  });

  // Hair, then hat. A hat hides the hair that would poke out above it.
  const head = body.anchors.head;
  const hat = HATS[person.hat];
  const hair = HAIRS[person.hair][view];
  const hatTop = hat ? head.y + hat.hides : -1;
  stampGrid(pixels, hair.grid, head.x + hair.x, head.y + hair.y, partColour(HAIR[person.hairColour]), (_, y) => y >= hatTop);
  if (hat) {
    const art = hat[view];
    stampGrid(pixels, art.grid, head.x + art.x, head.y + art.y, partColour(CLOTH[person.hatColour]));
  }

  // Props, at a hand or on the head.
  prop.art(anim, frame, view).forEach((art) => {
    const anchor = art.anchor === 'head' ? head : art.anchor === 'handL' ? body.anchors.handL : body.anchors.handR;
    stampGrid(pixels, art.grid, anchor.x + art.x, anchor.y + art.y, (ch) => art.colours[ch] ?? null);
  });

  return { pixels: outline(pixels), anchors: body.anchors };
};

export const mirror = (px: Pixels): Pixels => px.map((_, i) => px[Math.floor(i / SIZE) * SIZE + (SIZE - 1 - (i % SIZE))] ?? null);

export interface Sheet {
  frames: Readonly<Record<View, Readonly<Record<Anim, readonly Pixels[]>>>>;
  // Colours before and after folding down to the 16-colour limit.
  colours: number;
  folded: number;
  offPalette: readonly string[];
}

// Every frame of a person, SE and NE. If the outfit needs more than 16 colours, the least used fold
// into their nearest neighbours once for the whole person, so no colour flickers between frames.
export const composePerson = (person: Person): Sheet => {
  if (person.owner) return ownerSheet({ ...person, owner: person.owner });
  const views: readonly View[] = ['SE', 'NE'];
  const raw = views.flatMap((view) => ANIMS.flatMap((anim) => [0, 1, 2, 3].map((f) => composeFrame(person, anim, f, view).pixels)));
  const all = raw.flat();
  const colours = coloursIn(all).size;
  const fitted = colours > MAX_COLOURS ? capColours(all, MAX_COLOURS, OUTLINE) : all;
  const per = SIZE * SIZE;
  const frame = (n: number): Pixels => fitted.slice(n * per, (n + 1) * per);
  const byView = (v: number): Record<Anim, Pixels[]> => {
    const out = {} as Record<Anim, Pixels[]>;
    ANIMS.forEach((anim, a) => {
      out[anim] = [0, 1, 2, 3].map((f) => frame(v * 16 + a * 4 + f));
    });
    return out;
  };
  return {
    frames: { SE: byView(0), NE: byView(1) },
    colours,
    folded: coloursIn(fitted).size,
    offPalette: [...coloursIn(fitted)].filter((c) => !inPalette(c)),
  };
};
