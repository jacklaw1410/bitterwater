import { describe, expect, it } from 'vitest';

import { baselineAt, baselineSlope, layoutHandwriting } from './glyphs';

const LINES = ['the quick brown fox', 'jumps over the lazy dog', 'ink remembers the fold.'];

describe('handwriting layout', () => {
  it('is deterministic for a given seed', () => {
    const first = layoutHandwriting(LINES, { firstBaseline: 300, seed: 7 });
    const second = layoutHandwriting(LINES, { firstBaseline: 300, seed: 7 });

    expect(JSON.stringify(first)).toBe(JSON.stringify(second));
  });

  it('changes the roughing with a different seed', () => {
    const first = layoutHandwriting(LINES, { firstBaseline: 300, seed: 7 });
    const second = layoutHandwriting(LINES, { firstBaseline: 300, seed: 8 });

    expect(first[0]!.glyphs[0]!.strokes[0]!.d).not.toBe(second[0]!.glyphs[0]!.strokes[0]!.d);
  });

  it('gives each repeated letter a different hand', () => {
    const [line] = layoutHandwriting(['ink remembers the fold.'], { firstBaseline: 300 });
    const [firstE, secondE] = line!.glyphs.filter((glyph) => glyph.char === 'e');

    expect(firstE).toBeDefined();
    expect(secondE).toBeDefined();
    expect(firstE!.strokes[0]!.d).not.toBe(secondE!.strokes[0]!.d);
  });

  it('keeps every glyph on the arched baseline with its local rotation', () => {
    const lines = layoutHandwriting(LINES, { firstBaseline: 300, lineHeight: 74 });

    for (const [lineIndex, line] of lines.entries()) {
      const baseY = 300 + lineIndex * 74;

      for (const glyph of line.glyphs) {
        expect(glyph.y).toBeCloseTo(baselineAt(baseY, glyph.x), 5);
        expect(glyph.rotation).toBeCloseTo(Math.atan(baselineSlope(glyph.x)), 5);
        expect(glyph.scale).toBeGreaterThanOrEqual(1);
        expect(glyph.scale).toBeLessThanOrEqual(1.06);
      }
    }
  });

  it('crests the line in the middle instead of running straight', () => {
    const [line] = layoutHandwriting(['the quick brown fox'], { firstBaseline: 300 });
    const glyphs = line!.glyphs;
    const first = glyphs[0]!;
    const middle = glyphs[Math.floor(glyphs.length / 2)]!;
    const last = glyphs[glyphs.length - 1]!;

    expect(middle.y).toBeLessThan(first.y - 20);
    expect(baselineSlope(first.x)).toBeLessThan(0);
    expect(baselineSlope(last.x)).toBeGreaterThan(0);
  });

  it('covers the sample copy with drawn strokes, including one per letter', () => {
    const lines = layoutHandwriting(LINES, { firstBaseline: 300 });

    for (const line of lines) {
      expect(line.glyphs).toHaveLength(line.text.length);
      for (const glyph of line.glyphs) {
        if (glyph.char === ' ') {
          expect(glyph.strokes).toHaveLength(0);
        } else {
          expect(glyph.strokes.length).toBeGreaterThan(0);
          expect(glyph.strokes.every((stroke) => stroke.d.startsWith('M '))).toBe(true);
        }
      }
    }
  });

  it('draws each stroke after the previous one finishes', () => {
    const lines = layoutHandwriting(LINES, { firstBaseline: 300 });
    const strokes = lines.flatMap((line) => line.glyphs).flatMap((glyph) => glyph.strokes);

    for (const line of lines) {
      for (const glyph of line.glyphs) {
        for (let index = 1; index < glyph.strokes.length; index += 1) {
          const previous = glyph.strokes[index - 1]!;
          expect(glyph.strokes[index]!.delay).toBeGreaterThanOrEqual(
            previous.delay + previous.duration,
          );
        }
      }
    }

    const last = strokes[strokes.length - 1]!;
    expect(last.delay + last.duration).toBeLessThan(15);
  });

  it('keeps the stroke budget inside the reveal animation bound', () => {
    const lines = layoutHandwriting(LINES, { firstBaseline: 300 });
    const strokes = lines.flatMap((line) => line.glyphs).flatMap((glyph) => glyph.strokes);

    expect(strokes.length).toBeLessThanOrEqual(220);
  });
});
