import {
  MARGIN_X,
  MAX_LINE_WIDTH,
  PAGE_BOTTOM,
  PAGE_ORIGIN_X,
  PAGE_TOP,
  PAGE_WIDTH,
  RULE_FIRST,
  RULE_STEP,
  type Side,
} from './geometry';
import { advanceOf, buildGlyph, hashSeed, type InkGlyph } from './glyphs';

/** Playback window in seconds for the whole spread. */
export const DURATION = 12;
/** Written lines that fill one page. */
export const LINES_PER_PAGE = 12;
/** Nominal glyph size in page units. */
export const GLYPH_SIZE = 21;
/** Extra space between glyphs in page units. */
export const TRACKING = 1;
/** How far the ink settles below its ruled baseline. */
export const INK_SIT = 0;

/** One page of laid-out ink. */
export interface InkPage {
  side: Side;
  glyphs: InkGlyph[];
}

/** The full spread and its total stroke count. */
export interface Spread {
  pages: InkPage[];
  strokeCount: number;
}

/** Split the passage into page-sized chunks, filling the left page first. */
export const splitPassage = (lines: readonly string[], perPage = LINES_PER_PAGE) => {
  const pages: string[][] = [];
  for (let index = 0; index < lines.length; index += perPage) {
    pages.push(lines.slice(index, index + perPage));
  }
  return pages;
};

/** Crest glyphs grow a little; keep width estimates slightly conservative. */
const CREST_HEADROOM = 1.06;
/** Lines nearer the bottom of the page sit closer to the viewer. */
const depthScale = (baseY: number) => 0.95 + 0.09 * ((baseY - PAGE_TOP) / (PAGE_BOTTOM - PAGE_TOP));

/** Text starts closer to the spine on the right page, leaving a wider inner margin. */
const lineBox = (side: Side) =>
  side === 'left'
    ? { start: PAGE_ORIGIN_X, width: MAX_LINE_WIDTH }
    : {
        start: PAGE_WIDTH - MARGIN_X + 28,
        width: PAGE_WIDTH - PAGE_ORIGIN_X - (PAGE_WIDTH - MARGIN_X + 28),
      };

/**
 * Lay the passage out across the spread, in reading order. Raw stroke times are normalized into one
 * playback window so the transport can seek the whole book.
 */
export const layoutPassage = (
  passage: readonly string[],
  { seed = 7 }: { seed?: number } = {},
): Spread => {
  const chunks = splitPassage(passage);
  let clock = 0;
  let strokeCount = 0;

  const pages = chunks.map((lines, pageIndex): InkPage => {
    const side: Side = pageIndex === 0 ? 'left' : 'right';
    const glyphs: InkGlyph[] = [];

    lines.forEach((text, lineIndex) => {
      const baseY = RULE_FIRST + (lineIndex + 1) * RULE_STEP + INK_SIT;
      const lineScale = depthScale(baseY);
      const box = lineBox(side);
      const chars = text.split('');
      const advances = chars.map((char) => advanceOf(char) * (GLYPH_SIZE / 100) * lineScale);
      const width =
        advances.reduce((sum, value) => sum + value, 0) + TRACKING * Math.max(0, chars.length - 1);
      const shrink = Math.min(1, box.width / Math.max(1, width * CREST_HEADROOM));

      let cursorX = box.start;
      chars.forEach((char, index) => {
        const built = buildGlyph({
          char,
          anchorX: cursorX,
          baseY,
          side,
          size: GLYPH_SIZE * lineScale,
          shrink,
          seed: hashSeed(seed, pageIndex, lineIndex, index),
          startTime: clock,
        });
        glyphs.push(built.glyph);
        clock = built.endTime + (char === ' ' ? 0.05 : 0.02);
        cursorX += (advances[index] ?? 0) * shrink + TRACKING * shrink;
      });

      clock += 0.08;
    });

    clock += 0.25;
    strokeCount += glyphs.reduce((sum, glyph) => sum + glyph.strokes.length, 0);
    return { side, glyphs };
  });

  const scale = DURATION / Math.max(clock, 0.001);
  for (const page of pages) {
    for (const glyph of page.glyphs) {
      for (const stroke of glyph.strokes) {
        stroke.start *= scale;
        stroke.end *= scale;
      }
    }
  }

  return { pages, strokeCount };
};
