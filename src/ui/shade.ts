import { RAMPS } from './palette';

// Light and shadow without transparency: pixels on the night ramp move up or down it by whole steps,
// so a spotlight or a shadow stays on palette colours. Other colours are left as they are.

export type Run = readonly [x: number, y: number, w: number];

const NIGHT = RAMPS.night.map((hex) => Number.parseInt(hex.slice(1), 16));
const STEP = new Map(NIGHT.map((rgb, i) => [rgb, i]));

export const shadeRuns = (g: CanvasRenderingContext2D, runs: readonly Run[], steps: number): void => {
  if (runs.length === 0 || steps === 0) return;
  const { width, height } = g.canvas;
  const rows = runs
    .map(([x, y, w]) => [Math.max(0, Math.round(x)), Math.round(y), Math.min(width, Math.round(x + w))] as const)
    .filter(([x0, y, x1]) => y >= 0 && y < height && x1 > x0);
  if (rows.length === 0) return;
  const left = Math.min(...rows.map((r) => r[0]));
  const right = Math.max(...rows.map((r) => r[2]));
  const top = Math.min(...rows.map((r) => r[1]));
  const bottom = Math.max(...rows.map((r) => r[1])) + 1;
  const img = g.getImageData(left, top, right - left, bottom - top);
  const d = img.data;
  const done = new Set<number>();
  rows.forEach(([x0, y, x1]) => {
    for (let x = x0; x < x1; x += 1) {
      const i = ((y - top) * img.width + (x - left)) * 4;
      if (done.has(i)) continue;
      done.add(i);
      const from = STEP.get(((d[i] ?? 0) << 16) | ((d[i + 1] ?? 0) << 8) | (d[i + 2] ?? 0));
      if (from === undefined) continue;
      const to = NIGHT[Math.max(0, Math.min(NIGHT.length - 1, from + steps))] ?? 0;
      d[i] = (to >> 16) & 255;
      d[i + 1] = (to >> 8) & 255;
      d[i + 2] = to & 255;
    }
  });
  g.putImageData(img, left, top);
};

// The rows of a filled ellipse, matching the hard-edged ellipses the stages draw.
export const ellipseRuns = (cx: number, cy: number, rx: number, ry: number): Run[] =>
  Array.from({ length: ry * 2 + 1 }, (_, k) => {
    const dy = k - ry;
    const half = Math.round(rx * Math.sqrt(Math.max(0, 1 - (dy * dy) / (ry * ry))));
    return [cx - half, cy + dy, half * 2] as const;
  });
