
import type { ClassId } from './data/classes';
import { CLASS_CAST, CLASS_OWNER } from './scene/cast/cast';
import type { Person } from './scene/cast/compose';
import { SLOTS, ownerColour, ownerSlots, slotRamp } from './scene/cast/ownerLook';
import type { Recolour, Slot } from './scene/cast/ownerLook';
import { CLOTH, HAIR, SKINS } from './scene/cast/ramps';
import type { ClothId, HairColourId, Ramp } from './scene/cast/ramps';

// A look is its class plus colour choices. The class decides the figure: a designed owner or a
// generated person, its shape and its prop never change. The player picks a preset ramp for each
// slot (hair, top, bottoms, skin), or keeps the class's own colours. Saved as the choices (v: 3);
// saves from before map to the nearest preset when read.
export type Choices = Recolour;

export interface LookSpec extends Person {
  v: 3;
  choices: Choices;
}

export type { Slot };

// About six preset ramps per slot, never police blue, rival red or DJ teal (art bible section 4).
export const PRESETS = {
  hair: ['black', 'brown', 'blonde', 'pink', 'violet', 'platinum'],
  top: ['black', 'cream', 'pink', 'violet', 'gold', 'green'],
  bottoms: ['black', 'charcoal', 'cream', 'khaki', 'plum', 'brown'],
  skin: [0, 1, 2, 3, 4, 5],
} as const satisfies { hair: readonly HairColourId[]; top: readonly ClothId[]; bottoms: readonly ClothId[]; skin: readonly number[] };

export type SlotValue = string | number;

// The slots a class's figure can recolour.
export const slotsOf = (id: ClassId): readonly Slot[] => {
  const owner = CLASS_OWNER[id];
  return owner ? ownerSlots(owner) : SLOTS;
};

// The base colour of a slot's ramp, for swatches.
export const presetColour = (slot: Slot, value: SlotValue): string => {
  const ramp = slotRamp(slot, { [slot]: value } as Choices);
  return ramp?.[1] ?? '#090d20';
};

// The colour of a slot as the class wears it.
export const ownColour = (id: ClassId, slot: Slot): string => {
  const owner = CLASS_OWNER[id];
  if (owner) return ownerColour(owner, slot) ?? '#090d20';
  const p = CLASS_CAST[id];
  const own: Choices = { hair: p.hairColour, top: p.topColour, bottoms: p.bottomColour, skin: p.skin };
  return presetColour(slot, own[slot] ?? 0);
};

// The class's look with the choices applied.
export const lookFor = (id: ClassId, choices: Choices): LookSpec => {
  const allowed = slotsOf(id);
  const kept: Choices = Object.fromEntries(Object.entries(choices).filter(([slot, v]) => v !== undefined && allowed.includes(slot as Slot))) as Choices;
  const base = CLASS_CAST[id];
  if (base.owner) return { ...base, recolour: kept, choices: kept, v: 3 };
  return {
    ...base,
    hairColour: kept.hair ?? base.hairColour,
    topColour: kept.top ?? base.topColour,
    bottomColour: kept.bottoms ?? base.bottomColour,
    skin: kept.skin ?? base.skin,
    choices: kept,
    v: 3,
  };
};

export const classSpec = (id: ClassId): LookSpec => lookFor(id, {});

// Sets one slot; undefined goes back to the class's own colour.
export const withChoice = (id: ClassId, spec: LookSpec, slot: Slot, value: SlotValue | undefined): LookSpec => {
  const choices: Choices = { ...spec.choices };
  if (value === undefined) delete choices[slot];
  else Object.assign(choices, { [slot]: value });
  return lookFor(id, choices);
};

// A short stable key for a look, for sprite caches.
export const lookKey = (spec: Person): string => {
  const text = JSON.stringify([spec.base, spec.skin, spec.hair, spec.hairColour, spec.hat, spec.hatColour, spec.top, spec.topColour, spec.topColour2, spec.bottom, spec.bottomColour, spec.shoes, spec.prop, spec.owner ?? '', spec.recolour ?? {}]);
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);
  return `p${(h >>> 0).toString(36)}`;
};

const HEX = /^#[0-9a-f]{6}$/i;

const rgb = (hex: string): readonly [number, number, number] => [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];

const distance = (a: string, b: string): number => {
  const [ar, ag, ab] = rgb(a);
  const [br, bg, bb] = rgb(b);
  return (ar - br) ** 2 * 2 + (ag - bg) ** 2 * 4 + (ab - bb) ** 2 * 3;
};

// The preset nearest an old saved colour, or the class's own colour if that is nearer still.
const nearestChoice = (id: ClassId, slot: Slot, hex: string): SlotValue | undefined => {
  if (!HEX.test(hex) || !slotsOf(id).includes(slot)) return undefined;
  let best: SlotValue | undefined;
  let bestScore = distance(hex, ownColour(id, slot));
  (PRESETS[slot] as readonly SlotValue[]).forEach((value) => {
    const score = distance(hex, presetColour(slot, value));
    if (score < bestScore) {
      bestScore = score;
      best = value;
    }
  });
  return best;
};

// Saved colours as hex, from any save version, mapped onto the class's slots.
const fromColours = (id: ClassId, colours: Readonly<Partial<Record<Slot, string>>>): LookSpec => {
  const choices: Record<string, SlotValue> = {};
  SLOTS.forEach((slot) => {
    const hex = colours[slot];
    const value = hex === undefined ? undefined : nearestChoice(id, slot, hex);
    if (value !== undefined) choices[slot] = value;
  });
  return lookFor(id, choices as Choices);
};

const text = (x: unknown): string => (typeof x === 'string' ? x : '');
const skinHex = (i: number): string | undefined => SKINS[i]?.[1];

// A save from before the owner style (no v): colours were hex. An outer layer was the top's colour.
const fromV1 = (id: ClassId, v: Record<string, unknown>): LookSpec => {
  const outer = text(v.outer);
  const layered = outer === 'bomber' || outer === 'blazer' || outer === 'waistcoat';
  const skin = typeof v.skin === 'number' && Number.isInteger(v.skin) ? skinHex(5 - v.skin) : undefined;
  return fromColours(id, { hair: text(v.hairColour), top: text(layered ? v.outerColour : v.topColour), bottoms: text(v.bottomColour), skin });
};

// A save from the first owner-style build (v: 2): ramp ids for every part.
const fromV2 = (id: ClassId, v: Record<string, unknown>): LookSpec => {
  const ramp = <K extends string>(ramps: Readonly<Record<K, Ramp>>, x: unknown): string | undefined => (typeof x === 'string' && x in ramps ? ramps[x as K][1] : undefined);
  const skin = typeof v.skin === 'number' && Number.isInteger(v.skin) ? skinHex(v.skin) : undefined;
  return fromColours(id, { hair: ramp(HAIR, v.hairColour), top: ramp(CLOTH, v.topColour), bottoms: ramp(CLOTH, v.bottomColour), skin });
};

// Reads a saved look for a class. Anything missing or wrong keeps the class's own colour, so an
// older or damaged save still shows the class.
export const parseSpec = (value: unknown, id: ClassId): LookSpec => {
  if (typeof value !== 'object' || value === null) return classSpec(id);
  const v = value as Record<string, unknown>;
  if (v.v === 2) return fromV2(id, v);
  if (v.v !== 3) return fromV1(id, v);
  const saved = typeof v.choices === 'object' && v.choices !== null ? (v.choices as Record<string, unknown>) : {};
  const choices: Record<string, SlotValue> = {};
  SLOTS.forEach((slot) => {
    const x = saved[slot];
    if ((PRESETS[slot] as readonly unknown[]).includes(x)) choices[slot] = x as SlotValue;
  });
  return lookFor(id, choices as Choices);
};

const any = <T>(items: readonly T[], random: () => number): T => {
  const item = items[Math.floor(random() * items.length)];
  if (item === undefined) throw new Error('Cannot pick from an empty list');
  return item;
};

// Random presets for the class's slots; now and then a slot keeps the class's own colour.
export const randomSpec = (id: ClassId, random: () => number = Math.random): LookSpec => {
  const choices: Record<string, SlotValue> = {};
  slotsOf(id).forEach((slot) => {
    if (random() < 0.2) return;
    choices[slot] = any(PRESETS[slot] as readonly SlotValue[], random);
  });
  return lookFor(id, choices as Choices);
};
