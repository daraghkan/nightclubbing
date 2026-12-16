// Pixel art: Copyright (c) 2026 Daragh Kan. All rights reserved. Not covered by the AGPL; see TRADEMARKS.md.
// The interface's GBA-style parts from the art bible (draft 4, section 5), drawn as tiny SVGs and
// handed to the style sheets as CSS variables: the window frame, its diamond fill pattern, tabs,
// choice rows, the pointing cursor and a dither for overlays. One SVG pixel is one art pixel; the
// style sheets draw them at two design pixels each.

import { UI } from './palette';

type Grid = readonly string[];

// One rect per run of equal pixels; '.' stays clear.
export const pixelSvg = (grid: Grid, colours: Readonly<Record<string, string>>): string => {
  const width = grid[0]?.length ?? 0;
  const rects: string[] = [];
  grid.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      const key = row[x] ?? '.';
      let end = x + 1;
      while (end < row.length && row[end] === key) end += 1;
      const fill = colours[key];
      if (key !== '.' && fill) rects.push(`<rect x="${x}" y="${y}" width="${end - x}" height="1" fill="${fill}"/>`);
      x = end;
    }
  });
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${grid.length}" shape-rendering="crispEdges">${rects.join('')}</svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
};

// Window frame: 1 px outline, 1 px frame lit on the top and left and shaded on the bottom and right,
// then a 1 px inner line. Used as a border-image sliced 3 from each side.
const FRAME: Grid = ['BBBBBBB', 'BgLLLgB', 'BlBBBrB', 'Bl...rB', 'BlBBBrB', 'BgdddgB', 'BBBBBBB'];
const frame = (outline: string, base: string, lit: string, litSide: string, shade: string, shadeSide: string): string =>
  pixelSvg(FRAME, { B: outline, g: base, L: lit, l: litSide, d: shade, r: shadeSide });

// The faint diamond in a window's fill, every 8 px from the window's top-left corner.
const pattern = (fill: string, mark: string): string => {
  const rows: string[] = [];
  for (let y = 0; y < 8; y += 1) {
    let row = '';
    for (let x = 0; x < 8; x += 1) row += Math.abs(x - 4) + Math.abs(y - 4) === 3 ? 'p' : 'f';
    rows.push(row);
  }
  return pixelSvg(rows, { f: fill, p: mark });
};

// Tab: outline, fill, and a lit top edge one pixel in from each side. Sliced 2 2 1 2.
const tab = (fill: string, edge: string): string => pixelSvg(['BBBBB', 'BfEfB', 'BfffB', 'BfffB', 'BBBBB'], { B: UI.background, f: fill, E: edge });

// Choice row: outline, a lit top line, fill. Selected: a gold border inside the outline.
const row = (fill: string, top: string): string => pixelSvg(['BBBBB', 'BtttB', 'BfffB', 'BfffB', 'BBBBB'], { B: UI.background, t: top, f: fill });
const rowSelected = pixelSvg(['BBBBBBB', 'BGGGGGB', 'BGtttGB', 'BGfffGB', 'BGfffGB', 'BGGGGGB', 'BBBBBBB'], {
  B: UI.background,
  G: '#a96922',
  t: '#ffd16d',
  f: '#4c3668',
});

// Icon tile on a choice row: outline and fill.
const tile = (fill: string): string => pixelSvg(['BBB', 'BfB', 'BBB'], { B: UI.background, f: fill });

export const CURSOR: Grid = ['oo.......', 'oWoooooo.', 'oWWWWWWWo', 'oWWWWWWWo', 'oWWWWoooo', '.oooo....'];

const checker = (colour: string): string => pixelSvg(['c.', '.c'], { c: colour });

export const GBA_VARS: Readonly<Record<string, string>> = {
  '--gba-frame': frame(UI.background, '#9383a8', '#f6ebef', '#c5bddb', '#4c3668', '#685080'),
  '--gba-frame-gold': frame(UI.background, '#c38b3c', '#ffe681', '#edb42e', '#7c532e', '#a96922'),
  '--gba-frame-alert': frame(UI.background, '#e5484d', '#ff8f7a', '#da6e67', '#4a1a24', '#a8303a'),
  '--gba-pattern': pattern(UI.panel, UI.pattern),
  '--gba-pattern-list': pattern(UI.listPanel, UI.panel),
  '--gba-tab': tab(UI.button, UI.buttonEdge),
  '--gba-tab-story': tab(UI.storyTab, UI.storyTabEdge),
  '--gba-row': row(UI.panel, UI.emptyBar),
  '--gba-row-selected': rowSelected,
  '--gba-tile': tile(UI.emptyBar),
  '--gba-tile-locked': tile(UI.panel),
  '--gba-button': tab(UI.button, UI.buttonEdge),
  '--gba-button-plain': tab(UI.emptyBar, UI.cardBorder),
  '--gba-cursor': pixelSvg(CURSOR, { o: UI.background, W: UI.text }),
  '--gba-dither': checker(UI.background),
  // Card frames for the card game (src/cards/), one ramp a card type: crew pink, staff blue,
  // action orange, DJ teal, venue violet.
  '--gba-card-crew': frame(UI.background, '#d83b80', '#ffd6ea', '#ff9bce', '#752750', '#b33272'),
  '--gba-card-staff': frame(UI.background, '#4f86f7', '#f6ebef', '#9cc4ff', '#16204f', '#2a4cb0'),
  '--gba-card-action': frame(UI.background, '#e8803a', '#ffe681', '#ffb36b', '#7a3418', '#a96922'),
  '--gba-card-dj': frame(UI.background, '#08bdd5', '#c8fff6', '#70f1e3', '#143947', '#216576'),
  '--gba-card-venue': frame(UI.background, '#8d66e8', '#f6ebef', '#bb9af7', '#2e2463', '#5140a0'),
};

export const installGba = (root: HTMLElement = document.documentElement): void => {
  for (const [name, value] of Object.entries(GBA_VARS)) root.style.setProperty(name, value);
};
