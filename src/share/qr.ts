// A small QR code encoder for the entry pass: byte mode, error correction level M, versions 1 to 6
// (up to 106 bytes), which covers the game's link. Returns the modules as rows of booleans, true for dark.

interface VersionSpec {
  ecPerBlock: number;
  blocks: number;
  dataPerBlock: number;
  align: readonly number[];
}

// Level M block layout for each version (ISO/IEC 18004 table 9). Each of these versions has equal-sized blocks.
const VERSIONS: readonly VersionSpec[] = [
  { ecPerBlock: 10, blocks: 1, dataPerBlock: 16, align: [] },
  { ecPerBlock: 16, blocks: 1, dataPerBlock: 28, align: [6, 18] },
  { ecPerBlock: 26, blocks: 1, dataPerBlock: 44, align: [6, 22] },
  { ecPerBlock: 18, blocks: 2, dataPerBlock: 32, align: [6, 26] },
  { ecPerBlock: 24, blocks: 2, dataPerBlock: 43, align: [6, 30] },
  { ecPerBlock: 16, blocks: 4, dataPerBlock: 27, align: [6, 34] },
];

// Galois field GF(256) with the QR polynomial 0x11d.
const EXP = new Uint8Array(512);
const LOG = new Uint8Array(256);
{
  let x = 1;
  for (let i = 0; i < 255; i += 1) {
    EXP[i] = x;
    LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i += 1) EXP[i] = EXP[i - 255] ?? 0;
}
const gfMul = (a: number, b: number): number => (a === 0 || b === 0 ? 0 : (EXP[(LOG[a] ?? 0) + (LOG[b] ?? 0)] ?? 0));

const generator = (degree: number): number[] => {
  let poly = [1];
  for (let i = 0; i < degree; i += 1) {
    const next = new Array<number>(poly.length + 1).fill(0);
    poly.forEach((c, j) => {
      next[j] = (next[j] ?? 0) ^ c;
      next[j + 1] = (next[j + 1] ?? 0) ^ gfMul(c, EXP[i] ?? 0);
    });
    poly = next;
  }
  return poly;
};

const errorCorrection = (data: readonly number[], degree: number): number[] => {
  const gen = generator(degree);
  const rest = [...data, ...new Array<number>(degree).fill(0)];
  for (let i = 0; i < data.length; i += 1) {
    const factor = rest[i] ?? 0;
    if (factor === 0) continue;
    gen.forEach((g, j) => {
      rest[i + j] = (rest[i + j] ?? 0) ^ gfMul(g, factor);
    });
  }
  return rest.slice(data.length);
};

const dataCodewords = (bytes: Uint8Array, version: number, spec: VersionSpec): number[] => {
  const capacity = spec.blocks * spec.dataPerBlock;
  const bits: number[] = [];
  const push = (value: number, length: number): void => {
    for (let i = length - 1; i >= 0; i -= 1) bits.push((value >>> i) & 1);
  };
  push(0b0100, 4);
  push(bytes.length, version < 10 ? 8 : 16);
  bytes.forEach((b) => push(b, 8));
  push(0, Math.min(4, capacity * 8 - bits.length));
  while (bits.length % 8 !== 0) bits.push(0);
  const words: number[] = [];
  for (let i = 0; i < bits.length; i += 8) words.push(bits.slice(i, i + 8).reduce((acc, bit) => (acc << 1) | bit, 0));
  for (let pad = 0; words.length < capacity; pad += 1) words.push(pad % 2 === 0 ? 0xec : 0x11);
  return words;
};

const interleave = (data: readonly number[], spec: VersionSpec): number[] => {
  const blocks = Array.from({ length: spec.blocks }, (_, i) => data.slice(i * spec.dataPerBlock, (i + 1) * spec.dataPerBlock));
  const ecc = blocks.map((b) => errorCorrection(b, spec.ecPerBlock));
  const out: number[] = [];
  for (let i = 0; i < spec.dataPerBlock; i += 1) blocks.forEach((b) => out.push(b[i] ?? 0));
  for (let i = 0; i < spec.ecPerBlock; i += 1) ecc.forEach((e) => out.push(e[i] ?? 0));
  return out;
};

type Grid = (boolean | null)[][];

const MASKS: readonly ((r: number, c: number) => boolean)[] = [
  (r, c) => (r + c) % 2 === 0,
  (r) => r % 2 === 0,
  (_, c) => c % 3 === 0,
  (r, c) => (r + c) % 3 === 0,
  (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0,
  (r, c) => ((r * c) % 2) + ((r * c) % 3) === 0,
  (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2 === 0,
  (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2 === 0,
];

// 15 format bits for level M (bits 00) and a mask, BCH-coded and masked as the standard says.
const formatBits = (mask: number): number => {
  const value = (0b00 << 3) | mask;
  let rem = value << 10;
  for (let i = 14; i >= 10; i -= 1) if ((rem >>> i) & 1) rem ^= 0x537 << (i - 10);
  return ((value << 10) | rem) ^ 0x5412;
};

const functionPatterns = (version: number, spec: VersionSpec): { grid: Grid; reserved: boolean[][] } => {
  const size = version * 4 + 17;
  const grid: Grid = Array.from({ length: size }, () => new Array<boolean | null>(size).fill(null));
  const reserved = Array.from({ length: size }, () => new Array<boolean>(size).fill(false));
  const set = (r: number, c: number, dark: boolean): void => {
    const row = grid[r];
    const res = reserved[r];
    if (!row || !res || c < 0 || c >= size) return;
    row[c] = dark;
    res[c] = true;
  };
  const finder = (top: number, left: number): void => {
    for (let r = -1; r <= 7; r += 1) {
      for (let c = -1; c <= 7; c += 1) {
        const inside = r >= 0 && r <= 6 && c >= 0 && c <= 6;
        const ring = r === 0 || r === 6 || c === 0 || c === 6;
        const core = r >= 2 && r <= 4 && c >= 2 && c <= 4;
        if (top + r >= 0 && top + r < size) set(top + r, left + c, inside && (ring || core));
      }
    }
  };
  finder(0, 0);
  finder(0, size - 7);
  finder(size - 7, 0);
  for (let i = 8; i < size - 8; i += 1) {
    set(6, i, i % 2 === 0);
    set(i, 6, i % 2 === 0);
  }
  spec.align.forEach((r) =>
    spec.align.forEach((c) => {
      if (reserved[r]?.[c]) return;
      for (let dr = -2; dr <= 2; dr += 1) {
        for (let dc = -2; dc <= 2; dc += 1) set(r + dr, c + dc, Math.max(Math.abs(dr), Math.abs(dc)) !== 1);
      }
    }),
  );
  // Format areas, filled in once the mask is chosen, and the dark module.
  for (let i = 0; i < 9; i += 1) {
    if (i === 6) continue;
    set(8, i, false);
    set(i, 8, false);
  }
  for (let i = 0; i < 8; i += 1) {
    set(8, size - 1 - i, false);
    set(size - 1 - i, 8, false);
  }
  set(size - 8, 8, true);
  return { grid, reserved };
};

const placeData = (grid: Grid, reserved: boolean[][], codewords: readonly number[]): void => {
  const size = grid.length;
  const bits = codewords.flatMap((w) => Array.from({ length: 8 }, (_, i) => ((w >>> (7 - i)) & 1) === 1));
  let index = 0;
  let upward = true;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let step = 0; step < size; step += 1) {
      const r = upward ? size - 1 - step : step;
      for (const c of [right, right - 1]) {
        const row = grid[r];
        if (!row || reserved[r]?.[c]) continue;
        row[c] = bits[index] ?? false;
        index += 1;
      }
    }
    upward = !upward;
  }
};

const applyMask = (grid: Grid, reserved: boolean[][], mask: number): boolean[][] => {
  const size = grid.length;
  const test = MASKS[mask] ?? MASKS[0];
  const out = grid.map((row, r) => row.map((cell, c) => (reserved[r]?.[c] || !test?.(r, c) ? cell === true : cell !== true)));
  const bits = formatBits(mask);
  const bit = (i: number): boolean => ((bits >>> i) & 1) === 1;
  const put = (r: number, c: number, dark: boolean): void => {
    const row = out[r];
    if (row) row[c] = dark;
  };
  // Copy one, around the top-left finder.
  for (let i = 0; i <= 5; i += 1) put(8, i, bit(14 - i));
  put(8, 7, bit(8));
  put(8, 8, bit(7));
  put(7, 8, bit(6));
  for (let i = 0; i <= 5; i += 1) put(5 - i, 8, bit(5 - i));
  // Copy two, split between the other two finders.
  for (let i = 0; i < 7; i += 1) put(size - 1 - i, 8, bit(14 - i));
  for (let i = 0; i < 8; i += 1) put(8, size - 8 + i, bit(7 - i));
  return out;
};

// The four penalty rules from the standard; the mask with the lowest score is used.
const penalty = (m: boolean[][]): number => {
  const size = m.length;
  let score = 0;
  const lines = [...m, ...m.map((_, c) => m.map((row) => row[c] === true))];
  lines.forEach((line) => {
    let run = 1;
    for (let i = 1; i <= size; i += 1) {
      if (i < size && line[i] === line[i - 1]) run += 1;
      else {
        if (run >= 5) score += run - 2;
        run = 1;
      }
    }
    const text = line.map((d) => (d ? '1' : '0')).join('');
    score += 40 * ((text.match(/(?=10111010000|00001011101)/g) ?? []).length);
  });
  for (let r = 0; r < size - 1; r += 1) {
    for (let c = 0; c < size - 1; c += 1) {
      const v = m[r]?.[c];
      if (v === m[r]?.[c + 1] && v === m[r + 1]?.[c] && v === m[r + 1]?.[c + 1]) score += 3;
    }
  }
  const dark = m.flat().filter(Boolean).length;
  score += Math.floor(Math.abs((dark * 100) / (size * size) - 50) / 5) * 10;
  return score;
};

export const qrModules = (text: string): boolean[][] => {
  const bytes = new TextEncoder().encode(text);
  const index = VERSIONS.findIndex((v) => bytes.length + 2 <= v.blocks * v.dataPerBlock);
  const spec = VERSIONS[index];
  if (!spec) throw new Error(`The link is too long for the entry pass QR code (${bytes.length} bytes, up to 104).`);
  const version = index + 1;
  const codewords = interleave(dataCodewords(bytes, version, spec), spec);
  const { grid, reserved } = functionPatterns(version, spec);
  placeData(grid, reserved, codewords);
  const options = MASKS.map((_, mask) => applyMask(grid, reserved, mask));
  return options.reduce((best, m) => (penalty(m) < penalty(best) ? m : best));
};
