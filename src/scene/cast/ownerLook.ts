// Pixel art: Copyright (c) 2026 Daragh Kan. All rights reserved. Not covered by the AGPL; see TRADEMARKS.md.
// Designed owners as class figures. A class with an owner shows the owner's own frames (idle, walk,
// dance and select, SE and NE) instead of a generated person. An owner can only be recoloured: each
// slot (hair, top, bottoms, skin) names the pack letters it covers and the ramp step each takes,
// optionally limited to a band of rows where two slots share a colour (the Promoter's pink hair and
// pink jacket). A slot left unset keeps the owner exactly as drawn. Props that share a colour with a
// slot are listed as stamps (the letter rows of the prop): wherever a stamp matches, those pixels
// keep their drawn colours.
//
// To add or replace an owner: run `pnpm import-owners <pack dir>`, which writes its frames and
// palette to cast/owners/<id>.ts, then add an entry to OWNER_DEFS with its slots, and name it for its
// class in CLASS_OWNER (cast.ts).

import { capColours, inPalette, nearest } from '../../ui/palette';
import { OWNER_FRAMES, OWNER_PALETTE } from '../ownerFrames';
import type { OwnerAnim, OwnerFrameSet } from '../ownerFrames';
import { ANIMS, SIZE } from './body';
import type { Anim, View } from './body';
import type { Person, Pixels, Sheet } from './compose';
import { CLOTH, HAIR, OUTLINE, SKINS, shade } from './ramps';
import { FRAMES as bartenderFrames, PALETTE as bartenderPalette } from './owners/bartender';
import { FRAMES as influencerFrames, PALETTE as influencerPalette } from './owners/influencer';
import { FRAMES as raverFrames, PALETTE as raverPalette } from './owners/raver';
import { FRAMES as trustFundKidFrames, PALETTE as trustFundKidPalette } from './owners/trust-fund-kid';
import type { ClothId, HairColourId, Ramp } from './ramps';

const MAX_COLOURS = 16;

export type Slot = 'hair' | 'top' | 'bottoms' | 'skin';
export const SLOTS: readonly Slot[] = ['hair', 'top', 'bottoms', 'skin'];

// A recolour: a ramp per slot. Unset slots keep the owner's own colours.
export interface Recolour {
  hair?: HairColourId;
  top?: ClothId;
  bottoms?: ClothId;
  skin?: number;
}

interface SlotDef {
  // Pack letter to ramp step (0 shadow, 1 base, 2 light, 3 highlight).
  steps: Readonly<Record<string, number>>;
  // Only pixels on these rows (inclusive), where a colour is shared with another slot.
  rows?: readonly [number, number];
  // The letter whose colour stands for the slot as drawn (for the swatch and for old saves).
  base: string;
}

export interface OwnerDef {
  frames: OwnerFrameSet;
  palette: Readonly<Record<string, string>>;
  slots: Readonly<Partial<Record<Slot, SlotDef>>>;
  props?: readonly (readonly string[])[];
}

export const OWNER_DEFS = {
  promoter: {
    frames: OWNER_FRAMES.promoter,
    palette: OWNER_PALETTE,
    slots: {
      hair: { steps: { d: 0, e: 0, f: 1, g: 2 }, rows: [0, 15], base: 'f' },
      top: { steps: { e: 0, f: 1, g: 2 }, rows: [16, 31], base: 'f' },
      bottoms: { steps: { b: 1 }, rows: [20, 31], base: 'b' },
      skin: { steps: { h: 0, i: 1, j: 2 }, base: 'i' },
    },
  },
  dj: {
    frames: OWNER_FRAMES.dj,
    palette: OWNER_PALETTE,
    slots: {
      hair: { steps: { z: 0, A: 1, B: 2 }, rows: [0, 11], base: 'A' },
      top: { steps: { t: 0, u: 1, v: 2 }, base: 'u' },
      bottoms: { steps: { b: 1, d: 2 }, rows: [24, 31], base: 'b' },
      skin: { steps: { k: 0, l: 1, m: 2 }, base: 'l' },
    },
  },
  // Bald: no hair slot.
  'ex-bouncer': {
    frames: OWNER_FRAMES['ex-bouncer'],
    palette: OWNER_PALETTE,
    slots: {
      top: { steps: { q: 0, r: 1, s: 2 }, rows: [0, 23], base: 'r' },
      bottoms: { steps: { q: 0, r: 1, s: 2, b: 0 }, rows: [24, 31], base: 'r' },
      skin: { steps: { k: 0, l: 1, m: 2 }, base: 'l' },
    },
  },
  bartender: {
    frames: bartenderFrames,
    palette: bartenderPalette,
    slots: {
      hair: { steps: { d: 0, f: 1, i: 2 }, base: 'f' },
      top: { steps: { b: 0, c: 1, e: 2 }, rows: [0, 24], base: 'c' },
      bottoms: { steps: { b: 1, e: 2 }, rows: [25, 31], base: 'b' },
      skin: { steps: { h: 0, l: 1, o: 2 }, base: 'o' },
    },
  },
  // The gold card shares the hair's golds and the skin's light tone.
  'trust-fund-kid': {
    frames: trustFundKidFrames,
    palette: trustFundKidPalette,
    slots: {
      hair: { steps: { f: 0, l: 1, p: 2 }, base: 'l' },
      top: { steps: { e: 0, j: 1, o: 2 }, base: 'j' },
      bottoms: { steps: { c: 0, g: 1 }, base: 'g' },
      skin: { steps: { d: 0, i: 1, m: 2 }, rows: [0, 27], base: 'm' },
    },
    props: [['mpp', 'mlf']],
  },
  // A cap, no hair showing: no hair slot. The beard shares the trousers' dark.
  raver: {
    frames: raverFrames,
    palette: raverPalette,
    slots: {
      top: { steps: { g: 0, k: 1, n: 2 }, base: 'k' },
      bottoms: { steps: { c: 1, e: 2, h: 2 }, rows: [24, 31], base: 'c' },
      skin: { steps: { f: 0, i: 1, m: 2 }, base: 'm' },
    },
  },
  influencer: {
    frames: influencerFrames,
    palette: influencerPalette,
    slots: {
      hair: { steps: { d: 0, g: 1, j: 2 }, base: 'g' },
      top: { steps: { i: 0, l: 1, o: 2 }, base: 'l' },
      bottoms: { steps: { b: 0, c: 1 }, base: 'c' },
      skin: { steps: { h: 0, k: 1, m: 2 }, base: 'm' },
    },
  },
} as const satisfies Readonly<Record<string, OwnerDef>>;

export type OwnerId = keyof typeof OWNER_DEFS;

const defOf = (owner: OwnerId): OwnerDef => OWNER_DEFS[owner];

export const slotRamp = (slot: Slot, recolour: Recolour): Ramp | null => {
  switch (slot) {
    case 'hair':
      return recolour.hair ? HAIR[recolour.hair] : null;
    case 'top':
      return recolour.top ? CLOTH[recolour.top] : null;
    case 'bottoms':
      return recolour.bottoms ? CLOTH[recolour.bottoms] : null;
    case 'skin':
      return recolour.skin === undefined ? null : (SKINS[recolour.skin] ?? null);
  }
};

export const ownerSlots = (owner: OwnerId): readonly Slot[] => SLOTS.filter((s) => defOf(owner).slots[s] !== undefined);

// The colour of a slot as the owner is drawn, in the 64-colour palette.
export const ownerColour = (owner: OwnerId, slot: Slot): string | null => {
  const def = defOf(owner);
  const s = def.slots[slot];
  return s ? nearest(def.palette[s.base] ?? '#090d20') : null;
};

// The pixels covered by any prop stamp in a frame.
const propPixels = (rows: readonly string[], stamps: readonly (readonly string[])[]): Set<number> => {
  const out = new Set<number>();
  for (const stamp of stamps) {
    const w = stamp[0]?.length ?? 0;
    for (let y = 0; y + stamp.length <= rows.length; y += 1) {
      for (let x = 0; x + w <= SIZE; x += 1) {
        if (stamp.every((line, dy) => rows[y + dy]?.slice(x, x + w) === line)) {
          stamp.forEach((line, dy) => [...line].forEach((_, dx) => out.add((y + dy) * SIZE + x + dx)));
        }
      }
    }
  }
  return out;
};

const ownerPixels = (owner: OwnerId, recolour: Recolour, view: View, anim: Anim, frame: number): Pixels => {
  const def = defOf(owner);
  const rows = def.frames[view][anim as OwnerAnim][frame % 4] ?? [];
  const swaps = ownerSlots(owner).flatMap((slot) => {
    const ramp = slotRamp(slot, recolour);
    const s = def.slots[slot];
    return ramp && s ? [{ ramp, s }] : [];
  });
  const fixed = propPixels(rows, def.props ?? []);
  const out: Pixels = Array.from({ length: SIZE * SIZE }, () => null);
  rows.forEach((row, y) => {
    [...row].forEach((ch, x) => {
      if (ch === '.' || x >= SIZE || y >= SIZE) return;
      const swap = fixed.has(y * SIZE + x) ? undefined : swaps.find(({ s }) => s.steps[ch] !== undefined && (!s.rows || (y >= s.rows[0] && y <= s.rows[1])));
      out[y * SIZE + x] = swap ? shade(swap.ramp, swap.s.steps[ch] ?? 1) : nearest(def.palette[ch] ?? '#090d20');
    });
  });
  return out;
};

// Every frame of an owner figure, in the same shape as a generated person's sheet. A recolour
// that takes the owner past 16 colours folds the least used into their neighbours, as people do.
export const ownerSheet = (person: Person & { owner: OwnerId }): Sheet => {
  const recolour = person.recolour ?? {};
  const views: readonly View[] = ['SE', 'NE'];
  const raw = views.flatMap((view) => ANIMS.flatMap((anim) => [0, 1, 2, 3].map((f) => ownerPixels(person.owner, recolour, view, anim, f))));
  const all = raw.flat();
  const count = (px: Pixels): number => new Set(px.filter((c) => c !== null)).size;
  const colours = count(all);
  const fitted = colours > MAX_COLOURS ? capColours(all, MAX_COLOURS, OUTLINE) : all;
  const per = SIZE * SIZE;
  const byView = (v: number): Record<Anim, Pixels[]> => {
    const out = {} as Record<Anim, Pixels[]>;
    ANIMS.forEach((anim, a) => {
      out[anim] = [0, 1, 2, 3].map((f) => fitted.slice((v * 16 + a * 4 + f) * per, (v * 16 + a * 4 + f + 1) * per));
    });
    return out;
  };
  const used = new Set(fitted.filter((c): c is string => c !== null));
  return { frames: { SE: byView(0), NE: byView(1) }, colours, folded: used.size, offPalette: [...used].filter((c) => !inPalette(c)) };
};
