import {
  layoutNextLine,
  prepareWithSegments,
  type LayoutCursor,
  type PreparedTextWithSegments,
} from '@chenglou/pretext';

import type { Slot } from './geometry.js';

export { shotEnvelope } from './geometry.js';

/** Logical stage the silhouette and type are designed against. */
export const STAGE_WIDTH = 900;
export const STAGE_HEIGHT = 560;

export type VariantId = 'readable' | 'cinematic';

export interface VariantConfig {
  readonly id: VariantId;
  readonly label: string;
  readonly fontPx: number;
  readonly lineHeight: number;
  readonly letterSpacing: number;
  /** Slot narrower than this is held back so short rows cannot eat the passage. */
  readonly minSlotWidth: number;
  readonly inkAlpha: number;
  readonly rotateDeg: number;
  readonly zoom: number;
}

export const VARIANTS: Record<VariantId, VariantConfig> = {
  readable: {
    id: 'readable',
    label: 'Readable',
    fontPx: 19,
    lineHeight: 27,
    letterSpacing: 0,
    minSlotWidth: 40,
    inkAlpha: 0.9,
    rotateDeg: 0,
    zoom: 1.012,
  },
  cinematic: {
    id: 'cinematic',
    label: 'Cinematic',
    fontPx: 10,
    lineHeight: 12.5,
    letterSpacing: 0.25,
    minSlotWidth: 24,
    inkAlpha: 0.95,
    rotateDeg: 1.1,
    zoom: 1.04,
  },
};

export const READABLE_TEXT =
  'Down, down, down. Would the fall never come to an end? Either the well was very deep, or she fell very slowly, for she had plenty of time as she went down to look about her and to wonder what was going to happen next. First, she tried to look down and make out what she was coming to, but it was too dark to see anything. Then she looked at the sides of the well.';

const SHORT_TEXT =
  'Down, down, down. Would the fall never come to an end? Either the well was very deep, or she fell very slowly.';

const FALL_PASSAGE =
  'Either the well was very deep, or she fell very slowly, for she had plenty of time as she went down to look about her and to wonder what was going to happen next. First, she tried to look down and make out what she was coming to, but it was too dark to see anything; then she looked at the sides of the well, and noticed that they were filled with cupboards and book-shelves; here and there she saw maps and pictures hung upon pegs. She took down a jar from one of the shelves as she passed; it was labelled “ORANGE MARMALADE”, but to her great disappointment it was empty.';

export const CINEMATIC_TEXT = `${FALL_PASSAGE} ${FALL_PASSAGE} ${FALL_PASSAGE} ${FALL_PASSAGE}`;

export interface PlacedLine {
  readonly text: string;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly order: number;
}

/**
 * Paint the keyhole Alice falls through. Circle and shaft are filled separately so their overlap
 * stays solid instead of cancelling under a shared path's winding rule.
 */
export const paintSilhouette = (ctx: CanvasRenderingContext2D): void => {
  ctx.beginPath();
  ctx.arc(450, 196, 112, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(410, 286);
  ctx.bezierCurveTo(360, 340, 300, 470, 286, 548);
  ctx.lineTo(614, 548);
  ctx.bezierCurveTo(600, 470, 540, 340, 490, 286);
  ctx.closePath();
  ctx.fill();
};

/**
 * Carve horizontal text slots out of the silhouette.
 *
 * Each band is one slot spanning the silhouette's leftmost and rightmost ink. A single span per row
 * keeps words intact where raised arms create gaps beside the dress; the silhouette clip still
 * trims glyphs back to the drawn shape.
 */
export const carveSlots = (
  ctx: CanvasRenderingContext2D,
  lineHeight: number,
  minSlotWidth: number,
  width = STAGE_WIDTH,
  height = STAGE_HEIGHT,
): Slot[] => {
  const { data } = ctx.getImageData(0, 0, width, height);
  const slots: Slot[] = [];
  let topmost = height;

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      if (data[(y * width + x) * 4 + 3] > 110) {
        topmost = Math.min(topmost, y);
        x = width;
      }
    }
    if (topmost < height) break;
  }

  for (let band = 0; band * lineHeight < height; band += 1) {
    const y = Math.round(band * lineHeight + lineHeight * 0.62);
    if (y >= height) break;
    if (y < topmost + lineHeight * 0.9 || y > height - lineHeight * 0.6) continue;

    let first = -1;
    let last = -1;

    for (let x = 0; x < width; x += 1) {
      if (data[(y * width + x) * 4 + 3] > 110) {
        if (first < 0) first = x;
        last = x;
      }
    }

    if (first >= 0 && last - first >= minSlotWidth) {
      slots.push({ x: first, y, width: last - first });
    }
  }

  return slots;
};

/** Lay a passage through the silhouette with Pretext. */
export const layoutIntoSlots = (
  prepared: PreparedTextWithSegments,
  slots: Slot[],
  align: 'center' | 'left',
  inset: number,
): PlacedLine[] => {
  const lines: PlacedLine[] = [];
  let cursor: LayoutCursor | undefined;

  for (const slot of slots) {
    const usable = slot.width - inset * 2;
    if (usable <= 0) continue;

    const line = layoutNextLine(prepared, usable, cursor);
    if (!line) break;

    const x = align === 'center' ? slot.x + inset + (usable - line.width) / 2 : slot.x + inset;

    lines.push({
      text: line.text,
      x,
      y: slot.y,
      width: line.width,
      order: lines.length,
    });
    cursor = line.end;
  }

  return lines;
};

export interface Scene {
  readonly lines: PlacedLine[];
  readonly font: string;
  readonly config: VariantConfig;
  /** Stage-sized alpha mask: text is composited into it after drawing. */
  readonly mask: HTMLCanvasElement;
}

/**
 * Prepare one variant of the shot. Client-only: Pretext measures through a canvas.
 *
 * At phone widths the 900-unit stage is scaled down to ~a third, so the compact settings enlarge
 * the type in stage units until it lands at a readable CSS size on screen.
 */
export const buildScene = (variant: VariantId, compact = false): Scene => {
  const base = VARIANTS[variant];
  const config: VariantConfig = compact
    ? {
        ...base,
        fontPx: variant === 'readable' ? 40 : 17,
        lineHeight: variant === 'readable' ? 56 : 21,
        minSlotWidth: variant === 'readable' ? 120 : 48,
      }
    : base;
  const text = variant === 'readable' ? (compact ? SHORT_TEXT : READABLE_TEXT) : CINEMATIC_TEXT;

  const mask = document.createElement('canvas');
  mask.width = STAGE_WIDTH;
  mask.height = STAGE_HEIGHT;
  const maskCtx = mask.getContext('2d');

  if (!maskCtx) throw new Error('2D canvas unavailable');

  maskCtx.fillStyle = '#000';
  paintSilhouette(maskCtx);

  const slots = carveSlots(maskCtx, config.lineHeight, config.minSlotWidth);

  const font = `${config.fontPx}px Itim, cursive`;
  const prepared = prepareWithSegments(text, font, {
    letterSpacing: config.letterSpacing,
  });

  return {
    lines: layoutIntoSlots(prepared, slots, 'center', variant === 'readable' ? 8 : 5),
    font,
    config,
    mask,
  };
};

/** The object the passage names: a jar on the shelf, labelled in the text itself. */
export const JAR_WIDTH = 160;
export const JAR_HEIGHT = 190;

export interface PropScene {
  readonly lines: PlacedLine[];
  readonly font: string;
  readonly mask: HTMLCanvasElement;
}

export const buildJarScene = (): PropScene => {
  const mask = document.createElement('canvas');
  mask.width = JAR_WIDTH;
  mask.height = JAR_HEIGHT;
  const ctx = mask.getContext('2d');
  if (!ctx) throw new Error('2D canvas unavailable');

  ctx.fillStyle = '#000';
  ctx.beginPath();
  ctx.roundRect(12, 68, 136, 114, 22);
  ctx.fill();
  ctx.beginPath();
  ctx.roundRect(56, 46, 48, 26, 6);
  ctx.fill();
  ctx.beginPath();
  ctx.roundRect(38, 18, 84, 24, 7);
  ctx.fill();

  const font = '9px Itim, cursive';
  const slots = carveSlots(ctx, 11, 26, JAR_WIDTH, JAR_HEIGHT);
  const prepared = prepareWithSegments('ORANGE MARMALADE '.repeat(10), font);

  return { lines: layoutIntoSlots(prepared, slots, 'center', 3), font, mask };
};

export interface Fragment {
  readonly text: string;
  readonly x: number;
  readonly y: number;
  readonly speed: number;
  readonly size: number;
  readonly rotation: number;
}

const mulberry32 = (seed: number): (() => number) => {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

/** Loose words from the passage, drifting up the sides of the well like passing shelves. */
export const buildFragments = (): Fragment[] => {
  const random = mulberry32(19);
  const words = [
    'down',
    'down, down',
    'cupboards',
    'book-shelves',
    'maps',
    'pictures',
    'pegs',
    'jar',
    'marmalade',
    'deep',
    'slowly',
    'dark',
    'well',
    'fall',
  ];

  const count = 22;
  const span = STAGE_HEIGHT + 100;

  return Array.from({ length: count }, (_, index) => {
    const right = index % 2 === 1;
    return {
      text: words[Math.floor(random() * words.length)] ?? 'down',
      x: right ? 650 + random() * 210 : 20 + random() * 220,
      y: (index / count) * span + random() * 26,
      speed: 55 + random() * 95,
      size: 13 + Math.round(random() * 13),
      rotation: (random() - 0.5) * 0.35,
    };
  });
};

export const TUNNEL_TILE_HEIGHT = 560;

const INK = '#10233d';
const WALL_INK = '#4f3d30';
const WALL_FONT = 'Itim, cursive';
const WALL_TEXT = `${FALL_PASSAGE} ${FALL_PASSAGE} ${FALL_PASSAGE}`;
const ENGRAVING_TEXT = `${FALL_PASSAGE} ${FALL_PASSAGE} ${SHORT_TEXT}`;

/**
 * Grain of every engraved contour in the well.
 *
 * This is the one size control for contour text, and it is not a plain zoom: `1` is the finest
 * engraving. Larger values draw bigger glyphs but also coarsen the drawing itself, so contours take
 * fewer samples, hatching opens up, brick faces carry fewer lines, and detail passes fall away.
 * Smaller values do the reverse.
 */
export const CONTOUR_GRAIN = 3;

/** Grain for the build in progress; set by buildCinematic so the UI can rebuild at any value. */
let renderGrain = CONTOUR_GRAIN;

const grainFont = (basePx: number, scale = renderGrain): string =>
  `${Number((basePx * scale).toFixed(2))}px ${WALL_FONT}`;
const grainCount = (base: number, min = 1): number => Math.max(min, Math.round(base / renderGrain));
const grainSpace = (space: number, scale = renderGrain): number =>
  Number((space * scale).toFixed(2));

interface Point {
  readonly x: number;
  readonly y: number;
}

const preparedCache = new Map<string, PreparedTextWithSegments>();

const prepare = (text: string, font: string): PreparedTextWithSegments => {
  const key = `${font}\u0000${text}`;
  const hit = preparedCache.get(key);
  if (hit) return hit;

  const made = prepareWithSegments(text, font);
  preparedCache.set(key, made);
  return made;
};

const cubicPoints = (
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  x3: number,
  y3: number,
  steps = 32,
): Point[] => {
  const points: Point[] = [];
  const sampled = grainCount(steps, 4);
  for (let i = 0; i <= sampled; i += 1) {
    const t = i / sampled;
    const u = 1 - t;
    points.push({
      x: u * u * u * x0 + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * x3,
      y: u * u * u * y0 + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * y3,
    });
  }
  return points;
};

const ellipsePoints = (
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  rotation = 0,
  steps = 72,
): Point[] => {
  const points: Point[] = [];
  const cos = Math.cos(rotation);
  const sin = Math.sin(rotation);
  const sampled = grainCount(steps, 8);
  for (let i = 0; i < sampled; i += 1) {
    const angle = (i / sampled) * Math.PI * 2;
    const x = Math.cos(angle) * rx;
    const y = Math.sin(angle) * ry;
    points.push({ x: cx + x * cos - y * sin, y: cy + x * sin + y * cos });
  }
  return points;
};

const roundRectPoints = (
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
): Point[] => {
  const r = Math.min(radius, width / 2, height / 2);
  const points: Point[] = [];
  const corners = [
    { cx: x + width - r, cy: y + r, start: -Math.PI / 2 },
    { cx: x + width - r, cy: y + height - r, start: 0 },
    { cx: x + r, cy: y + height - r, start: Math.PI / 2 },
    { cx: x + r, cy: y + r, start: Math.PI },
  ];

  const sampled = grainCount(6, 3);
  for (const corner of corners) {
    for (let i = 0; i <= sampled; i += 1) {
      const angle = corner.start + (i / sampled) * (Math.PI / 2);
      points.push({
        x: corner.cx + Math.cos(angle) * r,
        y: corner.cy + Math.sin(angle) * r,
      });
    }
  }
  return points;
};

const fillPaper = (
  ctx: CanvasRenderingContext2D,
  points: Point[],
  alpha = 1,
  color = '#fffdf6',
): void => {
  const first = points[0];
  if (!first) return;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.beginPath();
  ctx.moveTo(first.x, first.y);
  for (const point of points) ctx.lineTo(point.x, point.y);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
};

const linePoints = (x0: number, y0: number, x1: number, y1: number): Point[] => [
  { x: x0, y: y0 },
  { x: x1, y: y1 },
];

const scalePoints = (points: Point[], cx: number, cy: number, factor: number): Point[] =>
  points.map((point) => ({
    x: cx + (point.x - cx) * factor,
    y: cy + (point.y - cy) * factor,
  }));

const offsetPoints = (points: Point[], distance: number): Point[] => {
  const offsets: Point[] = [];

  for (let i = 0; i < points.length; i += 1) {
    const before = points[Math.max(0, i - 1)] ?? points[i];
    const after = points[Math.min(points.length - 1, i + 1)] ?? points[i];
    const point = points[i];
    if (!before || !after || !point) continue;

    const dx = after.x - before.x;
    const dy = after.y - before.y;
    const length = Math.hypot(dx, dy) || 1;
    offsets.push({ x: point.x - (dy / length) * distance, y: point.y + (dx / length) * distance });
  }

  return offsets;
};

const pathLengths = (points: Point[]): number[] => {
  const lengths: number[] = [0];
  let total = 0;

  for (let i = 1; i < points.length; i += 1) {
    const before = points[i - 1];
    const after = points[i];
    if (!before || !after) continue;
    total += Math.hypot(after.x - before.x, after.y - before.y);
    lengths.push(total);
  }

  return lengths;
};

const pointOnPath = (
  points: Point[],
  lengths: number[],
  distance: number,
): { x: number; y: number; angle: number } => {
  let low = 1;
  let high = lengths.length - 1;

  while (low < high) {
    const mid = Math.floor((low + high) / 2);
    if ((lengths[mid] ?? 0) < distance) low = mid + 1;
    else high = mid;
  }

  const index = Math.min(low, points.length - 1);
  const before = points[index - 1] ?? points[0] ?? { x: 0, y: 0 };
  const after = points[index] ?? before;
  const start = lengths[index - 1] ?? 0;
  const end = lengths[index] ?? start;
  const t = end > start ? (distance - start) / (end - start) : 0;

  return {
    x: before.x + (after.x - before.x) * t,
    y: before.y + (after.y - before.y) * t,
    angle: Math.atan2(after.y - before.y, after.x - before.x),
  };
};

/** Pretext measures each word, then the word is set on the tangent of a drawn line. */
const drawPathText = (
  ctx: CanvasRenderingContext2D,
  text: string,
  font: string,
  points: Point[],
  options: { start?: number; tracking?: number; inset?: number } = {},
): void => {
  if (points.length < 2) return;

  const lengths = pathLengths(points);
  const total = lengths[lengths.length - 1] ?? 0;
  const inset = options.inset ?? 1.5;
  if (total <= inset * 2) return;

  const prepared = prepare(text, font);
  const segments = prepared.segments;
  const widths = prepared.widths;
  if (segments.length === 0) return;

  const tracking = options.tracking ?? 0.3;
  let index = Math.max(0, Math.floor(options.start ?? 0));
  let distance = inset;
  let drawn = 0;

  ctx.font = font;

  while (distance < total - inset && drawn < 600) {
    const slot = index % segments.length;
    const segment = segments[slot] ?? '';
    const width = widths[slot] ?? 0;
    index += 1;

    if (!segment || width <= 0) {
      distance += tracking;
      continue;
    }
    if (segment.trim().length === 0) {
      distance += width + tracking;
      continue;
    }
    if (distance + width > total - inset) break;

    const at = pointOnPath(points, lengths, distance + width / 2);
    ctx.save();
    ctx.translate(at.x, at.y);
    ctx.rotate(at.angle);
    ctx.fillText(segment, 0, 0);
    ctx.restore();

    distance += width + tracking;
    drawn += 1;
  }
};

const cylinderPath = (
  left: number,
  width: number,
  y: number,
  bow: number,
  phase: number,
): Point[] => {
  const points: Point[] = [];
  const steps = 36;

  for (let step = 0; step <= steps; step += 1) {
    const t = step / steps;
    points.push({
      x: left + t * width,
      y: y - bow * Math.sin(t * Math.PI) + Math.sin(t * Math.PI * 3 + phase) * 1.5,
    });
  }

  return points;
};

const setText = (
  ctx: CanvasRenderingContext2D,
  text: string,
  path: Point[],
  font: string,
  alpha: number,
  start = 0,
  tracking = 0.35,
): void => {
  ctx.globalAlpha = alpha;
  drawPathText(ctx, text, font, path, { start, tracking, inset: 1.5 });
  ctx.globalAlpha = 1;
};

const SPINE_WORDS = [
  'maps',
  'pictures',
  'cupboards',
  'book-shelves',
  'marmalade',
  'pegs',
  'down',
  'well',
  'dark',
  'slowly',
];

/** A shelf is a curved run of words with book spines and stacked horizontal word-books. */
const drawWordShelf = (
  ctx: CanvasRenderingContext2D,
  left: number,
  right: number,
  y: number,
  random: () => number,
): void => {
  const width = right - left;

  // Plank: lengths of grain, darkest along the front edge.
  const plankLines = grainCount(5);
  for (let line = 0; line < plankLines; line += 1) {
    const inset = line * 2.2;
    setText(
      ctx,
      'book-shelves wood grain brackets ',
      cylinderPath(
        left + inset,
        width - inset * 2,
        y - 11 + line * grainSpace(3.6),
        5 - line,
        random() * 3,
      ),
      grainFont(6.2 - line * 0.35),
      0.9 - line * 0.09,
      line * 13 + left * 0.2,
    );
  }

  // A thin shadow under the lip.
  setText(
    ctx,
    'shelves ',
    cylinderPath(left + 4, width - 8, y + 3.5, 5, random() * 2),
    grainFont(4.6),
    0.42,
    left,
  );

  // Triangular brackets under the plank, as in the storybook well.
  for (const at of [0.16, 0.83]) {
    const x = left + width * at;
    const bracket = [
      ...cubicPoints(x, y + 4, x + 1, y + 12, x + 5, y + 20, x + 15, y + 24, 10),
      ...cubicPoints(x + 15, y + 24, x + 24, y + 18, x + 30, y + 9, x + 33, y + 4, 10),
    ];
    setText(ctx, 'brackets ', bracket, grainFont(5.6), 0.82, 7);
    setText(ctx, 'wood ', linePoints(x + 2, y + 6, x + 12, y + 22), grainFont(3.8), 0.32, 3);
  }
};

const drawPegRail = (
  ctx: CanvasRenderingContext2D,
  left: number,
  right: number,
  y: number,
): void => {
  const width = right - left;
  setText(ctx, 'pegs coats hats ', cylinderPath(left, width, y, 5, 0.7), grainFont(6), 0.82, 2);
  setText(
    ctx,
    'pegs ',
    cylinderPath(left + 3, width - 6, y + 3.5, 5, 1.9),
    grainFont(4.2),
    0.36,
    9,
  );
  for (const at of [0.28, 0.68]) {
    const x = left + width * at;
    setText(ctx, 'pegs ', linePoints(x, y + 2, x, y + 12), grainFont(5), 0.82, 1);
    setText(
      ctx,
      'pegs ',
      [...ellipsePoints(x + 2, y + 13, 3.6, 2.8, 0, 16), { x: x + 2, y: y + 13 }],
      grainFont(4.4),
      0.9,
      2,
    );
    setText(ctx, 'hats ', linePoints(x - 9, y + 12, x - 1, y + 12), grainFont(4.2), 0.7, 2);
  }
};

const drawWordFrame = (
  ctx: CanvasRenderingContext2D,
  left: number,
  top: number,
  width: number,
  height: number,
  rotation: number,
): void => {
  ctx.save();
  ctx.translate(left + width / 2, top + height / 2);
  ctx.rotate(rotation);

  const outer = roundRectPoints(-width / 2, -height / 2, width, height, 2);
  fillPaper(ctx, outer, 0.94, '#f2e4cc');
  setText(ctx, ENGRAVING_TEXT, [...outer, outer[0] ?? { x: 0, y: 0 }], grainFont(5.2), 1, 9);

  const inner = roundRectPoints(-width / 2 + 6, -height / 2 + 6, width - 12, height - 12, 1);
  fillPaper(ctx, inner, 0.88, '#fbf3e4');
  setText(ctx, ENGRAVING_TEXT, [...inner, inner[0] ?? { x: 0, y: 0 }], grainFont(4.4), 0.42, 23);

  setText(
    ctx,
    'pictures ',
    cylinderPath(-width / 2 + 9, width - 18, 2, 2, 0.4),
    grainFont(5),
    0.52,
    4,
  );

  // Hanging wire and peg.
  setText(
    ctx,
    'pegs ',
    cubicPoints(
      -width / 2 + 4,
      -height / 2,
      -width / 4,
      -height / 2 - 16,
      width / 4,
      -height / 2 - 16,
      width / 2 - 4,
      -height / 2,
      12,
    ),
    grainFont(4),
    0.4,
    0,
  );
  ctx.restore();
};

const drawWordMap = (
  ctx: CanvasRenderingContext2D,
  left: number,
  top: number,
  width: number,
  height: number,
): void => {
  const outline = [
    ...cubicPoints(
      left,
      top + 6,
      left + width * 0.32,
      top - 5,
      left + width * 0.68,
      top + 8,
      left + width,
      top,
      10,
    ),
    ...cubicPoints(
      left + width,
      top,
      left + width - 6,
      top + height * 0.36,
      left + width + 3,
      top + height * 0.7,
      left + width - 4,
      top + height,
      10,
    ),
    ...cubicPoints(
      left + width - 4,
      top + height,
      left + width * 0.62,
      top + height + 7,
      left + width * 0.3,
      top + height - 7,
      left,
      top + height,
      10,
    ),
    ...cubicPoints(
      left,
      top + height,
      left + 5,
      top + height * 0.66,
      left - 3,
      top + height * 0.34,
      left,
      top + 6,
      10,
    ),
  ];
  fillPaper(ctx, outline, 0.9, '#f3e7d2');
  setText(ctx, ENGRAVING_TEXT, outline, grainFont(5), 0.92, 3);

  // Grid, route, and a cross marker.
  for (let line = 1; line < 3; line += 1) {
    setText(
      ctx,
      'maps ',
      linePoints(left + 8, top + (height / 3) * line, left + width - 8, top + (height / 3) * line),
      grainFont(4.2),
      0.34,
      line * 11,
    );
    setText(
      ctx,
      'pictures ',
      linePoints(left + (width / 3) * line, top + 7, left + (width / 3) * line, top + height - 7),
      grainFont(4.2),
      0.3,
      line * 13,
    );
  }
  setText(
    ctx,
    'maps ',
    cubicPoints(
      left + 12,
      top + height * 0.72,
      left + width * 0.35,
      top + height * 0.56,
      left + width * 0.62,
      top + height * 0.78,
      left + width - 14,
      top + height * 0.6,
      14,
    ),
    grainFont(4.6),
    0.56,
    2,
  );
  ctx.globalAlpha = 0.66;
  ctx.fillText('X', left + width * 0.62, top + height * 0.58);
  ctx.globalAlpha = 1;

  // Peg and string.
  setText(
    ctx,
    'pegs ',
    cubicPoints(
      left + width * 0.18,
      top + 2,
      left + width * 0.38,
      top - 16,
      left + width * 0.62,
      top - 16,
      left + width * 0.82,
      top + 2,
      12,
    ),
    grainFont(4),
    0.42,
    0,
  );
};

/**
 * One course of bricks laid around the well. The mortar and joints are text too, so the wall stays
 * a calligram: brick faces hold tiny passages, seams hold punctuation.
 */
const drawBrickWall = (
  ctx: CanvasRenderingContext2D,
  left: number,
  right: number,
  bow: number,
  alpha: number,
  random: () => number,
  detail: number,
): void => {
  const width = right - left;
  const rows = Math.ceil(TUNNEL_TILE_HEIGHT / 28);
  const depthAt = (x: number): number =>
    0.24 + 0.76 * Math.min(1, Math.abs(x - STAGE_WIDTH / 2) / 255);

  for (let row = 0; row < rows; row += 1) {
    const y = row * 28;

    // Mortar is a run of em dashes stepped along the cylinder, so the line stays a text line.
    ctx.font = grainFont(5.6);
    ctx.globalAlpha = alpha * 1.3;
    for (let mx = left; mx < right; mx += grainSpace(2.4)) {
      const t = (mx - left) / width;
      const my = y - bow * Math.sin(t * Math.PI);
      ctx.fillText('—', mx, my);
      ctx.globalAlpha = alpha * 0.45;
      ctx.fillText('—', mx, my + grainSpace(2.1));
      ctx.globalAlpha = alpha * 1.3 * depthAt(mx);
    }
    ctx.globalAlpha = 1;

    const brickWidth = 64 * renderGrain;
    const offset = (row % 2) * brickWidth * 0.5;
    for (let x = left - offset; x < right; x += brickWidth) {
      const x0 = Math.max(left + 3, x + 3);
      const x1 = Math.min(right - 3, x + brickWidth - 3);
      if (x1 - x0 < grainSpace(18)) continue;

      if (x > left + 5 && x < right - 5) {
        ctx.font = grainFont(6);
        ctx.globalAlpha = alpha * 1.25 * depthAt(x);
        for (let jy = y + 1; jy < y + 28; jy += grainSpace(2.8)) {
          ctx.fillText('|', x, jy);
        }
        ctx.globalAlpha = alpha * 0.55 * depthAt(x);
        for (let jy = y + 2.4; jy < y + 28; jy += grainSpace(2.8)) {
          ctx.fillText('|', x + grainSpace(0.8), jy);
        }
        ctx.globalAlpha = 1;
      }

      const detailLines = Math.max(1, Math.round(detail / renderGrain ** 2));
      const lineGap = grainSpace(7);
      const blockTop = y + (28 - (detailLines - 1) * lineGap) / 2;
      for (let line = 0; line < detailLines; line += 1) {
        const inset = 4 + (line % 2) * 2;
        setText(
          ctx,
          WALL_TEXT,
          cylinderPath(
            x0 + inset,
            x1 - x0 - inset * 2,
            blockTop + line * lineGap,
            1.2,
            row * 0.9 + line,
          ),
          grainFont(4 + line * 0.25),
          alpha * (0.72 + random() * 0.5),
          row * 31 + line * 7 + x,
        );
      }
    }
  }
};

const buildCylinderTile = (): HTMLCanvasElement => {
  const scale = 2;
  const canvas = document.createElement('canvas');
  canvas.width = STAGE_WIDTH * scale;
  canvas.height = TUNNEL_TILE_HEIGHT * scale;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D canvas unavailable');

  ctx.save();
  ctx.scale(scale, scale);
  ctx.fillStyle = WALL_INK;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const random = mulberry32(97);

  // Brick courses on both curved walls. The shaft closes behind Alice with a dimmer far wall.
  drawBrickWall(ctx, 0, 900, 24, 0.64, random, 3);

  // A few shelves and a peg rail, close to the storybook well.
  ctx.fillStyle = INK;
  drawWordShelf(ctx, 10, 226, 150, random);
  drawPegRail(ctx, 26, 174, 252);
  drawWordShelf(ctx, 18, 242, 372, random);
  drawWordShelf(ctx, 8, 204, 500, random);
  drawWordFrame(ctx, 66, 182, 54, 46, -0.03);

  drawWordShelf(ctx, 664, 894, 94, random);
  drawWordShelf(ctx, 646, 884, 262, random);
  drawWordMap(ctx, 764, 306, 82, 68);
  drawWordShelf(ctx, 690, 900, 470, random);

  // Gallery wall for the final push-in: framed plates and maps flank Alice.
  drawWordFrame(ctx, 238, 170, 60, 50, 0.035);
  drawWordFrame(ctx, 584, 196, 64, 54, -0.03);
  drawWordMap(ctx, 274, 236, 92, 74);
  drawWordMap(ctx, 540, 246, 88, 72);

  ctx.fillStyle = WALL_INK;
  ctx.globalAlpha = 1;
  ctx.restore();

  return canvas;
};

export interface WallLayer {
  readonly canvas: HTMLCanvasElement;
  readonly speed: number;
}

export const ALICE_WIDTH = 320;
export const ALICE_HEIGHT = 480;

const buildAlice = (): HTMLCanvasElement => {
  const scale = 2;
  const canvas = document.createElement('canvas');
  canvas.width = ALICE_WIDTH * scale;
  canvas.height = ALICE_HEIGHT * scale;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D canvas unavailable');

  ctx.scale(scale, scale);
  ctx.fillStyle = INK;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  let start = 0;

  const trace = (points: Point[], closed: boolean): void => {
    const first = points[0];
    if (!first) return;
    ctx.beginPath();
    ctx.moveTo(first.x, first.y);
    for (let i = 1; i < points.length; i += 1) {
      const point = points[i];
      if (point) ctx.lineTo(point.x, point.y);
    }
    if (closed) ctx.closePath();
  };

  const paperFill = (points: Point[]): void => {
    ctx.save();
    trace(points, true);
    ctx.fillStyle = '#fffdf6';
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = INK;
  };

  const contour = (points: Point[], size: number, alpha: number, closed = false): void => {
    const path = closed ? [...points, points[0] ?? { x: 0, y: 0 }] : points;
    const total = pathLengths(points)[points.length - 1] ?? 0;
    const xs = points.map((point) => point.x);
    const ys = points.map((point) => point.y);
    const span = Math.min(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
    const detailScale = Math.min(renderGrain, 1.5 + Math.abs(span) / 55);
    start += 37;
    ctx.globalAlpha = alpha;
    drawPathText(ctx, ENGRAVING_TEXT, grainFont(size, detailScale), path, {
      start,
      tracking: grainSpace(0.16, detailScale),
      inset: grainSpace(1, detailScale),
    });
    if (alpha >= 0.8 && (renderGrain <= 1.25 || total > 120)) {
      start += 13;
      drawPathText(ctx, ENGRAVING_TEXT, grainFont(size, detailScale), path, {
        start: start + 5,
        tracking: grainSpace(0.12, detailScale),
        inset: grainSpace(1, detailScale),
      });
    }
    ctx.globalAlpha = 1;
  };

  const shade = (
    points: Point[],
    left: number,
    top: number,
    right: number,
    bottom: number,
    gap: number,
    size: number,
    alpha: number,
  ): void => {
    ctx.save();
    trace(points, true);
    ctx.clip();
    for (let y = top; y <= bottom; y += grainSpace(gap)) {
      start += 23;
      ctx.globalAlpha = alpha;
      drawPathText(ctx, ENGRAVING_TEXT, grainFont(size), linePoints(left, y, right, y), {
        start,
        tracking: grainSpace(0.08),
        inset: 0,
      });
    }
    ctx.restore();
    ctx.globalAlpha = 1;
  };

  // Hair: a swept mass behind the face, then loose strands that lift with the fall.
  const hairMass = [
    { x: 128, y: 88 },
    { x: 122, y: 64 },
    { x: 130, y: 44 },
    { x: 148, y: 32 },
    { x: 168, y: 30 },
    { x: 188, y: 42 },
    { x: 199, y: 62 },
    { x: 200, y: 88 },
    { x: 196, y: 112 },
    { x: 186, y: 130 },
    { x: 176, y: 138 },
    { x: 170, y: 126 },
    { x: 178, y: 108 },
    { x: 180, y: 90 },
    { x: 168, y: 80 },
    { x: 148, y: 80 },
    { x: 134, y: 88 },
    { x: 130, y: 104 },
    { x: 126, y: 118 },
    { x: 124, y: 104 },
  ];
  contour(hairMass, 6.2, 0.85, true);
  shade(hairMass, 122, 32, 200, 140, 7.5, 4.4, 0.3);

  const strandCount = grainCount(20, 9);
  for (let strand = 0; strand < strandCount; strand += 1) {
    const t = strand / (strandCount - 1);
    const rootX = 134 + t * 44;
    const rootY = 38 + Math.sin(t * Math.PI) * 6;
    const spread = (t - 0.5) * 2;
    const tipX = 76 + t * 116 + spread * 10;
    const tipY = 92 + Math.abs(spread) * 44 + (strand % 4) * 9;
    contour(
      cubicPoints(
        rootX,
        rootY,
        rootX - 34 + t * 22,
        rootY + 24,
        tipX + spread * 16,
        tipY - 26,
        tipX,
        tipY,
        24,
      ),
      5 + (strand % 3) * 0.45,
      0.52 + (strand % 4) * 0.08,
    );
  }

  // Locks over the shoulders.
  for (const [x, y, dx] of [
    [126, 108, -24],
    [124, 126, -18],
    [190, 112, 22],
    [194, 132, 16],
  ] as const) {
    contour(
      cubicPoints(x, y, x + dx * 0.4, y + 26, x + dx * 0.7, y + 48, x + dx, y + 66, 18),
      4.8,
      0.55,
    );
  }

  // Ribbon bow at the crown.
  for (const side of [-1, 1]) {
    const loop = ellipsePoints(161 + side * 13, 37, 12, 8, side * 0.35, 30);
    contour(loop, 5.2, 0.95, true);
    contour(scalePoints(loop, 161 + side * 13, 37, 0.5), 4.2, 0.5, true);
    contour(
      cubicPoints(
        157 + side * 4,
        44,
        151 + side * 12,
        54,
        148 + side * 17,
        64,
        144 + side * 20,
        70,
        12,
      ),
      4.8,
      0.82,
    );
  }
  contour(ellipsePoints(161, 40, 5, 6, 0, 18), 5.4, 0.95, true);

  // Face, eyes, nose, smile. Features are glyphs, not filled shapes.
  const face = [
    ...cubicPoints(130, 92, 132, 66, 152, 54, 170, 58, 20),
    ...cubicPoints(170, 58, 186, 61, 193, 76, 192, 74, 14),
    ...cubicPoints(192, 74, 198, 98, 190, 120, 174, 134, 18),
    ...cubicPoints(174, 134, 160, 142, 144, 136, 136, 124, 18),
    ...cubicPoints(136, 124, 128, 112, 126, 100, 130, 92, 14),
  ];
  paperFill(face);
  contour(face, 5.4, 0.95, true);

  for (const [eyeX, eyeY] of [
    [148, 97],
    [179, 95],
  ] as const) {
    if (renderGrain >= 2.5) {
      // At coarse grain an eye-sized ring of words collapses; one heavy pupil reads better.
      ctx.globalAlpha = 1;
      ctx.font = grainFont(6.2, 1.5);
      ctx.fillText('●', eyeX, eyeY);
    } else {
      const eye = ellipsePoints(eyeX, eyeY, 7.4, 4.8, 0, 24);
      contour(eye, 3.4, 0.9, true);
      ctx.globalAlpha = 1;
      ctx.font = grainFont(4.6, Math.min(renderGrain, 1.7));
      ctx.fillText('●', eyeX + 0.4, eyeY + 0.4);
    }
    contour(
      cubicPoints(
        eyeX - 9,
        eyeY - 7,
        eyeX - 4,
        eyeY - 11,
        eyeX + 4,
        eyeY - 11,
        eyeX + 9,
        eyeY - 7,
        10,
      ),
      3.5,
      0.85,
    );
  }
  contour(cubicPoints(162, 104, 165, 109, 163, 114, 157, 115, 10), 3.8, 0.9);
  contour(cubicPoints(149, 116, 142, 113, 138, 116, 136, 120, 8), 3.2, 0.45);
  contour(cubicPoints(176, 114, 182, 112, 186, 114, 188, 118, 8), 3.2, 0.45);
  contour(cubicPoints(149, 121, 157, 128, 167, 128, 174, 120, 14), 3.9, 1);
  contour(cubicPoints(155, 128, 160, 131, 166, 130, 170, 127, 8), 3.2, 0.6);
  ctx.globalAlpha = 0.5;
  ctx.fillText('· ·', 143, 112);
  ctx.globalAlpha = 1;

  // Neck and bodice.
  contour(linePoints(154, 136, 152, 154), 4.8, 0.65);
  contour(linePoints(172, 136, 174, 154), 4.8, 0.65);
  const bodice = [
    { x: 134, y: 154 },
    { x: 150, y: 162 },
    { x: 164, y: 164 },
    { x: 180, y: 154 },
    { x: 188, y: 168 },
    { x: 182, y: 198 },
    { x: 178, y: 206 },
    { x: 142, y: 206 },
    { x: 138, y: 198 },
    { x: 132, y: 168 },
  ];
  contour(bodice, 6, 0.92, true);
  const bodiceFolds = grainCount(4, 2);
  for (let fold = 0; fold < bodiceFolds; fold += 1) {
    const t = fold / (bodiceFolds - 1);
    contour(
      cubicPoints(146 + t * 9, 164, 146 + t * 9, 178, 146 + t * 8, 190, 146 + t * 7, 202, 10),
      3.9,
      0.4,
    );
  }

  // Puffed sleeves.
  for (const side of [-1, 1]) {
    const sleeve = ellipsePoints(156 + side * 44, 162, 18, 16, side * 0.2, 28);
    contour(sleeve, 5.8, 0.9, true);
    contour(scalePoints(sleeve, 156 + side * 44, 162, 0.48), 4.6, 0.45, true);
    contour(
      cubicPoints(
        156 + side * 34,
        172,
        156 + side * 42,
        180,
        156 + side * 48,
        186,
        156 + side * 52,
        192,
        10,
      ),
      4.2,
      0.4,
    );
  }

  // Outstretched arms and open hands.
  const arms = [
    [
      { x: 122, y: 172 },
      { x: 92, y: 196 },
      { x: 62, y: 204 },
      { x: 26, y: 212 },
    ],
    [
      { x: 190, y: 172 },
      { x: 220, y: 194 },
      { x: 250, y: 202 },
      { x: 294, y: 204 },
    ],
  ] as const;

  for (const arm of arms) {
    const curve = cubicPoints(
      arm[0].x,
      arm[0].y,
      arm[1].x,
      arm[1].y,
      arm[2].x,
      arm[2].y,
      arm[3].x,
      arm[3].y,
      26,
    );
    contour([...offsetPoints(curve, 6.4), ...offsetPoints(curve, -6.4).reverse()], 5, 0.82, true);
    contour(offsetPoints(curve, 2), 4.2, 0.42);

    const handX = arm[3].x;
    const handY = arm[3].y;
    const palm = ellipsePoints(handX, handY, 11, 9, 0.1, 24);
    paperFill(palm);
    contour(palm, 5, 0.88, true);
    contour(ellipsePoints(handX, handY, 4, 3, 0.1, 12), 3.8, 0.42, true);
    for (let finger = 0; finger < 4; finger += 1) {
      const angle = -0.9 + finger * 0.55;
      const fx = handX + Math.cos(angle) * 15;
      const fy = handY + Math.sin(angle) * 13;
      contour(
        cubicPoints(
          handX,
          handY,
          handX + Math.cos(angle) * 8,
          handY + Math.sin(angle) * 6,
          fx,
          fy,
          fx + 2,
          fy + 3,
          10,
        ),
        4.2,
        0.68,
      );
    }
  }

  // Skirt: dense side panels, open apron, scalloped petticoat.
  const skirt = [
    { x: 144, y: 204 },
    { x: 182, y: 204 },
    { x: 214, y: 246 },
    { x: 242, y: 322 },
    { x: 238, y: 348 },
    { x: 210, y: 360 },
    { x: 178, y: 350 },
    { x: 150, y: 362 },
    { x: 116, y: 354 },
    { x: 82, y: 344 },
    { x: 76, y: 334 },
    { x: 94, y: 252 },
    { x: 140, y: 204 },
  ];
  contour(skirt, 6.4, 0.95, true);

  shade(
    [
      { x: 142, y: 204 },
      { x: 94, y: 252 },
      { x: 76, y: 334 },
      { x: 116, y: 354 },
      { x: 150, y: 362 },
      { x: 152, y: 206 },
    ],
    76,
    208,
    154,
    362,
    8,
    4.4,
    0.26,
  );
  shade(
    [
      { x: 182, y: 204 },
      { x: 214, y: 246 },
      { x: 242, y: 322 },
      { x: 238, y: 348 },
      { x: 210, y: 360 },
      { x: 178, y: 350 },
      { x: 176, y: 206 },
    ],
    176,
    208,
    242,
    360,
    8,
    4.4,
    0.26,
  );

  const skirtFolds = grainCount(5, 2);
  for (let fold = 0; fold < skirtFolds; fold += 1) {
    const t = fold / (skirtFolds - 1);
    contour(
      cubicPoints(144 - t * 2, 208, 112 - t * 24, 258, 92 - t * 12, 318, 84 + t * 28, 348, 20),
      4.1,
      0.4,
    );
  }
  const farSkirtFolds = grainCount(4, 2);
  for (let fold = 0; fold < farSkirtFolds; fold += 1) {
    const t = fold / (farSkirtFolds - 1);
    contour(
      cubicPoints(180 + t * 2, 208, 208 + t * 14, 258, 226 + t * 10, 314, 232 + t * 8, 350, 20),
      4.1,
      0.4,
    );
  }

  // Petticoat ruffle, a scalloped second hem.
  const ruffle: Point[] = [];
  for (let step = 0; step <= 10; step += 1) {
    const t = step / 10;
    ruffle.push({
      x: 82 + t * 164,
      y: 340 + Math.sin(t * Math.PI) * 4 + (step % 2 === 0 ? 0 : 10),
    });
  }
  for (let step = 10; step >= 0; step -= 1) {
    const t = step / 10;
    ruffle.push({
      x: 84 + t * 158,
      y: 374 + Math.sin(t * Math.PI * 5) * 5,
    });
  }
  paperFill(ruffle);
  contour(ruffle, 5.6, 0.72, true);
  contour(cubicPoints(100, 354, 140, 366, 190, 364, 232, 350, 24), 4.8, 0.46);

  // Apron: bib, straps, skirt and a faint scalloped hem.
  const bib = [
    { x: 146, y: 164 },
    { x: 176, y: 162 },
    { x: 180, y: 202 },
    { x: 142, y: 202 },
  ];
  paperFill(bib);
  contour(bib, 5.6, 0.85, true);
  shade(bib, 144, 168, 178, 200, 13, 3.8, 0.1);

  const apron = [
    { x: 144, y: 204 },
    { x: 102, y: 300 },
    { x: 96, y: 334 },
    { x: 112, y: 342 },
    { x: 134, y: 338 },
    { x: 156, y: 344 },
    { x: 180, y: 338 },
    { x: 204, y: 342 },
    { x: 220, y: 332 },
    { x: 212, y: 300 },
    { x: 176, y: 204 },
  ];
  paperFill(apron);
  contour(apron, 5.8, 0.88, true);
  for (const fold of [0.28, 0.52, 0.76]) {
    contour(
      cubicPoints(
        144 + fold * 32,
        210,
        130 + fold * 54,
        260,
        120 + fold * 74,
        306,
        114 + fold * 88,
        336,
        16,
      ),
      4,
      0.28,
    );
  }
  contour(cubicPoints(142, 202, 128, 194, 118, 196, 110, 204, 10), 4.8, 0.72);
  contour(cubicPoints(178, 202, 192, 194, 202, 196, 210, 204, 10), 4.8, 0.72);
  contour(linePoints(146, 164, 140, 150), 4.6, 0.75);
  contour(linePoints(176, 162, 182, 148), 4.6, 0.75);
  contour(linePoints(142, 202, 180, 202), 4.8, 0.65);

  // Stockings and black shoes.
  for (const [hipX, ankleX] of [
    [148, 140],
    [172, 176],
  ] as const) {
    const leg = cubicPoints(hipX, 372, hipX - 2, 394, ankleX, 408, ankleX, 424, 14);
    const stocking = [...offsetPoints(leg, 4.2), ...offsetPoints(leg, -4.2).reverse()];
    paperFill(stocking);
    contour(stocking, 4.8, 0.7, true);
    contour(offsetPoints(leg, 1.2), 3.8, 0.34);
    contour(linePoints(ankleX - 5, 420, ankleX + 5, 421), 3.6, 0.45);
  }

  const shoes = [
    [
      { x: 140, y: 422 },
      { x: 128, y: 430 },
      { x: 120, y: 438 },
      { x: 122, y: 444 },
      { x: 137, y: 446 },
      { x: 147, y: 439 },
      { x: 146, y: 428 },
    ],
    [
      { x: 176, y: 422 },
      { x: 188, y: 430 },
      { x: 196, y: 438 },
      { x: 194, y: 444 },
      { x: 179, y: 446 },
      { x: 169, y: 439 },
      { x: 170, y: 428 },
    ],
  ];

  for (const shoe of shoes) {
    contour(shoe, 5.8, 1, true);
    shade(shoe, 118, 422, 198, 446, 2.2, 3.4, 0.85);
    const strapStart = shoe[0];
    const strapEnd = shoe[5];
    if (strapStart && strapEnd) {
      contour(linePoints(strapStart.x, strapStart.y + 4, strapEnd.x, strapEnd.y - 2), 4, 0.72);
    }
  }

  // Ink flecks for the turn of the fall.
  for (const [x, y, text] of [
    [106, 190, '·'],
    [226, 238, '·'],
    [140, 368, '·'],
    [246, 316, '·'],
  ] as const) {
    ctx.globalAlpha = 0.45;
    ctx.font = grainFont(5);
    ctx.fillText(text, x, y);
  }

  ctx.globalAlpha = 1;
  return canvas;
};

export const CINEMATIC_DURATION = 16;
export const JAR_SPRITE_WIDTH = 190;
export const JAR_SPRITE_HEIGHT = 250;
export const HAND_SIZE = 124;
export const JAR_SHELF_WIDTH = 260;
export const JAR_SHELF_HEIGHT = 110;

/**
 * The jar is text around glass: "ORANGE MARMALADE" follows the shoulder, base and sides, while the
 * middle stays completely empty.
 */
const buildMarmaladeJar = (): HTMLCanvasElement => {
  const scale = 2;
  const canvas = document.createElement('canvas');
  canvas.width = JAR_SPRITE_WIDTH * scale;
  canvas.height = JAR_SPRITE_HEIGHT * scale;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D canvas unavailable');

  ctx.scale(scale, scale);
  ctx.fillStyle = INK;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const label = (
    text: string,
    path: Point[],
    sizePx: number,
    alpha: number,
    startAt = 0,
    tracking = 0.45,
  ): void => {
    const font = grainFont(sizePx);
    const spaced = tracking * renderGrain;
    setText(ctx, text, path, font, alpha, startAt, spaced);
    ctx.save();
    ctx.translate(grainSpace(0.45), grainSpace(0.4));
    setText(ctx, text, path, font, alpha * 0.8, startAt + 2, spaced);
    ctx.restore();
  };

  const body = [
    { x: 76, y: 48 },
    { x: 56, y: 68 },
    { x: 40, y: 98 },
    { x: 36, y: 148 },
    { x: 36, y: 192 },
    { x: 46, y: 228 },
    { x: 58, y: 238 },
    ...cubicPoints(58, 238, 78, 247, 112, 247, 132, 238, 16),
    { x: 144, y: 228 },
    { x: 154, y: 192 },
    { x: 154, y: 148 },
    { x: 150, y: 98 },
    { x: 134, y: 68 },
    { x: 114, y: 48 },
    { x: 76, y: 48 },
  ];

  // Opaque paper inside the glass, so the empty centre reads as a hole in the wall text.
  ctx.beginPath();
  const firstBodyPoint = body[0] ?? { x: 76, y: 48 };
  ctx.moveTo(firstBodyPoint.x, firstBodyPoint.y);
  for (const point of body) ctx.lineTo(point.x, point.y);
  ctx.closePath();
  ctx.fillStyle = '#fffdf6';
  ctx.fill();
  ctx.fillStyle = INK;

  // Dense outer contour, repeated a hair off-register like a pressed label.
  label(
    'ORANGE MARMALADE · ORANGE MARMALADE · ORANGE MARMALADE · ',
    [...body, firstBodyPoint],
    8.4,
    1,
    0,
    0.5,
  );

  // Shoulder, sides and base bands.
  label(
    'ORANGE MARMALADE · ORANGE MARMALADE · ',
    [
      ...cubicPoints(48, 82, 68, 60, 92, 58, 112, 64, 18),
      ...cubicPoints(112, 64, 134, 72, 150, 90, 154, 114, 14),
    ],
    6.8,
    0.95,
    0,
  );
  label('ORANGE MARMALADE · ', cubicPoints(44, 222, 72, 242, 120, 242, 146, 222, 18), 6.8, 0.9, 0);
  label('ORANGE ', cubicPoints(38, 102, 30, 132, 30, 178, 44, 216, 18), 6.6, 0.9, 1);
  label('MARMALADE ', cubicPoints(152, 102, 160, 132, 160, 178, 146, 216, 18), 6.6, 0.9, 1);

  // Neck: a short paper throat joins the lid to the glass.
  ctx.beginPath();
  ctx.moveTo(76, 40);
  ctx.lineTo(114, 40);
  ctx.lineTo(116, 48);
  ctx.lineTo(74, 48);
  ctx.closePath();
  ctx.fillStyle = '#fffdf6';
  ctx.fill();
  ctx.fillStyle = INK;
  label('ORANGE MARMALADE · ', [...cylinderPath(76, 38, 43, 2, 0.4)], 5, 0.85, 0);
  label('MARMALADE · ', [...cylinderPath(76, 38, 49, 2, 1.2)], 4.8, 0.7, 0);

  // Neck and lid; the lid carries its own dense band of lettering.
  label('MARMALADE ', cubicPoints(74, 40, 74, 52, 74, 54, 76, 58, 10), 5.4, 0.8, 0);
  label('MARMALADE ', cubicPoints(116, 40, 116, 52, 116, 54, 114, 58, 10), 5.4, 0.8, 0);
  const lid = roundRectPoints(54, 12, 82, 27, 6);
  const lidRows = grainCount(4, 2);
  for (let row = 0; row < lidRows; row += 1) {
    label(
      'ORANGE MARMALADE · ',
      cylinderPath(58, 74, 17 + row * grainSpace(5.2), 1.5, row * 0.6),
      5,
      0.95 - row * 0.08,
      row * 13,
    );
  }
  label('MARMALADE · ', [...lid, lid[0] ?? { x: 54, y: 12 }], 6.2, 0.95, 1);
  // Lid ribs: fewer, evenly spread marks.
  ctx.font = grainFont(4.4);
  const ribCount = grainCount(10, 6);
  for (let rib = 0; rib < ribCount; rib += 1) {
    ctx.globalAlpha = 0.75;
    ctx.fillText('|', 62 + (rib / (ribCount - 1)) * 66, 25);
  }
  ctx.globalAlpha = 1;

  // Glass glints, kept near the rim so the middle stays blank.
  for (const [x0, x1, text] of [
    [58, 56, 'glass '],
    [130, 132, 'empty '],
  ] as const) {
    label(text, cubicPoints(x0, 92, x1, 132, x1, 176, x0 + 6, 210, 18), 4.6, 0.28, 0);
  }

  return canvas;
};

const buildJarShelf = (): HTMLCanvasElement => {
  const scale = 2;
  const canvas = document.createElement('canvas');
  canvas.width = JAR_SHELF_WIDTH * scale;
  canvas.height = JAR_SHELF_HEIGHT * scale;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D canvas unavailable');

  ctx.scale(scale, scale);
  ctx.fillStyle = INK;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.translate(10, 74);
  drawWordShelf(ctx, 0, 240, 0, mulberry32(91));

  return canvas;
};

const buildReachingHand = (): HTMLCanvasElement => {
  const canvas = document.createElement('canvas');
  canvas.width = HAND_SIZE * 2;
  canvas.height = HAND_SIZE * 2;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D canvas unavailable');

  ctx.scale(2, 2);
  ctx.fillStyle = INK;
  ctx.textBaseline = 'middle';

  const contour = (points: Point[], size: number, alpha: number, closed = false): void => {
    const path = closed ? [...points, points[0] ?? { x: 0, y: 0 }] : points;
    const xs = points.map((point) => point.x);
    const ys = points.map((point) => point.y);
    const span = Math.min(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
    const detailScale = Math.min(renderGrain, 1.5 + Math.abs(span) / 50);
    setText(ctx, ENGRAVING_TEXT, path, grainFont(size, detailScale), alpha, points.length + 7);
  };

  const palm = ellipsePoints(48, 58, 16, 19, 0.18, 36);
  ctx.beginPath();
  const first = palm[0] ?? { x: 32, y: 58 };
  ctx.moveTo(first.x, first.y);
  for (const point of palm) ctx.lineTo(point.x, point.y);
  ctx.closePath();
  ctx.fillStyle = '#fffdf6';
  ctx.fill();
  ctx.fillStyle = INK;
  contour(palm, 5.4, 1, true);
  contour(ellipsePoints(48, 58, 9, 12, 0.18, 24), 4, 0.45, true);
  contour(cubicPoints(38, 58, 46, 56, 54, 56, 60, 60, 12), 3.8, 0.5);
  contour(cubicPoints(42, 68, 48, 70, 54, 69, 58, 66, 10), 3.6, 0.4);

  // Fingers: a pair of contours and a rounded tip make each one read as a finger, not a loop.
  for (const [x0, y0, x1, y1, x2, y2] of [
    [34, 44, 25, 20, 28, 9],
    [43, 40, 37, 12, 40, 3],
    [53, 40, 52, 11, 55, 3],
    [63, 45, 67, 20, 70, 10],
  ] as const) {
    const finger = cubicPoints(x0, y0, x1, y1, x2, y2, x2 + 2, y2 + 5, 12);
    const thick = [...offsetPoints(finger, 2.4), ...offsetPoints(finger, -2.4).reverse()];
    contour(thick, 4.2, 0.95, true);
    contour(ellipsePoints(x2 + 2, y2 + 5, 3, 3.4, 0, 12), 4, 0.9, true);
    contour(linePoints(x0, y0 + 8, x2 + 1, y2 + 8), 3.2, 0.3);
  }

  // Thumb.
  const thumb = cubicPoints(35, 60, 24, 56, 14, 54, 9, 58, 12);
  contour([...offsetPoints(thumb, 3), ...offsetPoints(thumb, -3).reverse()], 4.4, 0.95, true);
  contour(ellipsePoints(8, 59, 3.4, 3.8, 0.2, 12), 4, 0.9, true);

  // Forearm and cuff, entering from the lower left.
  const forearm = cubicPoints(44, 70, 34, 82, 18, 88, 4, 92, 18);
  contour([...offsetPoints(forearm, 6), ...offsetPoints(forearm, -6).reverse()], 4.8, 0.9, true);
  contour(offsetPoints(forearm, 1.5), 4, 0.35);
  contour(cubicPoints(40, 74, 34, 78, 28, 80, 22, 82, 10), 4, 0.55);

  return canvas;
};

export const INK_VEIL_HEIGHT = 180;

/** Screen-space veil: only the bottom band sinks into unreadable ink. */
const buildInkVeil = (): HTMLCanvasElement => {
  const scale = 1.5;
  const canvas = document.createElement('canvas');
  canvas.width = STAGE_WIDTH * scale;
  canvas.height = INK_VEIL_HEIGHT * scale;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D canvas unavailable');

  ctx.scale(scale, scale);
  const gradient = ctx.createLinearGradient(0, 0, 0, INK_VEIL_HEIGHT);
  gradient.addColorStop(0, 'rgba(11, 26, 44, 0)');
  gradient.addColorStop(0.55, 'rgba(11, 26, 44, 0.5)');
  gradient.addColorStop(1, 'rgba(11, 26, 44, 0.97)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, STAGE_WIDTH, INK_VEIL_HEIGHT);

  // Dense strokes near the bottom; barely legible by design.
  const random = mulberry32(31);
  ctx.fillStyle = '#dfe7ee';
  ctx.textBaseline = 'middle';
  for (let row = 0; row < 9; row += 1) {
    const y = 72 + row * 12;
    for (let x = 4; x < STAGE_WIDTH; x += 38 + random() * 34) {
      ctx.globalAlpha = 0.06 + random() * 0.1;
      ctx.font = `${5 + random() * 5}px ${WALL_FONT}`;
      ctx.fillText(SPINE_WORDS[Math.floor(random() * SPINE_WORDS.length)] ?? 'down', x, y);
    }
  }

  ctx.globalAlpha = 1;
  return canvas;
};

export interface CinematicScene {
  readonly layers: readonly WallLayer[];
  readonly alice: HTMLCanvasElement;
  readonly jar: HTMLCanvasElement;
  readonly jarShelf: HTMLCanvasElement;
  readonly hand: HTMLCanvasElement;
  readonly inkVeil: HTMLCanvasElement;
}

export const buildCinematic = (grain = CONTOUR_GRAIN): CinematicScene => {
  renderGrain = Math.max(1, grain);
  const tile = buildCylinderTile();

  const strip = document.createElement('canvas');
  strip.width = tile.width;
  strip.height = tile.height * 2;
  const stripCtx = strip.getContext('2d');
  if (stripCtx) {
    stripCtx.drawImage(tile, 0, 0);
    stripCtx.drawImage(tile, 0, tile.height);
  }

  return {
    layers: [{ canvas: strip, speed: 3 }],
    alice: buildAlice(),
    jar: buildMarmaladeJar(),
    jarShelf: buildJarShelf(),
    hand: buildReachingHand(),
    inkVeil: buildInkVeil(),
  };
};
