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

interface WallSpec {
  readonly fontPx: number;
  readonly rowStep: number;
  readonly columns: readonly (readonly [number, number])[];
  readonly amplitude: number;
  readonly cycles: number;
  readonly alpha: number;
  readonly centerAlpha: number;
  readonly shelves: boolean;
}

const WALL_SPECS = {
  far: {
    fontPx: 6.2,
    rowStep: 10,
    columns: [
      [26, 306],
      [330, 570],
      [594, 874],
    ],
    amplitude: 3,
    cycles: 2,
    alpha: 0.3,
    centerAlpha: 0.4,
    shelves: false,
  },
  mid: {
    fontPx: 8.3,
    rowStep: 14,
    columns: [
      [8, 274],
      [626, 892],
    ],
    amplitude: 6,
    cycles: 3,
    alpha: 0.48,
    centerAlpha: 0.07,
    shelves: true,
  },
} satisfies Record<string, WallSpec>;

const wallBaseline = (
  x0: number,
  width: number,
  y: number,
  amplitude: number,
  cycles: number,
  phase: number,
): Point[] => {
  const points: Point[] = [];
  const steps = 28;

  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    points.push({
      x: x0 + t * width,
      y:
        y +
        amplitude * Math.sin(t * Math.PI * 2 * cycles + phase) +
        amplitude * 0.3 * Math.sin(t * Math.PI * 2 * cycles * 2 + phase * 2),
    });
  }

  return points;
};

const SHELF_WORDS = [
  'maps',
  'pictures',
  'cupboards',
  'book-shelves',
  'jar',
  'marmalade',
  'pegs',
  'down',
  'well',
  'dark',
];

const drawShelves = (ctx: CanvasRenderingContext2D, random: () => number): void => {
  const spineFonts = [4.8, 5.5, 6.2, 6.8];

  for (let shelf = 0; shelf < 4; shelf += 1) {
    const y = 140 * (shelf + 1);
    if (y >= TUNNEL_TILE_HEIGHT) continue;

    for (const [left, right] of [
      [24, 268],
      [632, 876],
    ] as const) {
      const shelfPath = wallBaseline(left, right - left, y, 2.2, 2, shelf * 1.7 + 0.4);
      ctx.globalAlpha = 0.44;
      drawPathText(
        ctx,
        'book-shelves maps pictures cupboards ',
        `${4.6}px ${WALL_FONT}`,
        shelfPath,
        {
          start: shelf * 53,
          tracking: 0.5,
          inset: 2,
        },
      );

      let x = left + 7;
      while (x < right - 10) {
        const run = 3 + Math.floor(random() * 4);

        for (let book = 0; book < run && x < right - 8; book += 1) {
          const width = 5 + random() * 4;
          const height = 12 + random() * 24;
          const spine = SHELF_WORDS[Math.floor(random() * SHELF_WORDS.length)] ?? 'book';
          const size = spineFonts[Math.floor(random() * spineFonts.length)] ?? 6;
          const lean = (random() - 0.5) * 0.16;

          ctx.font = `${size}px ${WALL_FONT}`;
          ctx.globalAlpha = 0.4 + random() * 0.28;
          ctx.save();
          ctx.translate(x + width / 2, y - height / 2 - 2);
          ctx.rotate(-Math.PI / 2 + lean);
          ctx.fillText(spine, 0, 0);
          ctx.restore();
          x += width + 2;
        }

        x += 6 + random() * 12;
      }
    }
  }

  ctx.globalAlpha = 1;
};

const buildWallLayer = (depth: keyof typeof WALL_SPECS): HTMLCanvasElement => {
  const spec = WALL_SPECS[depth];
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

  const rows = Math.floor(TUNNEL_TILE_HEIGHT / spec.rowStep);
  const font = `${spec.fontPx}px ${WALL_FONT}`;
  const random = mulberry32(depth === 'far' ? 7 : depth === 'mid' ? 23 : 41);

  for (let row = 0; row < rows; row += 1) {
    const visualRow = row % rows;
    const rowY = visualRow * spec.rowStep + spec.rowStep * 0.62;

    for (let column = 0; column < spec.columns.length; column += 1) {
      const bounds = spec.columns[column];
      if (!bounds) continue;
      const [left, right] = bounds;
      const width = right - left;
      const phase = (visualRow / rows) * Math.PI * 2 + column * 1.4;
      const path = wallBaseline(left, width, rowY, spec.amplitude, spec.cycles, phase);
      const light = 0.78 + 0.22 * Math.sin((visualRow / rows) * Math.PI * 2 + column * 2.1);

      ctx.globalAlpha = spec.alpha * light;
      drawPathText(ctx, WALL_TEXT, font, path, {
        start: (visualRow * 53 + column * 97 + Math.round(spec.fontPx) * 11) % 500,
        tracking: 0.35,
        inset: 2,
      });
    }
  }

  if (spec.shelves) {
    ctx.font = `${spec.fontPx}px ${WALL_FONT}`;
    drawShelves(ctx, random);
  }

  if (depth === 'far') {
    for (let ring = 0; ring < 8; ring += 1) {
      const y = 35 + ring * 70;
      const path = quadPoints(30, y, 450, y + 18, 870, y, 32);
      ctx.globalAlpha = 0.12;
      drawPathText(ctx, WALL_TEXT, `${5.2}px ${WALL_FONT}`, path, {
        start: ring * 83,
        tracking: 0.55,
        inset: 4,
      });
    }
  }

  // Fade the walls towards the middle of the shaft so the centre stays open.
  const mask = ctx.createLinearGradient(0, 0, STAGE_WIDTH, 0);
  mask.addColorStop(0, 'rgba(0,0,0,1)');
  mask.addColorStop(0.26, `rgba(0,0,0,${0.72 + spec.centerAlpha * 0.28})`);
  mask.addColorStop(0.5, `rgba(0,0,0,${spec.centerAlpha})`);
  mask.addColorStop(0.74, `rgba(0,0,0,${0.72 + spec.centerAlpha * 0.28})`);
  mask.addColorStop(1, 'rgba(0,0,0,1)');
  ctx.globalCompositeOperation = 'destination-in';
  ctx.fillStyle = mask;
  ctx.fillRect(0, 0, STAGE_WIDTH, TUNNEL_TILE_HEIGHT);
  ctx.globalCompositeOperation = 'source-over';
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

export type PropKind = 'jar' | 'watch' | 'key' | 'map' | 'book' | 'frame';

interface PropCanvas {
  readonly canvas: HTMLCanvasElement;
  readonly width: number;
  readonly height: number;
}

const propSurface = (
  width: number,
  height: number,
): { ctx: CanvasRenderingContext2D; canvas: HTMLCanvasElement } => {
  const scale = 2;
  const canvas = document.createElement('canvas');
  canvas.width = width * scale;
  canvas.height = height * scale;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D canvas unavailable');
  ctx.scale(scale, scale);
  ctx.fillStyle = INK;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  return { ctx, canvas };
};

const buildProp = (kind: PropKind): PropCanvas => {
  const dims: Record<PropKind, readonly [number, number]> = {
    jar: [120, 150],
    watch: [110, 124],
    key: [140, 64],
    map: [130, 92],
    book: [110, 120],
    frame: [112, 92],
  };
  const [width, height] = dims[kind];
  const { ctx, canvas } = propSurface(width, height);
  let start = 11;

  const propContour = (points: Point[], size: number, alpha: number, closed = true): void => {
    const path = closed ? [...points, points[0] ?? { x: 0, y: 0 }] : points;
    start += 29;
    ctx.globalAlpha = alpha;
    drawPathText(ctx, ENGRAVING_TEXT, `${size}px ${WALL_FONT}`, path, {
      start,
      tracking: 0.2,
      inset: 1,
    });
    ctx.globalAlpha = 1;
  };

  if (kind === 'jar') {
    const body = roundRectPoints(18, 42, 84, 98, 18);
    propContour(body, 5.4, 0.9);
    propContour(scalePoints(body, 60, 96, 0.88), 4.6, 0.4);
    propContour(roundRectPoints(40, 30, 40, 16, 5), 4.6, 0.8);
    propContour(roundRectPoints(34, 15, 52, 14, 4), 4.6, 0.8);
    propContour(quadPoints(30, 94, 60, 102, 90, 94, 18), 4.4, 0.72, false);
    propContour(quadPoints(32, 106, 60, 113, 88, 106, 18), 4.2, 0.55, false);
    ctx.globalAlpha = 0.9;
    drawPathText(
      ctx,
      'ORANGE MARMALADE ',
      `${5.2}px ${WALL_FONT}`,
      quadPoints(28, 78, 60, 86, 92, 78, 20),
      {
        start: 0,
        tracking: 0.1,
        inset: 2,
      },
    );
    ctx.globalAlpha = 1;
  } else if (kind === 'watch') {
    propContour(ellipsePoints(55, 68, 43, 43, 0, 64), 5.2, 0.88);
    propContour(ellipsePoints(55, 68, 35, 35, 0, 56), 4.2, 0.4);
    propContour(roundRectPoints(47, 12, 16, 12, 3), 4.2, 0.8);
    propContour(ellipsePoints(55, 7, 5, 5, 0, 20), 3.8, 0.7);
    propContour(linePoints(55, 68, 55, 38), 4.2, 0.85, false);
    propContour(linePoints(55, 68, 76, 78), 4.2, 0.85, false);
    propContour(ellipsePoints(55, 68, 4, 4, 0, 12), 3.6, 0.8);
  } else if (kind === 'key') {
    propContour(ellipsePoints(26, 32, 18, 15, 0, 40), 4.8, 0.86);
    propContour(ellipsePoints(26, 32, 9, 7, 0, 28), 4, 0.42);
    propContour(linePoints(44, 28, 124, 28), 4.6, 0.82, false);
    propContour(linePoints(44, 37, 124, 37), 4.6, 0.82, false);
    propContour(linePoints(104, 37, 104, 52), 4.2, 0.75, false);
    propContour(linePoints(113, 37, 113, 48), 4.2, 0.75, false);
    propContour(linePoints(122, 37, 122, 52), 4.2, 0.75, false);
  } else if (kind === 'map') {
    propContour(roundRectPoints(9, 10, 112, 72, 2), 4.8, 0.8);
    propContour(linePoints(46, 12, 46, 80), 4.2, 0.42, false);
    propContour(linePoints(86, 12, 86, 80), 4.2, 0.42, false);
    propContour(cubicPoints(18, 42, 40, 30, 58, 56, 80, 42, 20), 4.4, 0.66, false);
    propContour(cubicPoints(24, 64, 48, 54, 72, 72, 112, 54, 20), 4.2, 0.56, false);
    // Compass and route marker: reads as a map, not a sheet of writing.
    propContour(ellipsePoints(98, 24, 7, 7, 0, 20), 3.8, 0.6);
    propContour(linePoints(98, 18, 98, 30), 3.4, 0.5, false);
    propContour(linePoints(92, 24, 104, 24), 3.4, 0.5, false);
    propContour(linePoints(58, 58, 66, 68), 4.2, 0.7, false);
    propContour(linePoints(66, 58, 58, 68), 4.2, 0.7, false);
  } else if (kind === 'book') {
    const cover = roundRectPoints(16, 10, 80, 100, 3);
    propContour(cover, 5, 0.88);
    propContour(roundRectPoints(24, 18, 64, 84, 2), 4.2, 0.42);
    propContour(linePoints(24, 18, 24, 102), 4, 0.5, false);
    // Title box and rules across the cover.
    propContour(roundRectPoints(34, 26, 44, 16, 2), 3.8, 0.55);
    for (let y = 52; y <= 88; y += 9) {
      propContour(linePoints(34, y, 82, y), 3.8, 0.32, false);
    }
  } else {
    propContour(roundRectPoints(8, 8, 96, 76, 2), 5, 0.9);
    propContour(roundRectPoints(18, 18, 76, 56, 1), 4.2, 0.44);
    propContour(roundRectPoints(30, 29, 52, 34, 1), 3.8, 0.32);
    propContour(quadPoints(36, 46, 54, 34, 76, 46, 16), 3.8, 0.5, false);
    propContour(quadPoints(36, 52, 56, 62, 78, 50, 16), 3.8, 0.42, false);
    // Hanging wire and nail.
    propContour(cubicPoints(30, 8, 44, -4, 72, -4, 88, 8, 14), 3.6, 0.45, false);
  }

  return { canvas, width, height };
};

export interface CinematicScene {
  readonly layers: readonly WallLayer[];
  readonly alice: HTMLCanvasElement;
}

export const buildCinematic = (): CinematicScene => {
  const depth = buildWallLayer('far');
  const shelf = buildWallLayer('mid');
  const depthCtx = depth.getContext('2d');
  if (depthCtx) {
    depthCtx.drawImage(shelf, 0, 0);

    // Props are baked into the same texture: they rise with the wall and cost one draw per frame.
    // The wall texture is 1.5x the stage, so scale prop coordinates from stage units.
    depthCtx.save();
    depthCtx.scale(1.5, 1.5);
    const props = [
      { kind: 'jar' as const, x: 142, y: 150, scale: 0.98, rotation: -0.08 },
      { kind: 'watch' as const, x: 772, y: 372, scale: 0.95, rotation: 0.12 },
      { kind: 'map' as const, x: 706, y: 78, scale: 0.78, rotation: -0.18 },
      { kind: 'key' as const, x: 150, y: 430, scale: 0.8, rotation: 0.28 },
      { kind: 'book' as const, x: 756, y: 218, scale: 0.8, rotation: -0.2 },
      { kind: 'frame' as const, x: 256, y: 500, scale: 0.7, rotation: 0.08 },
    ];

    for (const item of props) {
      const prop = buildProp(item.kind);
      depthCtx.save();
      depthCtx.globalAlpha = 0.78;
      depthCtx.translate(item.x, item.y);
      depthCtx.rotate(item.rotation);
      depthCtx.scale(item.scale, item.scale);
      depthCtx.drawImage(prop.canvas, -prop.width / 2, -prop.height / 2, prop.width, prop.height);
      depthCtx.restore();
    }
    depthCtx.restore();
  }

  const strip = document.createElement('canvas');
  strip.width = depth.width;
  strip.height = depth.height * 2;
  const stripCtx = strip.getContext('2d');
  if (stripCtx) {
    stripCtx.drawImage(depth, 0, 0);
    stripCtx.drawImage(depth, 0, depth.height);
  }

  return {
    layers: [{ canvas: strip, speed: 2 }],
    alice: buildAlice(),
  };
};
