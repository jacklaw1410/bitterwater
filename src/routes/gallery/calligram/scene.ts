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
