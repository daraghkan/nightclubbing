// Scene lighting without transparency. Every light effect (darkness, beams, the police siren, the
// strobe, fog) moves each pixel to another palette colour: the palette colour nearest to the pixel
// mixed some way towards the light. The tables are worked out once per light and reused, so the
// scene never shows a colour outside the 64.

import { RAMPS, nearest } from '../ui/palette';

export type Mask = (x: number, y: number) => boolean;

const toInt = (hex: string): number => Number.parseInt(hex.slice(1, 7), 16);
const toHex = (n: number): string => `#${n.toString(16).padStart(6, '0')}`;

const tables = new Map<string, Map<number, number>>();

const tableFor = (target: string, amount: number): Map<number, number> => {
  const key = `${target}|${amount}`;
  const hit = tables.get(key);
  if (hit) return hit;
  const made = new Map<number, number>();
  tables.set(key, made);
  return made;
};

const shifted = (table: Map<number, number>, target: number, amount: number, rgb: number): number => {
  const hit = table.get(rgb);
  if (hit !== undefined) return hit;
  const blend = (shift: number): number => {
    const a = (rgb >> shift) & 255;
    const b = (target >> shift) & 255;
    return Math.round(a + (b - a) * amount);
  };
  const mixed = (blend(16) << 16) | (blend(8) << 8) | blend(0);
  const out = toInt(nearest(toHex(mixed)));
  table.set(rgb, out);
  return out;
};

// Darkness moves each colour down its own ramp, so neighbouring shades stay apart.
const stepTables = new Map<number, Map<number, number>>();
const stepDown = (steps: number, rgb: number): number => {
  let table = stepTables.get(steps);
  if (!table) {
    table = new Map();
    stepTables.set(steps, table);
  }
  const hit = table.get(rgb);
  if (hit !== undefined) return hit;
  const colour = nearest(toHex(rgb));
  const ramp: readonly string[] = Object.values(RAMPS).find((r) => (r as readonly string[]).includes(colour)) ?? RAMPS.night;
  const out = toInt(ramp[Math.max(0, ramp.indexOf(colour) - steps)] ?? colour);
  table.set(rgb, out);
  return out;
};

export interface Light {
  // The colour the pixels move towards, or 'dark' to step each colour down its ramp.
  colour: string | 'dark';
  // How far, from 0 (no change) to 1; for 'dark', how many ramp steps.
  amount: number;
  // Which pixels; all of them when left out.
  mask?: Mask;
  // The box to test, to keep small lights cheap.
  box?: { x0: number; y0: number; x1: number; y1: number };
}

// Applies lights to a canvas in one read and one write.
export const applyLights = (g: CanvasRenderingContext2D, lights: readonly Light[]): void => {
  const live = lights.filter((l) => l.amount > 0);
  if (live.length === 0) return;
  const { width, height } = g.canvas;
  const img = g.getImageData(0, 0, width, height);
  const data = img.data;
  live.forEach((light) => {
    const dark = light.colour === 'dark';
    const target = dark ? 0 : toInt(light.colour);
    const amount = dark ? Math.round(light.amount) : Math.round(light.amount * 20) / 20;
    const table = tableFor(light.colour, amount);
    const x0 = Math.max(0, Math.floor(light.box?.x0 ?? 0));
    const y0 = Math.max(0, Math.floor(light.box?.y0 ?? 0));
    const x1 = Math.min(width - 1, Math.ceil(light.box?.x1 ?? width - 1));
    const y1 = Math.min(height - 1, Math.ceil(light.box?.y1 ?? height - 1));
    for (let y = y0; y <= y1; y += 1) {
      for (let x = x0; x <= x1; x += 1) {
        if (light.mask && !light.mask(x, y)) continue;
        const i = (y * width + x) * 4;
        if ((data[i + 3] ?? 0) === 0) continue;
        const rgb = ((data[i] ?? 0) << 16) | ((data[i + 1] ?? 0) << 8) | (data[i + 2] ?? 0);
        const out = dark ? stepDown(amount, rgb) : shifted(table, target, amount, rgb);
        data[i] = (out >> 16) & 255;
        data[i + 1] = (out >> 8) & 255;
        data[i + 2] = out & 255;
      }
    }
  });
  g.putImageData(img, 0, 0);
};
