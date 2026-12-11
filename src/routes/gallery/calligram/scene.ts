import { prepareWithSegments, type PreparedTextWithSegments } from '@chenglou/pretext';

import {
  SOURCE_PARAGRAPH,
  SHORT_TEXT,
  SOURCE_GLYPHS,
  SOURCE_PHRASES,
  SOURCE_WORDS,
} from './source.js';

/** Logical stage the silhouette and type are designed against. */
export const STAGE_WIDTH = 900;
export const STAGE_HEIGHT = 560;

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

export const TUNNEL_TILE_HEIGHT = 560;

const INK = '#10233d';
const WALL_INK = '#4f3d30';
const WALL_FONT = 'Itim, cursive';
const WALL_TEXT = `${SOURCE_PARAGRAPH} ${SOURCE_PARAGRAPH} ${SOURCE_PARAGRAPH}`;
const ENGRAVING_TEXT = `${SOURCE_PARAGRAPH} ${SOURCE_PARAGRAPH} ${SHORT_TEXT}`;

/**
 * Grain of every engraved contour in the well.
 *
 * This is the one size control for contour text, and it is not a plain zoom: `1` is the finest
 * engraving. Larger values draw bigger glyphs but also coarsen the drawing itself, so contours take
 * fewer samples, hatching opens up, brick faces carry fewer lines, and detail passes fall away.
 * Smaller values do the reverse.
 */
export const CONTOUR_GRAIN = 2;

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

/** A shelf is a curved run of words with book spines and stacked horizontal word-books. */
const drawWordShelf = (
  ctx: CanvasRenderingContext2D,
  left: number,
  right: number,
  y: number,
  random: () => number,
): void => {
  const width = right - left;

  // Pale wood band under the lettering so the plank reads as an object, not loose words.
  // Kept faint: the books above carry the shelf read, the plank is their ground.
  fillPaper(
    ctx,
    [
      { x: left, y: y - 15 },
      { x: right, y: y - 17 },
      { x: right, y: y + 1 },
      { x: left, y: y + 2 },
    ],
    0.45,
    '#ead9bd',
  );

  // Plank: lengths of grain, darkest along the front edge. Kept quieter than Alice.
  const plankLines = grainCount(5);
  for (let line = 0; line < plankLines; line += 1) {
    const inset = line * 2.2;
    setText(
      ctx,
      SOURCE_PHRASES.shelfRun,
      cylinderPath(
        left + inset,
        width - inset * 2,
        y - 11 + line * grainSpace(6),
        5 - line,
        random() * 3,
      ),
      grainFont(5.2 - line * 0.3),
      0.6 - line * 0.07,
      line * 13 + left * 0.2,
      grainSpace(1.2),
    );
  }

  // Upright book spines standing on the plank, short words running up each spine.
  // Taller and wider than before: at shipped size a 32px word column vanishes.
  const spineWords = SOURCE_WORDS.filter((word) => word.length <= 5);
  const spineCount = grainCount(Math.floor(width / 21), 3);
  // Muted cloth tints from the panels, as paper bands behind each spine word.
  const clothTints = ['#b3a182', '#93a894', '#bd9a83', '#9fb2bd', '#cfbd93', '#a89a7d'];
  for (let spine = 0; spine < spineCount; spine += 1) {
    const x = left + 10 + (spine * (width - 20)) / Math.max(1, spineCount - 1);
    const word = spineWords[Math.floor(random() * spineWords.length)] ?? 'well';
    const heightPx = 42 + random() * 12;
    fillPaper(
      ctx,
      [
        { x: x - 5, y: y - 11 },
        { x: x + 5, y: y - 11 },
        { x: x + 5, y: y - 11 - heightPx },
        { x: x - 5, y: y - 11 - heightPx },
      ],
      0.85,
      clothTints[spine % clothTints.length] ?? '#b3a182',
    );
    setText(
      ctx,
      `${word} `,
      linePoints(x, y - 11, x, y - 11 - heightPx),
      grainFont(5.4),
      0.75,
      spine * 3,
    );
    setText(
      ctx,
      `${word} `,
      linePoints(x + grainSpace(4), y - 11, x + grainSpace(4), y - 11 - heightPx * 0.92),
      grainFont(4.2),
      0.4,
      spine * 7 + 2,
    );
  }

  // A thin shadow under the lip.
  setText(
    ctx,
    SOURCE_PHRASES.shelf,
    cylinderPath(left + 4, width - 8, y + 3.5, 5, random() * 2),
    grainFont(4.6),
    0.3,
    left,
  );

  // Triangular brackets under the plank, as in the storybook well.
  for (const at of [0.16, 0.83]) {
    const x = left + width * at;
    const bracket = [
      ...cubicPoints(x, y + 4, x + 1, y + 12, x + 5, y + 20, x + 15, y + 24, 10),
      ...cubicPoints(x + 15, y + 24, x + 24, y + 18, x + 30, y + 9, x + 33, y + 4, 10),
    ];
    setText(ctx, SOURCE_PHRASES.bookShelves, bracket, grainFont(5.6), 0.65, 7);
    setText(
      ctx,
      SOURCE_PHRASES.well,
      linePoints(x + 2, y + 6, x + 12, y + 22),
      grainFont(3.8),
      0.26,
      3,
    );
  }
};

const drawPegRail = (
  ctx: CanvasRenderingContext2D,
  left: number,
  right: number,
  y: number,
): void => {
  const width = right - left;
  fillPaper(
    ctx,
    [
      { x: left, y: y - 6 },
      { x: right, y: y - 8 },
      { x: right, y: y + 4 },
      { x: left, y: y + 5 },
    ],
    0.75,
    '#ead9bd',
  );
  setText(ctx, SOURCE_PHRASES.pegRun, cylinderPath(left, width, y, 5, 0.7), grainFont(6), 0.68, 2);
  setText(
    ctx,
    SOURCE_PHRASES.pegs,
    cylinderPath(left + 3, width - 6, y + 3.5, 5, 1.9),
    grainFont(4.2),
    0.3,
    9,
  );
  for (const at of [0.28, 0.68]) {
    const x = left + width * at;
    setText(ctx, SOURCE_PHRASES.pegs, linePoints(x, y + 2, x, y + 12), grainFont(5), 0.75, 1);
    setText(
      ctx,
      SOURCE_PHRASES.pegs,
      [...ellipsePoints(x + 2, y + 13, 3.6, 2.8, 0, 16), { x: x + 2, y: y + 13 }],
      grainFont(4.4),
      0.85,
      2,
    );
    setText(
      ctx,
      SOURCE_PHRASES.pegs,
      linePoints(x - 9, y + 12, x - 1, y + 12),
      grainFont(4.2),
      0.6,
      2,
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
  fillPaper(ctx, outer, 0.42, '#f2e4cc');
  setText(ctx, ENGRAVING_TEXT, [...outer, outer[0] ?? { x: 0, y: 0 }], grainFont(5.2), 0.72, 9);

  const inner = roundRectPoints(-width / 2 + 6, -height / 2 + 6, width - 12, height - 12, 1);
  fillPaper(ctx, inner, 0.38, '#fbf3e4');
  setText(ctx, ENGRAVING_TEXT, [...inner, inner[0] ?? { x: 0, y: 0 }], grainFont(4.4), 0.42, 23);

  setText(
    ctx,
    SOURCE_PHRASES.pictures,
    cylinderPath(-width / 2 + 9, width - 18, 2, 2, 0.4),
    grainFont(5),
    0.52,
    4,
  );

  // The picture itself: a rabbit portrait in words, ears up.
  const portrait = (points: Point[]): void => {
    setText(ctx, ENGRAVING_TEXT, [...points, points[0] ?? { x: 0, y: 0 }], grainFont(4), 0.8, 5);
  };
  portrait(ellipsePoints(-width * 0.11, -height * 0.24, width * 0.07, height * 0.2, -0.18, 20));
  portrait(ellipsePoints(width * 0.11, -height * 0.24, width * 0.07, height * 0.2, 0.18, 20));
  portrait(ellipsePoints(0, height * 0.08, width * 0.19, height * 0.24, 0, 24));
  // (portrait contours stay firmer than the frame: the picture reads, the frame recedes)

  // Hanging wire and peg.
  setText(
    ctx,
    SOURCE_PHRASES.pegs,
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
  fillPaper(ctx, outline, 0.7, '#f3e7d2');
  setText(ctx, ENGRAVING_TEXT, outline, grainFont(5), 0.7, 3);

  // Grid, route, and a cross marker.
  for (let line = 1; line < 3; line += 1) {
    setText(
      ctx,
      SOURCE_PHRASES.maps,
      linePoints(left + 8, top + (height / 3) * line, left + width - 8, top + (height / 3) * line),
      grainFont(4.2),
      0.32,
      line * 11,
    );
    setText(
      ctx,
      SOURCE_PHRASES.pictures,
      linePoints(left + (width / 3) * line, top + 7, left + (width / 3) * line, top + height - 7),
      grainFont(4.2),
      0.28,
      line * 13,
    );
  }
  setText(
    ctx,
    SOURCE_PHRASES.maps,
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
    0.62,
    2,
  );
  ctx.globalAlpha = 0.5;
  ctx.font = grainFont(4.2);
  ctx.fillText(SOURCE_PHRASES.here, left + width * 0.62, top + height * 0.58);
  ctx.globalAlpha = 1;

  // Peg and string.
  setText(
    ctx,
    SOURCE_PHRASES.pegs,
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
 * The tall cupboard of panel 3: cornice, two panelled doors, knobs. Wood is a pale paper fill (as
 * in the frames) and every edge is a run of paragraph words.
 */
const drawWordCupboard = (
  ctx: CanvasRenderingContext2D,
  left: number,
  top: number,
  width: number,
  height: number,
): void => {
  const outer = roundRectPoints(left, top, width, height, 3);
  fillPaper(ctx, outer, 0.92, '#e6d5b8');
  setText(
    ctx,
    SOURCE_PHRASES.shelfRun,
    [...outer, outer[0] ?? { x: left, y: top }],
    grainFont(5.6),
    0.8,
    4,
  );

  const inset = roundRectPoints(left + 7, top + 7, width - 14, height - 14, 2);
  setText(
    ctx,
    ENGRAVING_TEXT,
    [...inset, inset[0] ?? { x: left, y: top }],
    grainFont(4.6),
    0.7,
    17,
  );

  // Vertical wood grain inside the doors, so the pale fill is not a blank block.
  for (let grainLine = 0; grainLine < 6; grainLine += 1) {
    const gx = left + width * (0.12 + grainLine * 0.15);
    setText(
      ctx,
      SOURCE_PHRASES.bookShelves,
      linePoints(gx, top + 14, gx + (grainLine % 2 === 0 ? 3 : -3), top + height - 14),
      grainFont(4),
      0.3,
      grainLine * 9,
    );
  }

  // Cornice: a heavier band across the top.
  for (let row = 0; row < grainCount(3, 2); row += 1) {
    setText(
      ctx,
      SOURCE_PHRASES.bookShelves,
      cylinderPath(left + 4, width - 8, top + 5 + row * grainSpace(5), 2, row * 0.7),
      grainFont(5.2),
      0.8 - row * 0.15,
      row * 11,
    );
  }

  const doorSplitX = left + width / 2;
  setText(
    ctx,
    SOURCE_PHRASES.well,
    linePoints(doorSplitX, top + 8, doorSplitX, top + height - 8),
    grainFont(5.4),
    0.85,
    3,
  );
  // Raised door panels: two per door, as in the painted cupboard.
  for (const doorLeft of [left + 12, doorSplitX + 6]) {
    const doorW = width / 2 - 18;
    for (const panelTop of [top + height * 0.16, top + height * 0.56]) {
      const panel = roundRectPoints(doorLeft, panelTop, doorW, height * 0.34, 2);
      setText(
        ctx,
        ENGRAVING_TEXT,
        [...panel, panel[0] ?? { x: doorLeft, y: panelTop }],
        grainFont(5),
        0.78,
        9,
      );
    }
  }
  // Knobs at the meeting stile.
  ctx.globalAlpha = 1;
  ctx.font = grainFont(16);
  ctx.fillText(SOURCE_GLYPHS.mortar, doorSplitX - 7, top + height * 0.44);
  ctx.fillText(SOURCE_GLYPHS.mortar, doorSplitX + 7, top + height * 0.44);
  ctx.globalAlpha = 1;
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
  // Bricks at panel scale: 36px courses. At 28px the faces collapsed into noise.
  const ROW_H = 36;
  const rows = Math.ceil(TUNNEL_TILE_HEIGHT / ROW_H);
  const depthAt = (x: number): number =>
    0.12 + 0.88 * Math.min(1, Math.abs(x - STAGE_WIDTH / 2) / 255);

  for (let row = 0; row < rows; row += 1) {
    const y = row * ROW_H;

    // Mortar is a run of short words stepped along the cylinder, so the line stays a text line.
    // Quieter than Alice by a wide margin: the wall is ground, she is figure.
    ctx.font = grainFont(3.5);
    ctx.globalAlpha = alpha * 0.34;
    for (let mx = left; mx < right; mx += grainSpace(3)) {
      const t = (mx - left) / width;
      const my = y - bow * Math.sin(t * Math.PI);
      ctx.fillText(SOURCE_GLYPHS.mortar, mx, my);
      ctx.globalAlpha = alpha * 0.12;
      ctx.fillText(SOURCE_GLYPHS.mortar, mx, my + grainSpace(2.4));
      ctx.globalAlpha = alpha * 0.34 * depthAt(mx);
    }
    ctx.globalAlpha = 1;

    const brickWidth = 36 * renderGrain;
    const offset = (row % 2) * brickWidth * 0.5;
    for (let x = left - offset; x < right; x += brickWidth) {
      const x0 = Math.max(left + 3, x + 3);
      const x1 = Math.min(right - 3, x + brickWidth - 3);
      if (x1 - x0 < grainSpace(18)) continue;

      if (x > left + 5 && x < right - 5) {
        ctx.font = grainFont(6);
        ctx.globalAlpha = alpha * 0.55 * depthAt(x);
        for (let jy = y + 1; jy < y + ROW_H; jy += grainSpace(3.2)) {
          ctx.fillText(SOURCE_GLYPHS.mortar, x, jy);
        }
        ctx.globalAlpha = alpha * 0.22 * depthAt(x);
        for (let jy = y + 2.4; jy < y + ROW_H; jy += grainSpace(3.2)) {
          ctx.fillText(SOURCE_GLYPHS.mortar, x + grainSpace(0.8), jy);
        }
        ctx.globalAlpha = 1;
      }

      const detailLines = Math.max(2, Math.round(detail / renderGrain ** 2));
      const lineGap = grainSpace(8);
      const blockTop = y + (ROW_H - (detailLines - 1) * lineGap) / 2;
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
          grainFont(3.2 + line * 0.25),
          alpha * (0.38 + random() * 0.28) * depthAt(x),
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
  // Quiet ground: Alice and the jar carry the frame (panels 1, 3, 5).
  drawBrickWall(ctx, 0, 900, 24, 0.55, random, 3);

  // A few shelves and a peg rail, close to the storybook well.
  ctx.fillStyle = WALL_INK;
  drawWordShelf(ctx, 40, 226, 150, random);
  drawPegRail(ctx, 44, 200, 252);
  drawWordShelf(ctx, 44, 242, 372, random);
  drawWordShelf(ctx, 40, 204, 500, random);
  drawWordFrame(ctx, 66, 182, 54, 46, -0.03);

  drawWordShelf(ctx, 640, 860, 94, random);
  // Panel 3 hero: the tall cupboard takes the right wall where a shelf sat before.
  drawWordCupboard(ctx, 640, 124, 168, 206);
  drawWordMap(ctx, 730, 348, 96, 72);
  drawWordShelf(ctx, 660, 862, 470, random);

  // Gallery wall for the final push-in: framed plates and maps flank Alice.
  // Right flank is now the cupboard; the left keeps frame and map.
  drawWordFrame(ctx, 180, 170, 112, 82, 0.035);
  drawWordMap(ctx, 196, 262, 112, 84);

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

export type AlicePartMode = 'base' | 'head' | 'armL' | 'armR' | 'legL' | 'legR';

export interface AlicePart {
  readonly canvas: HTMLCanvasElement;
  /** Bounds of the part in full-sprite coordinates. */
  readonly offsetX: number;
  readonly offsetY: number;
  readonly width: number;
  readonly height: number;
  /** Pivot in full-sprite coordinates (neck, shoulders, hips). */
  readonly pivotX: number;
  readonly pivotY: number;
}

export interface AliceRig {
  readonly base: AlicePart;
  readonly head: AlicePart;
  readonly armL: AlicePart;
  readonly armR: AlicePart;
  readonly legL: AlicePart;
  readonly legR: AlicePart;
}

const ALICE_PART_BOUNDS: Record<
  AlicePartMode,
  { x: number; y: number; width: number; height: number; pivotX: number; pivotY: number }
> = {
  base: { x: 0, y: 0, width: ALICE_WIDTH, height: ALICE_HEIGHT, pivotX: 160, pivotY: 240 },
  head: { x: 30, y: 8, width: 212, height: 210, pivotX: 161, pivotY: 152 },
  armL: { x: 0, y: 132, width: 148, height: 112, pivotX: 122, pivotY: 172 },
  armR: { x: 172, y: 132, width: 148, height: 112, pivotX: 190, pivotY: 172 },
  legL: { x: 108, y: 358, width: 58, height: 102, pivotX: 148, pivotY: 372 },
  legR: { x: 154, y: 358, width: 58, height: 102, pivotX: 172, pivotY: 372 },
};

/**
 * One articulated piece of Alice, drawn in full-sprite coordinates then cropped to its bounds, so
 * the stage can swing limbs around their pivots instead of rippling one frozen figure. Every part
 * is the same word-contour art as the old single sprite.
 */
const buildAlicePart = (mode: AlicePartMode): AlicePart => {
  const bounds = ALICE_PART_BOUNDS[mode];
  const scale = 2;
  const canvas = document.createElement('canvas');
  canvas.width = bounds.width * scale;
  canvas.height = bounds.height * scale;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D canvas unavailable');

  ctx.scale(scale, scale);
  ctx.translate(-bounds.x, -bounds.y);
  ctx.fillStyle = INK;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Storybook colour zones, still drawn only in words: golden-brown hair,
  // blue dress, warm face ink, near-black shoes.
  const HAIR_INK = '#7c4a14';
  const DRESS_INK = '#26448c';
  const FACE_INK = '#6e4630';
  const SHOE_INK = '#33241b';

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

  const paperFill = (points: Point[], color = '#fffdf6'): void => {
    ctx.save();
    trace(points, true);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = INK;
  };

  const contour = (
    points: Point[],
    size: number,
    alpha: number,
    closed = false,
    color = INK,
  ): void => {
    const path = closed ? [...points, points[0] ?? { x: 0, y: 0 }] : points;
    const xs = points.map((point) => point.x);
    const ys = points.map((point) => point.y);
    const span = Math.min(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
    const detailScale = Math.min(renderGrain, 1.7, 0.9 + Math.abs(span) / 80);
    start += 37;
    ctx.fillStyle = color;
    ctx.globalAlpha = alpha;
    drawPathText(ctx, ENGRAVING_TEXT, grainFont(size, detailScale), path, {
      start,
      tracking: grainSpace(0.5, detailScale),
      inset: grainSpace(1.2, detailScale),
    });
    // Second struck pass on firm contours at the default grain too: a single 12px word
    // line vanishes at shipped size; the double strike is what reads as a drawn edge.
    if (alpha >= 0.85 && renderGrain <= 2.2) {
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
    color = INK,
  ): void => {
    ctx.save();
    trace(points, true);
    ctx.clip();
    ctx.fillStyle = color;
    for (let y = top; y <= bottom; y += grainSpace(gap)) {
      start += 23;
      ctx.globalAlpha = alpha;
      drawPathText(
        ctx,
        ENGRAVING_TEXT,
        grainFont(size, Math.min(renderGrain, 1.7)),
        linePoints(left, y, right, y),
        {
          start,
          tracking: grainSpace(0.08),
          inset: 0,
        },
      );
    }
    ctx.restore();
    ctx.globalAlpha = 1;
  };

  if (mode === 'head') {
    // Hair: a swept mass behind the face, a streaming tail to the left (panels 1, 3 show
    // hair at twice head width), then loose strands that lift with the fall.
    const hairMass = [
      { x: 118, y: 92 },
      { x: 108, y: 64 },
      { x: 116, y: 40 },
      { x: 134, y: 26 },
      { x: 162, y: 20 },
      { x: 190, y: 30 },
      { x: 206, y: 52 },
      { x: 214, y: 80 },
      { x: 208, y: 112 },
      { x: 196, y: 132 },
      { x: 182, y: 142 },
      { x: 172, y: 128 },
      { x: 178, y: 106 },
      { x: 180, y: 88 },
      { x: 168, y: 78 },
      { x: 146, y: 80 },
      { x: 130, y: 88 },
      { x: 118, y: 106 },
      { x: 112, y: 124 },
      { x: 110, y: 106 },
    ];
    paperFill(hairMass, '#ecc987');
    contour(hairMass, 5.8, 0.85, true, HAIR_INK);
    shade(hairMass, 108, 22, 214, 142, 3.2, 5, 0.62, HAIR_INK);

    const hairTail = [
      { x: 122, y: 58 },
      { x: 94, y: 42 },
      { x: 66, y: 50 },
      { x: 48, y: 76 },
      { x: 58, y: 104 },
      { x: 84, y: 120 },
      { x: 112, y: 122 },
      { x: 126, y: 100 },
      { x: 128, y: 76 },
    ];
    paperFill(hairTail, '#ecc987');
    contour(hairTail, 5, 0.55, true, HAIR_INK);
    shade(hairTail, 48, 44, 128, 122, 3.6, 4.8, 0.55, HAIR_INK);

    const strandCount = Math.max(8, grainCount(16, 6));
    for (let strand = 0; strand < strandCount; strand += 1) {
      const t = strand / (strandCount - 1);
      const rootX = 132 + t * 52;
      const rootY = 34 + Math.sin(t * Math.PI) * 6;
      const spread = (t - 0.5) * 2;
      const tipX = 68 + t * 124 + spread * 12;
      const tipY = 56 + Math.abs(spread) * 36 + (strand % 4) * 9;
      contour(
        cubicPoints(
          rootX,
          rootY,
          rootX - 48 + t * 30,
          rootY + 30,
          tipX + spread * 18,
          tipY - 30,
          tipX,
          tipY,
          24,
        ),
        5.4 + (strand % 3) * 0.5,
        0.75 + (strand % 3) * 0.07,
        false,
        HAIR_INK,
      );
    }

    // Locks over the shoulders.
    for (const [x, y, dx] of [
      [122, 108, -28],
      [120, 128, -20],
      [196, 112, 26],
      [200, 134, 18],
    ] as const) {
      contour(
        cubicPoints(x, y, x + dx * 0.4, y + 30, x + dx * 0.7, y + 54, x + dx, y + 74, 18),
        5.4,
        0.6,
        false,
        HAIR_INK,
      );
    }

    // Ribbon bow at the crown: black in every panel, and the darkest note in her hair.
    for (const side of [-1, 1]) {
      const loop = ellipsePoints(161 + side * 19, 35, 20, 14, side * 0.35, 30);
      contour(loop, 6, 1, true, SHOE_INK);
      contour(scalePoints(loop, 161 + side * 19, 35, 0.5), 4.6, 0.6, true, SHOE_INK);
      contour(
        cubicPoints(
          157 + side * 4,
          44,
          149 + side * 13,
          56,
          145 + side * 19,
          68,
          141 + side * 22,
          76,
          12,
        ),
        5.4,
        0.9,
        false,
        SHOE_INK,
      );
    }
    contour(ellipsePoints(161, 38, 6, 7, 0, 18), 6, 1, true, SHOE_INK);

    // Face and wonder expression. Features are glyphs, not filled shapes, and are sized to
    // survive at shipped scale: anything under ~6px effective reads as noise, not detail.
    // Pupils sit low and look down-round (Tenniel), never staring at the viewer.
    const face = [
      ...cubicPoints(126, 92, 128, 66, 152, 48, 172, 52, 20),
      ...cubicPoints(172, 52, 186, 61, 193, 76, 192, 74, 14),
      ...cubicPoints(192, 74, 202, 98, 194, 120, 174, 134, 18),
      ...cubicPoints(174, 134, 160, 142, 144, 136, 136, 124, 18),
      ...cubicPoints(132, 124, 124, 112, 122, 100, 126, 92, 14),
    ];
    paperFill(face, '#f7e8d5');
    contour(face, 6.2, 1, true, FACE_INK);

    // Feature strokes are dotted paragraph glyphs, not words: at face scale a single word is
    // wider than the whole brow or mouth arc, so word-contours collapse into floating words
    // or break off entirely. Dots step along the path and draw the intended line at any grain.
    const dottedStroke = (
      points: Point[],
      sizePx: number,
      alpha: number,
      color: string,
      gapPx = 2.6,
    ): void => {
      const lengths = pathLengths(points);
      const total = lengths[lengths.length - 1] ?? 0;
      ctx.fillStyle = color;
      ctx.globalAlpha = alpha;
      ctx.font = grainFont(sizePx, 1.2);
      for (let distance = gapPx / 2; distance < total; distance += gapPx) {
        const at = pointOnPath(points, lengths, distance);
        ctx.save();
        ctx.translate(at.x, at.y);
        ctx.rotate(at.angle);
        ctx.fillText(SOURCE_GLYPHS.mortar, 0, 0);
        ctx.restore();
      }
      ctx.globalAlpha = 1;
    };

    for (const eye of [
      { x: 150, y: 97, pupil: 12, lidW: 6, browW: 9 },
      { x: 180, y: 97, pupil: 16, lidW: 8, browW: 11 },
    ]) {
      const eyeX = eye.x;
      const eyeY = eye.y;
      // Calm eyelid arc anchoring the pupil; a dot alone reads as a hole.
      dottedStroke(
        cubicPoints(
          eyeX - eye.lidW,
          eyeY - 3,
          eyeX - 2,
          eyeY - 7,
          eyeX + 4,
          eyeY - 6,
          eyeX + eye.lidW + 1,
          eyeY - 2,
          20,
        ),
        8.5,
        1,
        FACE_INK,
      );
      // Pupil: fixed scale (grain-invariant), navy ink for maximum contrast on cream.
      ctx.fillStyle = INK;
      ctx.globalAlpha = 1;
      ctx.font = grainFont(eye.pupil, 1.5);
      ctx.fillText(SOURCE_GLYPHS.mortar, eyeX, eyeY);
      // Raised wondering brow, well clear of the lid arc.
      dottedStroke(
        cubicPoints(
          eyeX - eye.browW,
          eyeY - 12,
          eyeX - 3,
          eyeY - 19,
          eyeX + 4,
          eyeY - 19,
          eyeX + eye.browW,
          eyeY - 12,
          24,
        ),
        9.5,
        0.85,
        FACE_INK,
      );
    }
    // Nose: one small profile bump on the near edge (three-quarter turn).
    dottedStroke(cubicPoints(194, 104, 202, 110, 202, 115, 195, 118, 16), 8, 0.8, FACE_INK);
    // Mouth: two mirrored halves meeting at a centre dip, shifted toward the near cheek.
    // No cheek ticks: at this scale they collapse into stray marks beside the mouth.
    for (const half of [
      cubicPoints(150, 122, 156, 126, 161, 127, 165, 126.5, 28),
      cubicPoints(165, 126.5, 169, 127, 174, 126, 180, 122, 28),
    ]) {
      dottedStroke(half, 12, 1, FACE_INK);
    }
  }

  if (mode === 'base') {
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
    paperFill(bodice, '#b7c9e6');
    contour(bodice, 6.8, 1, true, DRESS_INK);
    shade(bodice, 140, 166, 182, 204, 5, 5, 0.38, DRESS_INK);
    const bodiceFolds = grainCount(4, 2);
    for (let fold = 0; fold < bodiceFolds; fold += 1) {
      const t = fold / (bodiceFolds - 1);
      contour(
        cubicPoints(146 + t * 9, 164, 146 + t * 9, 178, 146 + t * 8, 190, 146 + t * 7, 202, 10),
        4.4,
        0.42,
        false,
        DRESS_INK,
      );
    }
  }

  if (mode === 'armL' || mode === 'armR') {
    // Puffed sleeves.
    for (const side of [-1, 1]) {
      if ((mode === 'armL') !== side < 0) continue;
      const sleeve = ellipsePoints(156 + side * 44, 162, 19, 17, side * 0.2, 28);
      paperFill(sleeve, '#b7c9e6');
      contour(sleeve, 6.6, 1, true, DRESS_INK);
      shade(sleeve, 156 + side * 44 - 19, 146, 156 + side * 44 + 19, 178, 4, 5, 0.42, DRESS_INK);
      contour(scalePoints(sleeve, 156 + side * 44, 162, 0.48), 4.6, 0.6, true, DRESS_INK);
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

    for (const [index, arm] of arms.entries()) {
      if ((mode === 'armL') !== (index === 0)) continue;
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
      // Paper band inside the arm so the limb knocks the wall text out behind her.
      paperFill([...offsetPoints(curve, 7.5), ...offsetPoints(curve, -7.5).reverse()]);
      contour(
        [...offsetPoints(curve, 7.5), ...offsetPoints(curve, -7.5).reverse()],
        6,
        1,
        true,
        FACE_INK,
      );
      contour(offsetPoints(curve, 2), 4.6, 0.45, false, FACE_INK);

      const handX = arm[3].x;
      const handY = arm[3].y;
      // Fingers point away from the body: left hand reaches left, right hand right.
      const reachDir = handX < 160 ? -1 : 1;
      const palm = ellipsePoints(handX, handY, 13, 10.5, 0.1 * reachDir, 24);
      paperFill(palm);
      contour(palm, 5.5, 1, true, FACE_INK);
      contour(ellipsePoints(handX, handY, 4, 3, 0.1, 12), 4.2, 0.5, true);
      for (let finger = 0; finger < 4; finger += 1) {
        const angle = -0.9 + finger * 0.55;
        const fx = handX + reachDir * Math.cos(angle) * 18;
        const fy = handY + Math.sin(angle) * 15;
        contour(
          cubicPoints(
            handX,
            handY,
            handX + reachDir * Math.cos(angle) * 10,
            handY + Math.sin(angle) * 7,
            fx,
            fy,
            fx + reachDir * 2,
            fy + 3,
            10,
          ),
          5,
          0.85,
        );
      }
    }
  }

  if (mode === 'base') {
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
    paperFill(skirt, '#b7c9e6');
    contour(skirt, 7.2, 1, true, DRESS_INK);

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
      3,
      6.2,
      0.78,
      DRESS_INK,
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
      3,
      6.2,
      0.78,
      DRESS_INK,
    );

    const skirtFolds = grainCount(5, 2);
    for (let fold = 0; fold < skirtFolds; fold += 1) {
      const t = fold / (skirtFolds - 1);
      contour(
        cubicPoints(144 - t * 2, 208, 112 - t * 24, 258, 92 - t * 12, 318, 84 + t * 28, 348, 20),
        4.8,
        0.45,
        false,
        DRESS_INK,
      );
    }
    const farSkirtFolds = grainCount(4, 2);
    for (let fold = 0; fold < farSkirtFolds; fold += 1) {
      const t = fold / (farSkirtFolds - 1);
      contour(
        cubicPoints(180 + t * 2, 208, 208 + t * 14, 258, 226 + t * 10, 314, 232 + t * 8, 350, 20),
        4.8,
        0.45,
        false,
        DRESS_INK,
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
    contour(ruffle, 6.4, 0.9, true, DRESS_INK);
    contour(cubicPoints(100, 354, 140, 366, 190, 364, 232, 350, 24), 4.8, 0.46);

    // Apron: bib, straps, skirt and a faint scalloped hem.
    const bib = [
      { x: 146, y: 164 },
      { x: 176, y: 162 },
      { x: 180, y: 202 },
      { x: 142, y: 202 },
    ];
    paperFill(bib);
    contour(bib, 6.4, 1, true);
    shade(bib, 144, 168, 178, 200, 13, 3.8, 0.06);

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
    contour(apron, 7, 1, true);
    // Apron stays near-white paper against the now-solid blue skirt either side.
    shade(apron, 96, 206, 220, 344, 9, 3.8, 0.16);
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
        4.4,
        0.38,
      );
    }
    contour(cubicPoints(142, 202, 128, 194, 118, 196, 110, 204, 10), 5.4, 0.85);
    contour(cubicPoints(178, 202, 192, 194, 202, 196, 210, 204, 10), 5.4, 0.85);
    contour(linePoints(146, 164, 140, 150), 5.2, 0.85);
    contour(linePoints(176, 162, 182, 148), 5.2, 0.85);
    contour(linePoints(142, 202, 180, 202), 6, 0.9);
    // Waist knot: the pinafore tie focal point in panels 1 and 3.
    contour(ellipsePoints(161, 202, 7, 5, 0, 16), 5.4, 1, true);
  }

  if (mode === 'legL' || mode === 'legR') {
    // One leg: stocking over a paper band, shoe with strap. Built per side so the
    // stage can swing each leg around its hip pivot.
    const legPairs = [
      [148, 140],
      [172, 176],
    ] as const;
    const legIndex = mode === 'legL' ? 0 : 1;
    const pair = legPairs[legIndex] ?? legPairs[0];
    const hipX = pair[0];
    const ankleX = pair[1];
    const leg = cubicPoints(hipX, 372, hipX - 2, 394, ankleX, 408, ankleX, 424, 14);
    const stocking = [...offsetPoints(leg, 4.2), ...offsetPoints(leg, -4.2).reverse()];
    paperFill(stocking);
    contour(stocking, 5.4, 0.85, true);
    contour(offsetPoints(leg, 1.2), 3.8, 0.34);
    contour(linePoints(ankleX - 5, 420, ankleX + 5, 421), 3.6, 0.45);

    const shoe = (
      legIndex === 0
        ? [
            { x: 140, y: 422 },
            { x: 128, y: 430 },
            { x: 120, y: 438 },
            { x: 122, y: 444 },
            { x: 137, y: 446 },
            { x: 147, y: 439 },
            { x: 146, y: 428 },
          ]
        : [
            { x: 176, y: 422 },
            { x: 188, y: 430 },
            { x: 196, y: 438 },
            { x: 194, y: 444 },
            { x: 179, y: 446 },
            { x: 169, y: 439 },
            { x: 170, y: 428 },
          ]
    ) as Point[];
    contour(shoe, 6.4, 1, true, SHOE_INK);
    shade(shoe, 118, 422, 198, 446, 2, 4, 0.95, SHOE_INK);
    const strapStart = shoe[0];
    const strapEnd = shoe[5];
    if (strapStart && strapEnd) {
      contour(linePoints(strapStart.x, strapStart.y + 4, strapEnd.x, strapEnd.y - 2), 4, 0.72);
    }
  }

  if (mode === 'base') {
    // Ink flecks for the turn of the fall.
    for (const [x, y] of [
      [106, 190],
      [226, 238],
      [140, 368],
      [246, 316],
    ] as const) {
      ctx.globalAlpha = 0.45;
      ctx.font = grainFont(5);
      ctx.fillText(SOURCE_GLYPHS.mortar, x, y);
    }

    ctx.globalAlpha = 1;
  }

  ctx.globalAlpha = 1;
  return {
    canvas,
    offsetX: bounds.x,
    offsetY: bounds.y,
    width: bounds.width,
    height: bounds.height,
    pivotX: bounds.pivotX,
    pivotY: bounds.pivotY,
  };
};

const buildAliceRig = (): AliceRig => ({
  base: buildAlicePart('base'),
  head: buildAlicePart('head'),
  armL: buildAlicePart('armL'),
  armR: buildAlicePart('armR'),
  legL: buildAlicePart('legL'),
  legR: buildAlicePart('legR'),
});

export const JAR_SPRITE_WIDTH = 190;
export const JAR_SPRITE_HEIGHT = 250;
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
  label(SOURCE_PHRASES.jarLabel, [...body, firstBodyPoint], 9.2, 1, 0, 0.4);
  // Inner pressed ring near the glass edge: gives the wall of the jar a second line
  // while the middle stays completely blank, as the empty-jar beat requires.
  label(
    SOURCE_PHRASES.jarLabel,
    (() => {
      const inner = scalePoints(body, 95, 148, 0.84);
      return [...inner, inner[0] ?? firstBodyPoint];
    })(),
    6,
    0.5,
    7,
    1,
  );

  // Continuous dotted glass edge: word contours break into pillars at jar scale,
  // so step paragraph dots along the outline itself. Centre stays untouched.
  const edgeDots = (points: Point[], sizePx: number, alpha: number): void => {
    const lengths = pathLengths(points);
    const total = lengths[lengths.length - 1] ?? 0;
    ctx.fillStyle = INK;
    ctx.globalAlpha = alpha;
    ctx.font = grainFont(sizePx, 1.3);
    for (let distance = 3; distance < total; distance += grainSpace(2.2)) {
      const at = pointOnPath(points, lengths, distance);
      ctx.save();
      ctx.translate(at.x, at.y);
      ctx.rotate(at.angle);
      // The 'l' joint glyph is a short stroke, not a dot: it survives at jar scale.
      ctx.fillText(SOURCE_GLYPHS.joint, 0, 0);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  };
  edgeDots([...body, firstBodyPoint], 9, 1);
  edgeDots(roundRectPoints(50, 8, 90, 34, 6), 8, 1);

  // Shoulder, sides and base bands.
  label(
    SOURCE_PHRASES.jarLabel,
    [
      ...cubicPoints(48, 82, 68, 60, 92, 58, 112, 64, 18),
      ...cubicPoints(112, 64, 134, 72, 150, 90, 154, 114, 14),
    ],
    7.4,
    1,
    0,
  );
  label(SOURCE_PHRASES.jarLabel, cubicPoints(44, 222, 72, 242, 120, 242, 146, 222, 18), 7.4, 1, 0);
  label(
    SOURCE_PHRASES.jarLabel,
    cubicPoints(46, 208, 72, 228, 120, 228, 144, 208, 18),
    6.4,
    0.85,
    5,
  );
  label(SOURCE_PHRASES.orange, cubicPoints(38, 102, 30, 132, 30, 178, 44, 216, 18), 7.2, 0.9, 1);
  label(
    SOURCE_PHRASES.marmalade,
    cubicPoints(152, 102, 160, 132, 160, 178, 146, 216, 18),
    7.2,
    0.9,
    1,
  );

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
  label(SOURCE_PHRASES.jarLabel, [...cylinderPath(76, 38, 43, 2, 0.4)], 5, 0.85, 0);
  label(SOURCE_PHRASES.marmalade, [...cylinderPath(76, 38, 49, 2, 1.2)], 4.8, 0.7, 0);

  // Neck and lid; the lid carries its own dense band of lettering.
  label(SOURCE_PHRASES.marmalade, cubicPoints(74, 40, 74, 52, 74, 54, 76, 58, 10), 5.4, 0.8, 0);
  label(SOURCE_PHRASES.marmalade, cubicPoints(116, 40, 116, 52, 116, 54, 114, 58, 10), 5.4, 0.8, 0);
  const lid = roundRectPoints(50, 8, 90, 34, 6);
  const lidRows = grainCount(5, 2);
  for (let row = 0; row < lidRows; row += 1) {
    label(
      SOURCE_PHRASES.jarLabel,
      cylinderPath(54, 82, 14 + row * grainSpace(5.2), 1.5, row * 0.6),
      5.4,
      0.95 - row * 0.08,
      row * 13,
    );
  }
  // Neck rings under the lid: two firm bands tying lid to shoulder (panel 5/6 rim).
  for (const ringY of [44, 50]) {
    label(SOURCE_PHRASES.marmalade, cylinderPath(72, 46, ringY, 1.5, ringY), 5.6, 1, ringY);
  }
  label(SOURCE_PHRASES.marmalade, [...lid, lid[0] ?? { x: 54, y: 12 }], 7, 1, 1);
  // Lid ribs: fewer, evenly spread marks.
  ctx.font = grainFont(5.4);
  const ribCount = grainCount(10, 6);
  for (let rib = 0; rib < ribCount; rib += 1) {
    ctx.globalAlpha = 0.95;
    ctx.fillText(SOURCE_GLYPHS.joint, 62 + (rib / (ribCount - 1)) * 66, 25);
  }
  ctx.globalAlpha = 1;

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

  // Neighbouring jars at the plank ends, so the taken jar sits among stock (panel 5).
  for (const cx of [22, 228]) {
    const body = roundRectPoints(cx - 11, -34, 22, 34, 5);
    setText(
      ctx,
      SOURCE_PHRASES.marmalade,
      [...body, body[0] ?? { x: cx, y: -34 }],
      grainFont(4.2),
      0.75,
      5,
    );
    setText(
      ctx,
      SOURCE_PHRASES.marmalade,
      linePoints(cx - 13, -37, cx + 13, -37),
      grainFont(3.6),
      0.8,
      2,
    );
  }

  return canvas;
};

export const INK_VEIL_HEIGHT = 90;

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
  gradient.addColorStop(0.35, 'rgba(11, 26, 44, 0.35)');
  gradient.addColorStop(1, 'rgba(11, 26, 44, 0.85)');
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
      ctx.fillText(
        SOURCE_WORDS[Math.floor(random() * SOURCE_WORDS.length)] ?? SOURCE_WORDS[0],
        x,
        y,
      );
    }
  }

  ctx.globalAlpha = 1;
  return canvas;
};

export interface CinematicScene {
  readonly layers: readonly WallLayer[];
  readonly alice: AliceRig;
  readonly jar: HTMLCanvasElement;
  readonly jarShelf: HTMLCanvasElement;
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
    alice: buildAliceRig(),
    jar: buildMarmaladeJar(),
    jarShelf: buildJarShelf(),
    inkVeil: buildInkVeil(),
  };
};
