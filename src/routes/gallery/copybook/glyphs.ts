/**
 * Single-stroke letter skeletons and a seeded roughing pass for the copybook.
 *
 * A glyph is authored in a 100-unit box: y = 0 is the top of the x-height, y = 100 the baseline,
 * negative values rise into ascenders, values above 100 descend. The roughing pass borrows
 * InkFrame's recipe: resample the stroke, push it along its normal with two low-frequency waves
 * plus a little noise, then rebuild it as cubic segments.
 */

import { crestScale, projectY, surfaceOffset, type Side } from './geometry';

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
    strokes: [line(9, 60, 60, 60), arc(34, 60, 26, 34, 0, -300, 14)],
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
  A: {
    advance: 58,
    strokes: [line(30, 8, 8, 100), line(30, 8, 52, 100), line(16, 66, 44, 66)],
  },
  C: {
    advance: 60,
    strokes: [
      [
        [54, 20],
        [42, 8],
        [26, 10],
        [12, 24],
        [8, 52],
        [12, 80],
        [26, 96],
        [44, 96],
        [56, 84],
      ],
    ],
  },
  F: { advance: 56, strokes: [line(16, 8, 16, 100), line(16, 8, 54, 8), line(16, 52, 44, 52)] },
  G: {
    advance: 62,
    strokes: [
      [
        [54, 22],
        [42, 10],
        [24, 10],
        [12, 24],
        [8, 52],
        [12, 80],
        [26, 96],
        [44, 94],
        [54, 82],
        [54, 58],
      ],
      line(54, 58, 28, 58),
    ],
  },
  H: { advance: 58, strokes: [line(10, 8, 10, 100), line(48, 8, 48, 100), line(10, 52, 48, 52)] },
  N: { advance: 58, strokes: [line(10, 8, 10, 100), line(10, 8, 48, 100), line(48, 8, 48, 100)] },
  T: { advance: 56, strokes: [line(8, 8, 48, 8), line(28, 8, 28, 100)] },
  ' ': { advance: 40, strokes: [] },
  '.': { advance: 26, strokes: [dot(18, 94)] },
  ',': { advance: 26, strokes: [line(22, 92, 22, 108), line(22, 108, 10, 126)] },
  ';': { advance: 26, strokes: [dot(18, 84), line(22, 96, 22, 108), line(22, 108, 10, 126)] },
  ':': { advance: 26, strokes: [dot(18, 58), dot(18, 94)] },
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
    { amplitude: 0.28, wavelength: 46 },
    { amplitude: 0.17, wavelength: 19 },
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

    let offset = (rand() - 0.5) * 0.2;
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
// Glyph placement

/** One drawn stroke: path data, playback window and pen width. */
export interface InkStroke {
  /** Flat page-space points, re-projected whenever the notebook tilts. */
  points: Point[];
  d: string;
  start: number;
  end: number;
  width: number;
}

/** One glyph projected onto the page surface. */
export interface InkGlyph {
  x: number;
  y: number;
  strokes: InkStroke[];
}

/** Inputs for placing one glyph on the page. */
export interface GlyphPlacement {
  char: string;
  anchorX: number;
  baseY: number;
  side: Side;
  size: number;
  shrink: number;
  seed: number;
  startTime: number;
}

/** Deterministic 32-bit hash for seeded roughing. */
export const hashSeed = (...parts: number[]) =>
  parts.reduce((seed, part) => Math.imul(seed ^ part, 2654435761) >>> 0, 0x9e3779b9);

/** Advance width of a glyph in its 100-unit box. */
export const advanceOf = (char: string) => (GLYPHS[char] ?? FALLBACK).advance;

/**
 * Project one glyph onto the curved page. Every point takes the arch offset at its own x, so
 * horizontal strokes bow and vertical stems shear with the local contour. Times are raw seconds;
 * the layout normalizes them into playback.
 */
export const buildGlyph = ({
  char,
  anchorX,
  baseY,
  side,
  size,
  shrink,
  seed,
  startTime,
}: GlyphPlacement): { glyph: InkGlyph; endTime: number } => {
  const glyph = GLYPHS[char] ?? FALLBACK;
  const unit = (size / 100) * shrink * crestScale(anchorX, side);
  let cursor = startTime;

  const strokes = glyph.strokes.map((stroke, strokeIndex) => {
    const placed = stroke.map(([x, y]) => {
      const xPage = anchorX + x * unit;
      // Keep the page flat here; the renderer adds the arch for the current tilt.
      const yPage = baseY + (y - 100) * unit;
      return [xPage, yPage] as Point;
    });
    const rough = roughen(placed, hashSeed(seed, strokeIndex + 1));
    const length = Math.max(1, lengthOf(rough));
    const duration = Math.min(0.3, Math.max(0.04, length / 700));
    const built: InkStroke = {
      points: rough,
      d: toPath(rough.map(([x, y]) => [x, y - surfaceOffset(x, side)])),
      start: cursor,
      end: cursor + duration,
      width: 1.55 + random(hashSeed(seed, strokeIndex + 11))() * 0.35,
    };
    cursor += duration + 0.012;
    return built;
  });

  return {
    glyph: {
      x: anchorX,
      y: baseY - surfaceOffset(anchorX, side),
      strokes,
    },
    endTime: cursor,
  };
};

/** Re-projects a flat stroke through the notebook tilt for the current view. */
export const projectStroke = (stroke: InkStroke, side: Side, tilt: number) =>
  toPath(stroke.points.map(([x, y]) => [x, projectY(x, y, side, tilt)]));
