import { describe, expect, it } from 'vitest';

import { baselineAt } from './geometry';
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

  it('anchors glyphs on the curved surface of their page', () => {
    const { pages } = layoutPassage(PASSAGE, { seed: 7 });
    const left = pages[0]!.glyphs[0]!;
    const right = pages[1]!.glyphs[0]!;

    expect(left.y).toBeCloseTo(baselineAt(168 + INK_SIT, left.x, 'left'), 6);
    expect(right.y).toBeCloseTo(baselineAt(168 + INK_SIT, right.x, 'right'), 6);
  });

  it('fits the writing inside a sensible stroke budget', () => {
    const { strokeCount } = layoutPassage(PASSAGE, { seed: 7 });
    expect(strokeCount).toBeGreaterThan(0);
    expect(strokeCount).toBeLessThan(2400);
  });
});
