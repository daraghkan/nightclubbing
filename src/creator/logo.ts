// Pixel art: Copyright (c) 2026 Daragh Kan. All rights reserved.
// This file is artwork drawn in code. It is not covered by the AGPL-3.0 licence of the rest of
// the code; see TRADEMARKS.md.

// The title logo: the word NIGHTCLUBBING in hand-drawn pixel letters, lit like a neon sign, over a
// mirror ball throwing light. Drawn once into a canvas and animated by a slow sparkle.

const LETTERS: Readonly<Record<string, readonly string[]>> = {
  N: ['X...X', 'XX..X', 'XX..X', 'X.X.X', 'X..XX', 'X..XX', 'X...X'],
  I: ['XXX', '.X.', '.X.', '.X.', '.X.', '.X.', 'XXX'],
  G: ['.XXX.', 'X...X', 'X....', 'X.XXX', 'X...X', 'X...X', '.XXX.'],
  H: ['X...X', 'X...X', 'X...X', 'XXXXX', 'X...X', 'X...X', 'X...X'],
  T: ['XXXXX', '..X..', '..X..', '..X..', '..X..', '..X..', '..X..'],
  C: ['.XXX.', 'X...X', 'X....', 'X....', 'X....', 'X...X', '.XXX.'],
  L: ['X....', 'X....', 'X....', 'X....', 'X....', 'X....', 'XXXXX'],
  U: ['X...X', 'X...X', 'X...X', 'X...X', 'X...X', 'X...X', '.XXX.'],
  B: ['XXXX.', 'X...X', 'X...X', 'XXXX.', 'X...X', 'X...X', 'XXXX.'],
};

const WORD = 'NIGHTCLUBBING';
// Logo size in art pixels; shown at a whole-number scale.
export const LOGO_WIDTH = 160;
export const LOGO_HEIGHT = 84;

const px = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, colour: string): void => {
  g.fillStyle = colour;
  g.fillRect(x, y, w, h);
};

const drawBall = (g: CanvasRenderingContext2D, cx: number, cy: number, r: number, sparkle: number): void => {
  // Hanging wire.
  px(g, cx, 0, 1, cy - r, '#5a5560');
  for (let dy = -r; dy <= r; dy += 1) {
    const half = Math.round(Math.sqrt(r * r - dy * dy));
    for (let dx = -half; dx < half; dx += 1) {
      // Mirror tiles in a grid, lit from the top left.
      const tile = (Math.floor((dx + 32) / 3) + Math.floor((dy + 32) / 3)) % 2 === 0;
      const lit = dx + dy < -r * 0.4;
      const colour = lit ? (tile ? '#f6ebef' : '#c8fff6') : dx + dy > r * 0.6 ? (tile ? '#34264f' : '#685080') : tile ? '#a69eac' : '#685080';
      px(g, cx + dx, cy + dy, 1, 1, colour);
    }
  }
  // A glint that moves round the ball.
  const gx = cx - r + 3 + (sparkle % (r * 2 - 6));
  px(g, gx, cy - 3, 1, 1, '#f6ebef');
  px(g, gx - 1, cy - 2, 3, 1, '#f6ebef');
  px(g, gx, cy - 1, 1, 1, '#f6ebef');
};

const drawBeams = (g: CanvasRenderingContext2D, cx: number, cy: number, sparkle: number): void => {
  const colours = ['#fa4eaa', '#70f1e3', '#b6ef59', '#8d66e8'];
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2 + sparkle * 0.04;
    const colour = colours[i % colours.length] ?? '#fa4eaa';
    for (let d = 12; d < 70; d += 3) {
      const x = Math.round(cx + Math.cos(a) * d * 1.6);
      const y = Math.round(cy + Math.sin(a) * d * 0.6);
      if (x >= 0 && x < LOGO_WIDTH && y >= 0 && y < LOGO_HEIGHT) px(g, x, y, 1, 1, colour);
    }
  }
};

const drawWord = (g: CanvasRenderingContext2D, top: number): void => {
  const gap = 1;
  const widths = [...WORD].map((ch) => LETTERS[ch]?.[0]?.length ?? 0);
  const total = widths.reduce((a, b) => a + b, 0) + gap * (WORD.length - 1);
  const scale = 2;
  let x = Math.round((LOGO_WIDTH - total * scale) / 2);
  // Neon tube colours from top to bottom, then a dark outline and a drop shadow.
  const rows = ['#ffd6ea', '#ff9bce', '#fa4eaa', '#fa4eaa', '#d83b80', '#b33272', '#b33272'];
  [...WORD].forEach((ch, k) => {
    const grid = LETTERS[ch] ?? [];
    const pass = (dx: number, dy: number, colour: (row: number) => string): void =>
      grid.forEach((row, r) => {
        for (let c = 0; c < row.length; c += 1) {
          if (row.charAt(c) === 'X') px(g, x + c * scale + dx, top + r * scale + dy, scale, scale, colour(r));
        }
      });
    pass(2, 2, () => '#090d20');
    [
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1],
    ].forEach(([dx = 0, dy = 0]) => pass(dx, dy, () => '#090d20'));
    pass(0, 0, (r) => rows[r] ?? '#fa4eaa');
    // A highlight along the top of each stroke.
    grid.forEach((row, r) => {
      for (let c = 0; c < row.length; c += 1) {
        const above = r === 0 ? '.' : (grid[r - 1]?.charAt(c) ?? '.');
        if (row.charAt(c) === 'X' && above !== 'X') px(g, x + c * scale, top + r * scale, scale, 1, '#f6ebef');
      }
    });
    x += ((widths[k] ?? 0) + gap) * scale;
  });
};

const drawTagline = (g: CanvasRenderingContext2D, y: number): void => {
  // A cyan underline bar with gaps, like a second neon tube.
  for (let x = 22; x < LOGO_WIDTH - 22; x += 1) {
    if (x % 12 === 0) continue;
    px(g, x, y, 1, 1, '#c8fff6');
    px(g, x, y + 1, 1, 1, '#70f1e3');
    px(g, x, y + 2, 1, 1, '#007f9e');
  }
};

export const drawLogo = (g: CanvasRenderingContext2D, sparkle: number): void => {
  px(g, 0, 0, LOGO_WIDTH, LOGO_HEIGHT, '#090d20');
  const cx = LOGO_WIDTH / 2;
  drawBeams(g, cx, 22, sparkle);
  drawBall(g, cx, 22, 11, sparkle);
  drawWord(g, 44);
  drawTagline(g, 64 + 6);
};

// Mounts the logo into a canvas and keeps it sparkling. Returns a function that stops it.
export const mountLogo = (canvas: HTMLCanvasElement): (() => void) => {
  canvas.width = LOGO_WIDTH;
  canvas.height = LOGO_HEIGHT;
  const g = canvas.getContext('2d');
  if (!g) return () => undefined;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  let raf: number | null = null;
  let lastStep = -1;
  const tick = (now: number): void => {
    const step = Math.floor(now / (reduced.matches ? 1200 : 140));
    if (step !== lastStep) {
      lastStep = step;
      drawLogo(g, step);
    }
    raf = window.requestAnimationFrame(tick);
  };
  raf = window.requestAnimationFrame(tick);
  return () => {
    if (raf !== null) window.cancelAnimationFrame(raf);
  };
};
