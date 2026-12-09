import { describe, expect, it } from 'vitest';

import { baselineAt } from './geometry';
import { buildGlyph } from './glyphs';
import { PASSAGE } from './passage';
import { DURATION, INK_SIT, LINES_PER_PAGE, layoutPassage, splitPassage } from './writing';

describe('copybook layout', () => {
  it('is deterministic for one seed', () => {
    expect(layoutPassage(PASSAGE, { seed: 7 })).toEqual(layoutPassage(PASSAGE, { seed: 7 }));
  });

  it('changes with the seed', () => {
    expect(layoutPassage(PASSAGE, { seed: 7 })).not.toEqual(layoutPassage(PASSAGE, { seed: 8 }));
  });

  it('splits the passage into a full left page and half a right page', () => {
    const chunks = splitPassage(PASSAGE);
    expect(chunks).toHaveLength(2);
    expect(chunks[0]).toHaveLength(LINES_PER_PAGE);
    expect(chunks[1]).toHaveLength(PASSAGE.length - LINES_PER_PAGE);
    expect(chunks[1]!.length).toBeLessThan(LINES_PER_PAGE);
  });

  it('orders every stroke inside the playback window', () => {
    const { pages } = layoutPassage(PASSAGE, { seed: 7 });
    let previous = -1;

    for (const page of pages) {
      for (const glyph of page.glyphs) {
        for (const stroke of glyph.strokes) {
          expect(stroke.start).toBeGreaterThanOrEqual(previous - 1e-9);
          expect(stroke.end).toBeLessThanOrEqual(DURATION + 1e-9);
          expect(stroke.end).toBeGreaterThan(stroke.start);
          previous = stroke.start;
        }
      }
    }
  });

  it('anchors glyphs on the curved surface of their page, one rule down', () => {
    const { pages } = layoutPassage(PASSAGE, { seed: 7 });
    const left = pages[0]!.glyphs[0]!;
    const right = pages[1]!.glyphs[0]!;

    expect(left.y).toBeCloseTo(baselineAt(208 + INK_SIT, left.x, 'left'), 6);
    expect(right.y).toBeCloseTo(baselineAt(208 + INK_SIT, right.x, 'right'), 6);
  });

  it('seats glyph baselines on their ruled line, not a line lower', () => {
    const { glyph } = buildGlyph({
      char: 'o',
      anchorX: 200,
      baseY: 300,
      side: 'left',
      size: 21,
      shrink: 1,
      seed: 1,
      startTime: 0,
    });
    const ys = glyph.strokes.flatMap((stroke) =>
      (stroke.d.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number).filter((_, index) => index % 2 === 1),
    );

    // The glyph's lowest point is its baseline; roughing may nudge it a little.
    expect(Math.abs(Math.max(...ys) - glyph.y)).toBeLessThan(4);
  });

  it('drops descenders below the ruled baseline', () => {
    const { glyph } = buildGlyph({
      char: 'p',
      anchorX: 200,
      baseY: 300,
      side: 'left',
      size: 21,
      shrink: 1,
      seed: 1,
      startTime: 0,
    });
    const ys = glyph.strokes.flatMap((stroke) =>
      (stroke.d.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number).filter((_, index) => index % 2 === 1),
    );

    expect(Math.max(...ys)).toBeGreaterThan(glyph.y);
  });

  it('draws the reference stroke order for multi-stroke letters', () => {
    const glyph = (char: string) =>
      buildGlyph({
        char,
        anchorX: 200,
        baseY: 300,
        side: 'left',
        size: 21,
        shrink: 1,
        seed: 1,
        startTime: 0,
      }).glyph;
    const ysOf = (d: string) => {
      const numbers = (d.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number);
      return numbers.filter((_, index) => index % 2 === 1);
    };
    const flatness = (d: string) => {
      const ys = ysOf(d);
      return Math.max(...ys) - Math.min(...ys);
    };

    const capA = glyph('A');
    expect(capA.strokes).toHaveLength(3);
    expect(flatness(capA.strokes.at(-1)!.d)).toBeLessThan(3);

    const capH = glyph('H');
    expect(flatness(capH.strokes.at(-1)!.d)).toBeLessThan(3);

    const lowerE = glyph('e');
    expect(flatness(lowerE.strokes[0]!.d)).toBeLessThan(3);
  });

  it('fits the writing inside a sensible stroke budget', () => {
    const { strokeCount } = layoutPassage(PASSAGE, { seed: 7 });
    expect(strokeCount).toBeGreaterThan(0);
    expect(strokeCount).toBeLessThan(2400);
  });
});
