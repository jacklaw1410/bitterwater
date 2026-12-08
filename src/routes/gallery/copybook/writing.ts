import { MAX_LINE_WIDTH, PAGE_ORIGIN_X, RULE_FIRST, RULE_STEP, type Side } from './geometry';
import { advanceOf, buildGlyph, hashSeed, type InkGlyph } from './glyphs';

export const DURATION = 14;
export const LINES_PER_PAGE = 12;
export const GLYPH_SIZE = 20;
export const TRACKING = 1;

export interface InkPage {
  side: Side;
  lineCount: number;
  glyphs: InkGlyph[];
}

export interface Spread {
  pages: InkPage[];
  strokeCount: number;
}

export const splitPassage = (lines: readonly string[], perPage = LINES_PER_PAGE) => {
  const pages: string[][] = [];
  for (let index = 0; index < lines.length; index += perPage) {
    pages.push(lines.slice(index, index + perPage));
  }
  return pages;
};

/**
 * Lay the passage out across the spread, in reading order. Raw stroke times are normalized into one
 * playback window so the transport can seek the whole book.
 */
export const layoutPassage = (
  passage: readonly string[],
  { seed = 7, duration = DURATION }: { seed?: number; duration?: number } = {},
): Spread => {
  const chunks = splitPassage(passage);
  let clock = 0;
  let strokeCount = 0;

  const pages = chunks.map((lines, pageIndex): InkPage => {
    const side: Side = pageIndex === 0 ? 'left' : 'right';
    const glyphs: InkGlyph[] = [];

    lines.forEach((text, lineIndex) => {
      const baseY = RULE_FIRST + lineIndex * RULE_STEP;
      const chars = text.split('');
      const advances = chars.map((char) => advanceOf(char) * (GLYPH_SIZE / 100));
      const width =
        advances.reduce((sum, value) => sum + value, 0) + TRACKING * Math.max(0, chars.length - 1);
      const shrink = Math.min(1, MAX_LINE_WIDTH / Math.max(1, width));

      let cursorX = PAGE_ORIGIN_X;
      chars.forEach((char, index) => {
        const built = buildGlyph(
          char,
          cursorX,
          baseY,
          side,
          GLYPH_SIZE,
          shrink,
          hashSeed(seed, pageIndex, lineIndex, index),
          clock,
        );
        glyphs.push(built.glyph);
        clock = built.endTime + (char === ' ' ? 0.05 : 0.02);
        cursorX += (advances[index] ?? 0) * shrink + TRACKING * shrink;
      });

      clock += 0.08;
    });

    clock += 0.25;
    strokeCount += glyphs.reduce((sum, glyph) => sum + glyph.strokes.length, 0);
    return { side, lineCount: lines.length, glyphs };
  });

  const scale = duration / Math.max(clock, 0.001);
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
