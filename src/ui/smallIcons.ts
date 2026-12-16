// Pixel art: Copyright (c) 2026 Daragh Kan. All rights reserved. Not covered by the AGPL; see TRADEMARKS.md.
// The 7 x 6 icons from the art bible's moment screen: the HUD and the choice tiles. Each letter is
// a palette colour, '.' is clear.

interface SmallIconArt {
  rows: readonly string[];
  colours: Readonly<Record<string, string>>;
}

const O = '#090d20';

const SMALL_ICONS = {
  clock: { rows: ['.ooooo.', 'oWWcWWo', 'oWWcWWo', 'oWWccWo', 'oWWWWWo', '.ooooo.'], colours: { o: O, W: '#70f1e3', c: '#143947' } },
  coin: { rows: ['.ooooo.', 'oyYYYyo', 'oYy$yYo', 'oYy$yYo', 'oyYYYyo', '.ooooo.'], colours: { o: O, Y: '#edb42e', y: '#ffe681', $: '#a96922' } },
  star: { rows: ['...o...', '..oYo..', 'ooYYYoo', '.oYYYo.', '.oYoYo.', '.o...o.'], colours: { o: O, Y: '#ffd16d' } },
  crowd: { rows: ['.oo.oo.', 'oWWoWWo', '.oo.oo.', 'oWWoWWo', 'oWWoWWo'], colours: { o: O, W: '#c5bddb' } },
  flame: { rows: ['...o...', '..oRo..', '.oRrRo.', 'oRryrRo', 'oRryyRo', '.ooooo.'], colours: { o: O, R: '#e5484d', r: '#e8803a', y: '#ffe681' } },
  rope: { rows: ['oYo...o', 'oYoRRRo', 'oYRo..o', 'oYo...o', 'oYo...o', 'ooo...o'], colours: { o: O, Y: '#edb42e', R: '#e5484d' } },
  ticket: { rows: ['ooooooo', 'oPPPPPo', '.PWPWP.', 'oPPPPPo', 'ooooooo'], colours: { o: O, P: '#fa4eaa', W: '#ffd6ea' } },
  hand: { rows: ['.ooooo.', 'oWWWWWo', 'oWWWWWo', 'oWWWWWo', '.oWWWo.', '..ooo..'], colours: { o: O, W: '#c5bddb' } },
  lock: { rows: ['..ooo..', '.o...o.', 'ooooooo', 'oGGgGGo', 'oGGgGGo', 'ooooooo'], colours: { o: O, G: '#685080', g: O } },
  dice: { rows: ['.ooooo.', 'oPWWWWo', 'oWWPWWo', 'oWWWWPo', '.ooooo.'], colours: { o: O, W: '#f6ebef', P: O } },
  shield: { rows: ['ooooooo', 'oBBwBBo', 'oBBwBBo', '.oBwBo.', '..oBo..', '...o...'], colours: { o: O, B: '#4f86f7', w: '#f6ebef' } },
  // The card game: vibe (a note) and energy (a bolt).
  note: { rows: ['...ooo.', '...oPPo', '...oo.o', '.oooo..', 'oPPPo..', '.ooo...'], colours: { o: O, P: '#ff9bce' } },
  bolt: { rows: ['..oooo.', '.oOOo..', 'oOOoooo', 'oooOOo.', '..oOo..', '..oo...'], colours: { o: O, O: '#ffb36b' } },
} as const satisfies Readonly<Record<string, SmallIconArt>>;

export type SmallIconKey = keyof typeof SMALL_ICONS;

const cache = new Map<SmallIconKey, string>();

// An icon as inline SVG, 2 CSS pixels per icon pixel, centred in a 7 x 6 box.
export const smallIcon = (key: SmallIconKey): string => {
  const hit = cache.get(key);
  if (hit !== undefined) return hit;
  const art: SmallIconArt = SMALL_ICONS[key];
  const top = 6 - art.rows.length;
  const paths = new Map<string, string>();
  art.rows.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      const ch = row.charAt(x);
      if (ch === '.') {
        x += 1;
        continue;
      }
      let run = 1;
      while (row.charAt(x + run) === ch) run += 1;
      paths.set(ch, `${paths.get(ch) ?? ''}M${x} ${y + top}h${run}v1h-${run}z`);
      x += run;
    }
  });
  const body = [...paths].map(([ch, d]) => `<path fill="${art.colours[ch] ?? O}" d="${d}"/>`).join('');
  const svg = `<svg class="small-icon" aria-hidden="true" width="14" height="12" viewBox="0 0 7 6" shape-rendering="crispEdges">${body}</svg>`;
  cache.set(key, svg);
  return svg;
};
