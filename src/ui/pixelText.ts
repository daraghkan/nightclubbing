// The 5 x 7 font drawn straight onto a canvas, one fillRect a pixel: the club sign in the scene and
// anything else drawn in canvas art. Menus use the same glyphs as a web font (src/ui/font5x7.ts).

import { glyphFor, textWidth } from './font5x7';

// Text cut short with an ellipsis to fit `max` pixels.
export const fitName = (name: string, max: number, fallback = 'Nightclub'): string => {
  const clean = name.trim() || fallback;
  if (textWidth(clean) <= max) return clean;
  let cut = clean;
  while (cut.length > 1 && textWidth(`${cut.trimEnd()}…`) > max) cut = cut.slice(0, -1);
  return `${cut.trimEnd()}…`;
};

// Draws text with its cap top at y, and a 1 px shadow down and right when one is given.
export const drawText = (g: CanvasRenderingContext2D, x: number, y: number, text: string, colour: string, shadow: string | null): void => {
  const pass = (dx: number, dy: number, c: string): void => {
    g.fillStyle = c;
    let cx = x;
    for (const ch of text) {
      const rows = glyphFor(ch);
      rows.forEach((row, r) => {
        for (let k = 0; k < row.length; k += 1) if (row.charAt(k) === '1') g.fillRect(cx + k + dx, y + r + dy, 1, 1);
      });
      cx += (rows[0]?.length ?? 0) + 1;
    }
  };
  if (shadow) pass(1, 1, shadow);
  pass(0, 0, colour);
};
