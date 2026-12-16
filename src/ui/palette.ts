// The 64-colour palette from the art bible (draft 4). Every screen, scene, character and interface
// part uses only these colours: no blends, no transparency between them.

export const RAMPS = {
  night: ['#090d20', '#13152e', '#211c3e', '#34264f', '#4c3668', '#685080', '#9383a8', '#c5bddb', '#f6ebef'],
  pink: ['#431c45', '#752750', '#b33272', '#d83b80', '#fa4eaa', '#ff9bce', '#ffd6ea'],
  teal: ['#143947', '#216576', '#39818a', '#007f9e', '#08bdd5', '#34afbd', '#70f1e3', '#c8fff6'],
  green: ['#1d2b1f', '#31462e', '#62813b', '#8fbf3f', '#b6ef59'],
  violet: ['#2e2463', '#5140a0', '#624175', '#81558e', '#8d66e8', '#bb9af7'],
  gold: ['#7c532e', '#a96922', '#c38b3c', '#edb42e', '#ffd16d', '#ffe681'],
  skin: ['#3b2420', '#532d2b', '#614238', '#804530', '#93604c', '#bf7545', '#c98b66', '#f2bd8c'],
  red: ['#4a1a24', '#a8303a', '#e5484d', '#da6e67', '#ff8f7a'],
  orange: ['#7a3418', '#e8803a', '#ffb36b'],
  blue: ['#16204f', '#2a4cb0', '#4f86f7', '#9cc4ff'],
  neutral: ['#5a5560', '#a69eac', '#e6dcbc'],
} as const;

export const PALETTE_64: readonly string[] = Object.values(RAMPS).flat();

// One colour, one meaning. Lime covers both Hustle and money for now (Daragh, 16 Dec 2026).
export const MEANING = {
  charm: '#fa4eaa',
  ear: '#70f1e3',
  time: '#70f1e3',
  nerve: '#ffd16d',
  cred: '#ffd16d',
  focus: '#ffd16d',
  hustle: '#b6ef59',
  money: '#b6ef59',
  style: '#8d66e8',
  risk: '#e5484d',
} as const;

// Interface roles.
export const UI = {
  background: '#090d20',
  panel: '#211c3e',
  listPanel: '#13152e',
  panelBorder: '#685080',
  cardBorder: '#4c3668',
  emptyBar: '#34264f',
  text: '#f6ebef',
  text2: '#c5bddb',
  dim: '#9383a8',
  button: '#b33272',
  buttonEdge: '#fa4eaa',
  pattern: '#2e2463',
  storyTab: '#a96922',
  storyTabEdge: '#ffd16d',
  bubble: '#e6dcbc',
  bubbleText: '#211c3e',
} as const;

const rgb = (hex: string): readonly [number, number, number] => [
  Number.parseInt(hex.slice(1, 3), 16),
  Number.parseInt(hex.slice(3, 5), 16),
  Number.parseInt(hex.slice(5, 7), 16),
];

const RGB = PALETTE_64.map(rgb);
const nearCache = new Map<string, string>();

// The palette colour closest to any colour, weighted for the eye (green most, then blue, then red),
// as the art bible's recolour script does.
export const nearest = (hex: string): string => {
  const key = hex.toLowerCase();
  const hit = nearCache.get(key);
  if (hit) return hit;
  const [r, g, b] = rgb(key);
  let best = 0;
  let bestScore = Number.POSITIVE_INFINITY;
  RGB.forEach(([pr, pg, pb], i) => {
    const score = (pr - r) ** 2 * 2 + (pg - g) ** 2 * 4 + (pb - b) ** 2 * 3;
    if (score < bestScore) {
      bestScore = score;
      best = i;
    }
  });
  const found = PALETTE_64[best] ?? UI.background;
  nearCache.set(key, found);
  return found;
};

export const inPalette = (hex: string): boolean => PALETTE_64.includes(hex.toLowerCase());

const distance = (a: string, b: string): number => {
  const [ar, ag, ab] = rgb(a);
  const [br, bg, bb] = rgb(b);
  return (ar - br) ** 2 * 2 + (ag - bg) ** 2 * 4 + (ab - bb) ** 2 * 3;
};

// Keeps a sprite to at most `max` colours (the art bible allows 16 per character): the least used
// colour folds into the closest one left, until few enough remain. `keep` is never folded away.
export const capColours = (pixels: readonly (string | null)[], max: number, keep: string = UI.background): (string | null)[] => {
  const counts = new Map<string, number>();
  pixels.forEach((c) => {
    if (c !== null) counts.set(c, (counts.get(c) ?? 0) + 1);
  });
  if (counts.size <= max) return [...pixels];
  const swap = new Map<string, string>();
  const left = new Map(counts);
  while (left.size > max) {
    let least = '';
    let fewest = Number.POSITIVE_INFINITY;
    left.forEach((n, c) => {
      if (c !== keep && n < fewest) {
        fewest = n;
        least = c;
      }
    });
    left.delete(least);
    let into = keep;
    let best = Number.POSITIVE_INFINITY;
    left.forEach((_, c) => {
      const d = distance(least, c);
      if (d < best) {
        best = d;
        into = c;
      }
    });
    left.set(into, (left.get(into) ?? 0) + fewest);
    swap.forEach((to, from) => {
      if (to === least) swap.set(from, into);
    });
    swap.set(least, into);
  }
  return pixels.map((c) => (c === null ? null : (swap.get(c) ?? c)));
};

// Moves a palette colour along its own ramp by whole steps (negative is darker). Colours on no ramp
// are left as they are.
const RAMP_OF = new Map<string, readonly string[]>(
  Object.values(RAMPS)
    .reverse()
    .flatMap((ramp) => ramp.map((hex) => [hex, ramp] as const)),
);

export const rampStep = (hex: string, steps: number): string => {
  const key = hex.toLowerCase();
  const ramp = RAMP_OF.get(key);
  if (!ramp) return hex;
  const i = ramp.indexOf(key);
  return ramp[Math.max(0, Math.min(ramp.length - 1, i + steps))] ?? hex;
};
