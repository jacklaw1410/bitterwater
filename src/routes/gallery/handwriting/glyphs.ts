/**
 * Single-stroke letter skeletons and a seeded roughing pass for the handwriting spike.
 *
 * A glyph is authored in a 100-unit box: y = 0 is the top of the x-height, y = 100 the baseline,
 * negative values rise into ascenders, values above 100 descend. The roughing pass borrows
 * InkFrame's recipe: resample the stroke, push it along its normal with two low-frequency waves
 * plus a little noise, then rebuild it as cubic segments.
 */

type Point = readonly [number, number];

interface Glyph {
  advance: number;
  strokes: Point[][];
}

const DEG = Math.PI / 180;
const TAU = Math.PI * 2;

const line = (x1: number, y1: number, x2: number, y2: number, steps = 5): Point[] =>
  Array.from({ length: steps + 1 }, (_, index): Point => {
    const t = index / steps;
    return [x1 + (x2 - x1) * t, y1 + (y2 - y1) * t];
  });

const arc = (
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  from: number,
  to: number,
  steps = 14,
): Point[] =>
  Array.from({ length: steps + 1 }, (_, index): Point => {
    const angle = (from + ((to - from) * index) / steps) * DEG;
    return [cx + rx * Math.cos(angle), cy + ry * Math.sin(angle)];
  });

const dot = (x: number, y: number, radius = 2.6): Point[] => arc(x, y, radius, radius, 0, 360, 6);

const GLYPHS: Record<string, Glyph> = {
  a: { advance: 62, strokes: [arc(28, 62, 22, 36, 0, 360, 16), line(50, 28, 50, 100)] },
  b: { advance: 64, strokes: [line(10, -44, 10, 100), arc(36, 72, 26, 28, 0, 360, 16)] },
  c: { advance: 56, strokes: [arc(36, 60, 26, 36, 40, 320, 14)] },
  d: { advance: 66, strokes: [arc(30, 72, 24, 28, 0, 360, 16), line(54, -44, 54, 100)] },
  e: {
    advance: 58,
    strokes: [arc(34, 60, 26, 34, 0, 300, 14), line(9, 60, 60, 60)],
  },
  f: {
    advance: 50,
    strokes: [
      [
        [50, -46],
        [34, -48],
        [26, -38],
        [24, -20],
        [24, 100],
      ],
      line(8, 18, 46, 18),
    ],
  },
  g: {
    advance: 62,
    strokes: [
      arc(28, 60, 23, 32, 0, 360, 16),
      [
        [50, 32],
        [50, 110],
        [48, 126],
        [38, 138],
        [22, 140],
        [10, 134],
      ],
    ],
  },
  h: {
    advance: 62,
    strokes: [
      line(8, -44, 8, 100),
      [
        [8, 48],
        [20, 24],
        [38, 20],
        [50, 30],
        [54, 50],
        [54, 100],
      ],
    ],
  },
  i: { advance: 34, strokes: [line(28, 30, 28, 100), dot(28, 2)] },
  j: {
    advance: 44,
    strokes: [
      [
        [44, 30],
        [44, 112],
        [42, 128],
        [30, 140],
        [16, 138],
        [8, 128],
      ],
      dot(44, 2),
    ],
  },
  k: {
    advance: 56,
    strokes: [line(10, -44, 10, 100), line(10, 58, 48, 16), line(10, 58, 50, 100)],
  },
  l: {
    advance: 56,
    strokes: [
      [
        [26, -44],
        [26, 76],
        [28, 90],
        [38, 98],
        [52, 96],
      ],
    ],
  },
  m: {
    advance: 76,
    strokes: [
      line(6, 30, 6, 100),
      [
        [6, 48],
        [16, 24],
        [28, 20],
        [36, 28],
        [38, 46],
        [38, 100],
      ],
      [
        [38, 46],
        [48, 22],
        [60, 20],
        [68, 30],
        [70, 48],
        [70, 100],
      ],
    ],
  },
  n: {
    advance: 60,
    strokes: [
      line(8, 30, 8, 100),
      [
        [8, 48],
        [20, 24],
        [38, 20],
        [48, 30],
        [52, 48],
        [52, 100],
      ],
    ],
  },
  o: { advance: 60, strokes: [arc(30, 62, 24, 38, 0, 360, 18)] },
  p: { advance: 64, strokes: [line(8, -18, 8, 140), arc(36, 72, 26, 28, 0, 360, 16)] },
  q: {
    advance: 64,
    strokes: [arc(28, 72, 24, 28, 0, 360, 16), line(52, 44, 52, 140)],
  },
  r: {
    advance: 50,
    strokes: [
      line(8, 30, 8, 100),
      [
        [8, 52],
        [20, 28],
        [36, 22],
        [48, 28],
      ],
    ],
  },
  s: {
    advance: 54,
    strokes: [
      [
        [48, 26],
        [32, 20],
        [16, 24],
        [10, 36],
        [14, 50],
        [30, 58],
        [44, 66],
        [50, 80],
        [44, 92],
        [28, 98],
        [12, 92],
      ],
    ],
  },
  t: {
    advance: 52,
    strokes: [
      [
        [26, -36],
        [26, 82],
        [28, 94],
        [38, 100],
        [50, 96],
      ],
      line(8, 18, 46, 18),
    ],
  },
  u: {
    advance: 60,
    strokes: [
      [
        [8, 30],
        [8, 78],
        [14, 94],
        [28, 100],
        [42, 94],
        [50, 78],
        [50, 30],
      ],
    ],
  },
  v: { advance: 60, strokes: [line(8, 30, 30, 98), line(30, 98, 32, 100), line(32, 100, 56, 30)] },
  w: {
    advance: 74,
    strokes: [
      [
        [6, 30],
        [20, 96],
        [26, 100],
        [32, 96],
        [36, 58],
        [40, 96],
        [46, 100],
        [52, 96],
        [66, 30],
      ],
    ],
  },
  x: { advance: 58, strokes: [line(10, 30, 52, 100), line(52, 30, 10, 100)] },
  y: {
    advance: 58,
    strokes: [
      [
        [8, 30],
        [32, 90],
      ],
      [
        [52, 30],
        [32, 110],
        [24, 128],
        [14, 138],
        [4, 136],
      ],
    ],
  },
  z: {
    advance: 60,
    strokes: [
      [
        [10, 30],
        [52, 30],
        [10, 100],
        [54, 100],
      ],
    ],
  },
  ' ': { advance: 28, strokes: [] },
  '.': { advance: 26, strokes: [dot(18, 94)] },
  ',': { advance: 26, strokes: [line(22, 92, 22, 108), line(22, 108, 10, 126)] },
  "'": { advance: 24, strokes: [line(24, -6, 16, 16)] },
  '-': { advance: 44, strokes: [line(10, 58, 42, 58)] },
};

const FALLBACK: Glyph = { advance: 50, strokes: [] };

// ---------------------------------------------------------------------------
// Roughing

const random = (seed: number) => {
  let state = seed >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let value = Math.imul(state ^ (state >>> 15), 1 | state);
    value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value;
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
};

const distance = (a: Point, b: Point) => Math.hypot(b[0] - a[0], b[1] - a[1]);

const resample = (points: Point[], step: number): Point[] => {
  const start: Point = points[0] ?? [0, 0];
  const out: Point[] = [start];

  for (let index = 1; index < points.length; index += 1) {
    const from = points[index - 1]!;
    const to = points[index]!;
    const length = distance(from, to);
    if (length === 0) continue;
    const count = Math.max(1, Math.round(length / step));

    for (let slice = 1; slice <= count; slice += 1) {
      const t = slice / count;
      out.push([from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t]);
    }
  }

  return out;
};

const roughen = (points: Point[], seed: number): Point[] => {
  const sampled = resample(points, 4.2);
  if (sampled.length < 2) return sampled;

  const rand = random(seed);
  const phases = [rand() * TAU, rand() * TAU];
  const waves = [
    { amplitude: 0.55, wavelength: 46 },
    { amplitude: 0.34, wavelength: 19 },
  ];

  let total = 0;
  const spans = sampled.map((point, index) => {
    if (index === 0) return 0;
    total += distance(sampled[index - 1]!, point);
    return total;
  });

  return sampled.map((point, index) => {
    const previous = sampled[Math.max(0, index - 1)]!;
    const next = sampled[Math.min(sampled.length - 1, index + 1)]!;
    const dx = next[0] - previous[0];
    const dy = next[1] - previous[1];
    const length = Math.hypot(dx, dy) || 1;
    const position = total === 0 ? 0 : (spans[index] ?? 0) / total;

    let offset = (rand() - 0.5) * 0.42;
    for (const [waveIndex, wave] of waves.entries()) {
      const revolutions = Math.max(2, Math.round(total / wave.wavelength));
      offset += wave.amplitude * Math.sin(TAU * revolutions * position + (phases[waveIndex] ?? 0));
    }

    return [point[0] - (dy / length) * offset, point[1] + (dx / length) * offset] as Point;
  });
};

const toPath = (points: Point[]): string => {
  if (points.length === 0) return '';
  const first = points[0]!;
  if (points.length === 1) return `M ${first[0].toFixed(2)} ${first[1].toFixed(2)}`;

  const path = [`M ${first[0].toFixed(2)} ${first[1].toFixed(2)}`];

  for (let index = 0; index < points.length - 1; index += 1) {
    const previous = points[Math.max(0, index - 1)]!;
    const current = points[index]!;
    const next = points[index + 1]!;
    const after = points[Math.min(points.length - 1, index + 2)]!;
    const controlA = [
      current[0] + (next[0] - previous[0]) / 6,
      current[1] + (next[1] - previous[1]) / 6,
    ];
    const controlB = [next[0] - (after[0] - current[0]) / 6, next[1] - (after[1] - current[1]) / 6];

    path.push(
      `C ${controlA[0]!.toFixed(2)} ${controlA[1]!.toFixed(2)} ${controlB[0]!.toFixed(2)} ${controlB[1]!.toFixed(2)} ${next[0].toFixed(2)} ${next[1].toFixed(2)}`,
    );
  }

  return path.join(' ');
};

const lengthOf = (points: Point[]) => {
  let total = 0;
  for (let index = 1; index < points.length; index += 1) {
    total += distance(points[index - 1]!, points[index]!);
  }
  return total;
};

// ---------------------------------------------------------------------------
// Page geometry

export const PAGE_WIDTH = 600;
export const PAGE_HEIGHT = 780;
export const ARCH_LIFT = 66;
export const ARCH_EAVE = 22;
const GLYPH_SIZE = 29;
const TRACKING = 1.2;

const clamp = (value: number) => Math.min(1, Math.max(0, value));

// The page surface bulges toward the viewer. Every contour rises off the
// gutter, crests, and settles at the foredge; one arch drives the page edge,
// the ruled lines and the ink, so glyphs rotate with the same S-curve.
const arch = (u: number) => ARCH_LIFT * 4 * u * (1 - u) + ARCH_EAVE * u;

const archAt = (x: number) => arch(clamp(x / PAGE_WIDTH));

export const baselineAt = (baseY: number, x: number) => baseY - archAt(x);

export const baselineSlope = (x: number) => {
  const u = clamp(x / PAGE_WIDTH);
  return -(4 * ARCH_LIFT * (1 - 2 * u) + ARCH_EAVE) / PAGE_WIDTH;
};

export const baselineLeftAt = (baseY: number, x: number) => {
  const u = clamp(1 - x / PAGE_WIDTH);
  return baseY - arch(u);
};

export interface InkStroke {
  d: string;
  length: number;
  delay: number;
  duration: number;
  width: number;
}

export interface InkGlyph {
  char: string;
  x: number;
  y: number;
  scale: number;
  rotation: number;
  strokes: InkStroke[];
}

export interface InkLine {
  text: string;
  glyphs: InkGlyph[];
}

const hashSeed = (...parts: number[]) =>
  parts.reduce((seed, part) => Math.imul(seed ^ part, 2654435761) >>> 0, 0x9e3779b9);

const buildGlyph = (
  char: string,
  anchorX: number,
  anchorY: number,
  shrink: number,
  rotation: number,
  seed: number,
  startTime: number,
): { glyph: InkGlyph; endTime: number } => {
  const glyph = GLYPHS[char] ?? FALLBACK;
  const unit = (GLYPH_SIZE / 100) * shrink;
  const cos = Math.cos(rotation);
  const sin = Math.sin(rotation);

  const drawn = glyph.strokes.map((stroke, strokeIndex) => {
    const placed = stroke.map(([x, y]) => {
      const px = x * unit;
      const py = y * unit;
      return [anchorX + px * cos - py * sin, anchorY + px * sin + py * cos] as Point;
    });
    const rough = roughen(placed, hashSeed(seed, strokeIndex + 1));

    return {
      d: toPath(rough),
      length: Math.max(1, lengthOf(rough)),
      width: 1.75 + random(hashSeed(seed, strokeIndex + 11))() * 0.5,
    };
  });

  let cursor = startTime;
  const strokes = drawn.map((stroke) => {
    const duration = Math.min(0.35, Math.max(0.05, stroke.length / 1100));
    const timed = { ...stroke, delay: cursor, duration };
    cursor += duration + 0.015;
    return timed;
  });

  return {
    glyph: { char, x: anchorX, y: anchorY, scale: shrink, rotation, strokes },
    endTime: cursor,
  };
};

export const layoutHandwriting = (
  lines: string[],
  {
    originX = 96,
    firstBaseline = 286,
    lineHeight = 74,
    seed = 7,
  }: { originX?: number; firstBaseline?: number; lineHeight?: number; seed?: number } = {},
): InkLine[] => {
  let characterIndex = 0;
  let clock = 0.55;

  return lines.map((text, lineIndex) => {
    const baseY = firstBaseline + lineHeight * lineIndex;
    let cursor = originX;
    const glyphs: InkGlyph[] = [];

    for (const char of text) {
      const glyph = GLYPHS[char] ?? FALLBACK;
      const u = Math.min(1, Math.max(0, cursor / PAGE_WIDTH));
      const shrink = 1 + 0.05 * 4 * u * (1 - u);
      const y = baselineAt(baseY, cursor);
      const rotation = Math.atan(baselineSlope(cursor));
      const built = buildGlyph(
        char,
        cursor,
        y,
        shrink,
        rotation,
        hashSeed(seed, lineIndex, characterIndex),
        clock,
      );

      glyphs.push(built.glyph);
      clock = built.endTime + (char === ' ' ? 0.06 : 0.04);

      cursor += (glyph.advance * (GLYPH_SIZE / 100) + TRACKING) * shrink;
      characterIndex += 1;
    }

    return { text, glyphs };
  });
};

export const rulePath = (
  y: number,
  {
    x0 = 26,
    x1 = PAGE_WIDTH - 26,
    bend = (x: number) => baselineAt(0, x),
  }: { x0?: number; x1?: number; bend?: (x: number) => number } = {},
): string => {
  const points: Point[] = [];
  const steps = 24;

  for (let index = 0; index <= steps; index += 1) {
    const x = x0 + ((x1 - x0) * index) / steps;
    points.push([x, y + bend(x)]);
  }

  return toPath(points);
};

export const GLYPH_COUNT = Object.keys(GLYPHS).length;
