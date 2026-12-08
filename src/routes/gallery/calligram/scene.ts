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
const WALL_FONT = 'Itim, cursive';
const WALL_TEXT = `${FALL_PASSAGE} ${FALL_PASSAGE} ${FALL_PASSAGE}`;
const ENGRAVING_TEXT = `${FALL_PASSAGE} ${FALL_PASSAGE} ${SHORT_TEXT}`;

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
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    const u = 1 - t;
    points.push({
      x: u * u * u * x0 + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * x3,
      y: u * u * u * y0 + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * y3,
    });
  }
  return points;
};

const quadPoints = (
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  steps = 24,
): Point[] => {
  const points: Point[] = [];
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    const u = 1 - t;
    points.push({
      x: u * u * x0 + 2 * u * t * x1 + t * t * x2,
      y: u * u * y0 + 2 * u * t * y1 + t * t * y2,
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
  for (let i = 0; i < steps; i += 1) {
    const angle = (i / steps) * Math.PI * 2;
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

  for (const corner of corners) {
    for (let i = 0; i <= 6; i += 1) {
      const angle = corner.start + (i / 6) * (Math.PI / 2);
      points.push({
        x: corner.cx + Math.cos(angle) * r,
        y: corner.cy + Math.sin(angle) * r,
      });
    }
  }
  return points;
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

const CYLINDER_BOW = 22;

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
  const plank = cylinderPath(left, right - left, y, 9, random() * 3);
  setText(
    ctx,
    'book-shelves maps pictures cupboards ',
    plank,
    `5.3px ${WALL_FONT}`,
    0.62,
    left * 0.4,
  );

  let x = left + 5;
  while (x < right - 9) {
    const count = 3 + Math.floor(random() * 4);
    for (let spine = 0; spine < count && x < right - 9; spine += 1) {
      const width = 5 + random() * 4;
      const height = 17 + random() * 31;
      const size = 4.4 + random() * 1.9;
      const word = SPINE_WORDS[Math.floor(random() * SPINE_WORDS.length)] ?? 'down';

      ctx.save();
      ctx.translate(x + width / 2, y - height / 2 - 2);
      ctx.rotate(-Math.PI / 2 + (random() - 0.5) * 0.1);
      ctx.font = `${size}px ${WALL_FONT}`;
      ctx.globalAlpha = 0.55 + random() * 0.3;
      ctx.fillText(word, 0, 0);
      ctx.restore();

      x += width + 2;
    }
    x += 5 + random() * 10;
  }

  // Books lying flat above the shelf.
  for (let row = 0; row < 3; row += 1) {
    const inset = 10 + row * 7;
    const bookPath = cylinderPath(
      left + inset,
      right - left - inset * 2,
      y - 7 - row * 8,
      6,
      row * 1.7,
    );
    setText(ctx, 'book-shelves maps pictures ', bookPath, `5px ${WALL_FONT}`, 0.44, row * 41);
  }
};

const drawWordCupboard = (
  ctx: CanvasRenderingContext2D,
  left: number,
  top: number,
  width: number,
  height: number,
): void => {
  const outer = roundRectPoints(left, top, width, height, 4);
  setText(
    ctx,
    ENGRAVING_TEXT,
    [...outer, outer[0] ?? { x: left, y: top }],
    `5.4px ${WALL_FONT}`,
    0.72,
    5,
  );

  const middle = left + width / 2;
  const leftDoor = roundRectPoints(left + 4, top + 18, width / 2 - 6, height - 23, 2);
  const rightDoor = roundRectPoints(middle + 2, top + 18, width / 2 - 6, height - 23, 2);
  setText(
    ctx,
    ENGRAVING_TEXT,
    [...leftDoor, leftDoor[0] ?? { x: left, y: top }],
    `4.8px ${WALL_FONT}`,
    0.52,
    19,
  );
  setText(
    ctx,
    ENGRAVING_TEXT,
    [...rightDoor, rightDoor[0] ?? { x: middle, y: top }],
    `4.8px ${WALL_FONT}`,
    0.52,
    31,
  );

  setText(
    ctx,
    'cupboards ',
    cylinderPath(left + 12, width - 24, top + 10, 3, 0.8),
    `6.2px ${WALL_FONT}`,
    0.82,
    3,
  );

  // Knobs and two faint interior shelves.
  ctx.globalAlpha = 0.7;
  ctx.fillText('pegs', middle - 9, top + height * 0.52);
  ctx.fillText('pegs', middle + 9, top + height * 0.52);
  ctx.globalAlpha = 1;
  for (let shelf = 0; shelf < 2; shelf += 1) {
    setText(
      ctx,
      'shelves books jars ',
      cylinderPath(left + 12, width - 24, top + height * (0.32 + shelf * 0.28), 4, shelf * 1.8),
      `4.6px ${WALL_FONT}`,
      0.24,
      shelf * 17,
    );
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
  setText(ctx, ENGRAVING_TEXT, [...outer, outer[0] ?? { x: 0, y: 0 }], `5px ${WALL_FONT}`, 0.8, 9);

  const inner = roundRectPoints(-width / 2 + 6, -height / 2 + 6, width - 12, height - 12, 1);
  setText(
    ctx,
    ENGRAVING_TEXT,
    [...inner, inner[0] ?? { x: 0, y: 0 }],
    `4.4px ${WALL_FONT}`,
    0.42,
    23,
  );

  setText(
    ctx,
    'pictures ',
    cylinderPath(-width / 2 + 9, width - 18, 2, 2, 0.4),
    `5px ${WALL_FONT}`,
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
    `4px ${WALL_FONT}`,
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
  setText(ctx, ENGRAVING_TEXT, outline, `4.9px ${WALL_FONT}`, 0.78, 3);

  // Grid, route, and a cross marker.
  for (let line = 1; line < 3; line += 1) {
    setText(
      ctx,
      'maps ',
      linePoints(left + 8, top + (height / 3) * line, left + width - 8, top + (height / 3) * line),
      `4.2px ${WALL_FONT}`,
      0.34,
      line * 11,
    );
    setText(
      ctx,
      'pictures ',
      linePoints(left + (width / 3) * line, top + 7, left + (width / 3) * line, top + height - 7),
      `4.2px ${WALL_FONT}`,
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
    `4.6px ${WALL_FONT}`,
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
    `4px ${WALL_FONT}`,
    0.42,
    0,
  );
};

const buildCylinderTile = (): HTMLCanvasElement => {
  const scale = 1.5;
  const canvas = document.createElement('canvas');
  canvas.width = STAGE_WIDTH * scale;
  canvas.height = TUNNEL_TILE_HEIGHT * scale;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D canvas unavailable');

  ctx.save();
  ctx.scale(scale, scale);
  ctx.fillStyle = INK;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const random = mulberry32(97);

  // Curved courses wrap the left and right walls toward the centre opening.
  for (let row = 0; row < 62; row += 1) {
    const y = row * 9.2 + 4;
    for (const [left, right, bow, size, alpha] of [
      [0, 302, CYLINDER_BOW, 6.2, 0.42],
      [598, 900, CYLINDER_BOW, 6.2, 0.42],
      [0, 238, CYLINDER_BOW + 7, 7.4, 0.26],
      [662, 900, CYLINDER_BOW + 7, 7.4, 0.26],
    ] as const) {
      setText(
        ctx,
        WALL_TEXT,
        cylinderPath(left, right - left, y, bow, row * 0.83 + left * 0.02),
        `${size}px ${WALL_FONT}`,
        alpha * (0.78 + random() * 0.34),
        row * 43 + left,
      );
    }
  }

  // Far wall: nearly lost in the dark, just enough to feel the shaft continue.
  for (let row = 0; row < 62; row += 2) {
    setText(
      ctx,
      WALL_TEXT,
      cylinderPath(312, 276, row * 9.2 + 4, -18, row * 0.61),
      `6px ${WALL_FONT}`,
      0.08,
      row * 29,
    );
  }

  // Word-built furniture on the curved walls.
  drawWordCupboard(ctx, 30, 34, 180, 120);
  drawWordShelf(ctx, 16, 274, 208, random);
  drawWordFrame(ctx, 44, 286, 90, 74, -0.05);
  drawWordShelf(ctx, 20, 258, 424, random);
  drawWordCupboard(ctx, 46, 470, 168, 82);

  drawWordMap(ctx, 656, 24, 120, 92);
  drawWordFrame(ctx, 790, 40, 74, 64, 0.04);
  drawWordShelf(ctx, 628, 884, 190, random);
  drawWordFrame(ctx, 704, 438, 66, 58, -0.06);
  drawWordMap(ctx, 786, 420, 96, 78);
  drawWordShelf(ctx, 636, 884, 520, random);

  ctx.globalAlpha = 1;
  ctx.restore();

  return canvas;
};

export interface WallLayer {
  readonly canvas: HTMLCanvasElement;
  readonly speed: number;
}

export const ALICE_WIDTH = 300;
export const ALICE_HEIGHT = 440;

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
  const contour = (points: Point[], size: number, alpha: number, closed = false): void => {
    const path = closed ? [...points, points[0] ?? { x: 0, y: 0 }] : points;
    start += 37;
    ctx.globalAlpha = alpha;
    drawPathText(ctx, ENGRAVING_TEXT, `${size}px ${WALL_FONT}`, path, {
      start,
      tracking: 0.18,
      inset: 1,
    });
    ctx.globalAlpha = 1;
  };

  // The mass of hair, swept up and back by the fall.
  // Hair as individual falling strands, not a filled mass.
  for (let strand = 0; strand < 16; strand += 1) {
    const t = strand / 15;
    const spread = (t - 0.5) * 2;
    const rootX = 162 - t * 26;
    const rootY = 62 + t * 6;
    const midX = 108 - spread * 18 + Math.sin(strand * 1.9) * 9;
    const midY = 24 + Math.abs(spread) * 16;
    const tipX = 34 + (1 - Math.abs(spread)) * 34 + spread * 12;
    const tipY = 24 + Math.abs(spread) * 58 + (strand % 3) * 7;

    contour(
      cubicPoints(rootX, rootY, rootX - 34, midY, midX, midY - 8, tipX, tipY, 26),
      4.6 + (strand % 3) * 0.4,
      0.4 + (strand % 4) * 0.05,
    );
  }

  // Shorter locks falling over the shoulders.
  for (let strand = 0; strand < 5; strand += 1) {
    contour(
      cubicPoints(
        156 + strand * 2,
        68,
        174 + strand * 2,
        88,
        172 - strand,
        116,
        148 + strand * 5,
        146,
        22,
      ),
      4.2,
      0.32,
    );
  }

  // Curls lifting off the outer edge.
  for (let curl = 0; curl < 3; curl += 1) {
    contour(
      cubicPoints(
        48 + curl * 7,
        24 + curl * 5,
        26 + curl * 6,
        40 + curl * 8,
        24 + curl * 7,
        68 + curl * 8,
        42 + curl * 6,
        86 + curl * 7,
        22,
      ),
      4,
      0.26,
    );
  }

  // Head in profile: the face closes the hair mass at the front.
  const head = [
    ...cubicPoints(152, 58, 128, 60, 121, 88, 132, 110, 26),
    ...cubicPoints(132, 110, 140, 117, 147, 120, 151, 120, 14),
  ];
  contour(head, 6.4, 0.94);

  const face = [
    ...cubicPoints(151, 120, 160, 112, 164, 106, 168, 99, 16),
    ...cubicPoints(168, 99, 171, 95, 171, 92, 167, 87, 12),
    ...cubicPoints(167, 87, 163, 81, 164, 71, 158, 62, 16),
  ];
  contour(face, 6.4, 0.94);
  contour(quadPoints(166, 60, 152, 54, 141, 64, 12), 4.2, 0.4);
  for (let lock = 0; lock < 3; lock += 1) {
    contour(
      cubicPoints(
        168 + lock,
        66 + lock * 4,
        176 - lock,
        84 + lock * 5,
        174,
        104 + lock * 4,
        162 + lock * 3,
        118 + lock * 2,
        16,
      ),
      3.8,
      0.26,
    );
  }
  ctx.globalAlpha = 0.8;
  ctx.fillText('·', 161, 86);
  ctx.globalAlpha = 1;
  contour(quadPoints(156, 81, 161, 79, 166, 82, 10), 4, 0.5);
  contour(quadPoints(157, 86, 161, 84, 165, 86, 10), 4.2, 0.6);
  contour(quadPoints(160, 101, 163, 100, 166, 102, 8), 3.8, 0.45);
  contour(quadPoints(157, 95, 162, 96, 164, 100, 8), 3.6, 0.3);
  contour(cubicPoints(160, 61, 146, 58, 134, 70, 133, 88, 18), 4.4, 0.36);

  // Neck.
  contour(cubicPoints(146, 118, 145, 126, 145, 130, 144, 136, 8), 4.4, 0.5);
  contour(cubicPoints(157, 119, 158, 127, 158, 131, 159, 136, 8), 4.4, 0.5);

  // Bodice with a soft neckline and seam lines.
  const bodice: Point[] = [
    ...cubicPoints(128, 134, 124, 148, 126, 166, 132, 178, 16),
    ...cubicPoints(132, 178, 148, 183, 152, 183, 168, 178, 16),
    ...cubicPoints(168, 178, 174, 166, 176, 148, 172, 134, 16),
    ...cubicPoints(172, 134, 162, 140, 138, 140, 128, 134, 16),
  ];
  contour(bodice, 6, 0.9, true);
  for (let seam = 1; seam <= 4; seam += 1) {
    contour(quadPoints(136 + seam * 6, 141, 140 + seam * 5, 160, 134 + seam * 7, 177, 14), 4, 0.3);
  }

  // Puffed sleeves.
  for (const side of [-1, 1]) {
    const sleeve = ellipsePoints(150 + side * 31, 136, 13, 16, side * 0.25, 36);
    contour(sleeve, 5.4, 0.82, true);
    contour(scalePoints(sleeve, 150 + side * 31, 136, 0.62), 4.2, 0.28, true);
  }

  // Arms: one trailing, one reaching up.
  const arms = [
    {
      path: cubicPoints(112, 146, 94, 168, 82, 192, 78, 214, 24),
      widths: [5.4, 0, -5.4],
      hand: { x: 76, y: 218, rotation: -0.4 },
    },
    {
      path: cubicPoints(188, 146, 205, 132, 218, 112, 226, 92, 24),
      widths: [5, 0, -5],
      hand: { x: 228, y: 88, rotation: 0.5 },
    },
  ];

  for (const arm of arms) {
    for (const width of arm.widths) {
      contour(
        width === 0 ? arm.path : offsetPoints(arm.path, width),
        width === 0 ? 4.2 : 5.4,
        width === 0 ? 0.3 : 0.76,
      );
    }
    const hand = ellipsePoints(arm.hand.x, arm.hand.y, 7, 10, arm.hand.rotation, 32);
    contour(hand, 5, 0.72, true);
    contour(
      quadPoints(
        arm.hand.x - 4,
        arm.hand.y + 2,
        arm.hand.x + (arm.hand.rotation > 0 ? 3 : -3),
        arm.hand.y + 6,
        arm.hand.x + 5,
        arm.hand.y + 3,
        10,
      ),
      3.8,
      0.3,
    );
  }

  // Skirt, with a lifted hem and vertical fabric folds instead of a wireframe.
  const skirt: Point[] = [
    ...cubicPoints(132, 176, 112, 238, 66, 296, 44, 322, 28),
    ...cubicPoints(44, 322, 102, 354, 194, 350, 256, 306, 32),
    ...cubicPoints(256, 306, 232, 282, 190, 234, 168, 176, 28),
    ...cubicPoints(168, 176, 156, 181, 144, 181, 132, 176, 8),
  ];
  contour(skirt, 6.4, 0.92, true);
  contour(scalePoints(skirt, 150, 176, 0.965), 4.4, 0.32, true);

  for (let fold = 1; fold <= 15; fold += 1) {
    const t = fold / 16;
    const startX = 150 + (t - 0.5) * 34;
    const endX = 44 + t * 212;
    const hemY = 322 + Math.sin(t * Math.PI) * 27 - t * 12;
    contour(
      quadPoints(
        startX,
        180,
        startX + (endX - startX) * 0.5 + Math.sin(fold * 1.9) * 7,
        (180 + hemY) * 0.5,
        endX,
        hemY,
        22,
      ),
      4.2,
      0.3,
    );
  }

  // One hip seam, faint: the folds carry the volume.
  contour(quadPoints(118, 205, 150, 212, 188, 205, 20), 4, 0.16);

  // Pinafore apron.
  const apron = [
    ...cubicPoints(138, 180, 130, 232, 116, 290, 106, 336, 24),
    ...cubicPoints(106, 336, 140, 344, 176, 340, 196, 332, 20),
    ...cubicPoints(196, 332, 182, 286, 170, 232, 162, 180, 24),
  ];
  contour(apron, 5.6, 0.68);
  for (let line = 0; line < 4; line += 1) {
    const y = 208 + line * 30;
    const inset = line * 5;
    contour(quadPoints(122 + inset, y, 150, y + 8 - line * 2, 178 - inset, y, 18), 4, 0.26);
  }

  // Legs and pointed feet.
  const legs = [
    {
      path: cubicPoints(140, 340, 137, 366, 134, 390, 130, 402, 18),
      foot: cubicPoints(130, 402, 122, 410, 110, 412, 104, 406, 14),
    },
    {
      path: cubicPoints(160, 340, 163, 366, 166, 390, 170, 402, 18),
      foot: cubicPoints(170, 402, 180, 410, 192, 412, 198, 404, 14),
    },
  ];

  for (const [index, leg] of legs.entries()) {
    for (const width of [4, 0, -4]) {
      contour(
        width === 0 ? leg.path : offsetPoints(leg.path, width),
        width === 0 ? 4 : 4.6,
        width === 0 ? 0.28 : 0.62,
      );
    }
    contour(leg.foot, 4.8, 0.68);
    contour(offsetPoints(leg.foot, index === 0 ? 3 : -3), 4.2, 0.32);
  }

  ctx.globalAlpha = 1;
  return canvas;
};

export const CINEMATIC_DURATION = 12;
export const JAR_SPRITE_WIDTH = 190;
export const JAR_SPRITE_HEIGHT = 250;
export const HAND_SIZE = 124;
export const JAR_SHELF_WIDTH = 260;
export const JAR_SHELF_HEIGHT = 96;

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

  const body = [
    ...cubicPoints(70, 58, 48, 76, 34, 118, 32, 158, 24),
    ...cubicPoints(32, 158, 30, 198, 40, 226, 52, 236, 18),
    ...cubicPoints(52, 236, 88, 248, 112, 248, 150, 236, 18),
    ...cubicPoints(150, 236, 162, 226, 172, 198, 170, 158, 18),
    ...cubicPoints(170, 158, 168, 118, 154, 76, 132, 58, 24),
    ...cubicPoints(132, 58, 112, 50, 90, 50, 70, 58, 16),
  ];
  // Opaque paper inside the glass, so the empty centre reads as a hole in the wall text.
  ctx.beginPath();
  const firstBodyPoint = body[0] ?? { x: 70, y: 58 };
  ctx.moveTo(firstBodyPoint.x, firstBodyPoint.y);
  for (const point of body) ctx.lineTo(point.x, point.y);
  ctx.closePath();
  ctx.fillStyle = '#fffdf6';
  ctx.fill();
  ctx.fillStyle = INK;

  setText(
    ctx,
    'ORANGE MARMALADE · ORANGE MARMALADE · ORANGE MARMALADE · ',
    [...body, firstBodyPoint],
    `8px ${WALL_FONT}`,
    1,
    0,
    0.45,
  );

  // Shoulder and base read as separate bands of glass.
  setText(
    ctx,
    'ORANGE MARMALADE · ORANGE MARMALADE · ',
    [
      ...cubicPoints(44, 80, 66, 62, 96, 62, 118, 72, 18),
      ...cubicPoints(118, 72, 138, 80, 154, 92, 158, 116, 14),
    ],
    `6.8px ${WALL_FONT}`,
    0.9,
    0,
  );
  setText(
    ctx,
    'ORANGE MARMALADE · ',
    cubicPoints(50, 222, 76, 238, 116, 238, 146, 222, 18),
    `6.6px ${WALL_FONT}`,
    0.84,
    0,
  );

  // Side words run down the glass; nothing is set inside the body.
  setText(
    ctx,
    'ORANGE ',
    cubicPoints(33, 102, 24, 132, 26, 178, 40, 216, 18),
    `6.4px ${WALL_FONT}`,
    0.82,
    1,
  );
  setText(
    ctx,
    'MARMALADE ',
    cubicPoints(157, 102, 168, 132, 166, 178, 152, 216, 18),
    `6.4px ${WALL_FONT}`,
    0.82,
    1,
  );

  // Lid and mouth.
  const lid = roundRectPoints(58, 18, 74, 24, 7);
  setText(
    ctx,
    'ORANGE MARMALADE · ',
    [...lid, lid[0] ?? { x: 58, y: 18 }],
    `6.2px ${WALL_FONT}`,
    0.95,
    1,
  );
  setText(ctx, 'ORANGE · ', ellipsePoints(95, 55, 33, 7, 0, 26), `5.2px ${WALL_FONT}`, 0.5, 0, 0.2);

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
  ctx.translate(10, 78);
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

  const palm = ellipsePoints(46, 54, 15, 19, 0.2, 36);
  setText(
    ctx,
    ENGRAVING_TEXT,
    [...palm, palm[0] ?? { x: 31, y: 54 }],
    `4.8px ${WALL_FONT}`,
    0.95,
    3,
  );

  // Four fingers and a thumb, each a short cursive contour.
  const fingers = [
    [34, 38, 22, 22, 18, 8],
    [40, 34, 34, 16, 28, 4],
    [48, 34, 48, 14, 44, 3],
    [56, 36, 62, 18, 58, 6],
  ];
  for (const [x0, y0, x1, y1, x2, y2] of fingers) {
    setText(
      ctx,
      ENGRAVING_TEXT,
      cubicPoints(x0, y0, x0 - 2, y1, x2, y2, x1, y1, 10),
      `5px ${WALL_FONT}`,
      1,
      11,
    );
  }
  setText(
    ctx,
    ENGRAVING_TEXT,
    cubicPoints(34, 58, 22, 58, 14, 66, 18, 76, 12),
    `5px ${WALL_FONT}`,
    1,
    17,
  );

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

export const buildCinematic = (): CinematicScene => {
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
