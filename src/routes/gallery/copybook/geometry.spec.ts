import { describe, expect, it } from 'vitest';

import {
  ARCH_EAVE,
  PAGE_WIDTH,
  RULE_FIRST,
  RULE_START,
  RULE_STEP,
  baselineAt,
  baselineSlope,
  crestScale,
  pageShape,
  ruleBases,
  rulesFor,
  surfaceOffset,
} from './geometry';

describe('copybook page geometry', () => {
  it('mirrors the surface across the spine', () => {
    for (let x = 0; x <= PAGE_WIDTH; x += 30) {
      expect(surfaceOffset(x, 'left')).toBeCloseTo(surfaceOffset(PAGE_WIDTH - x, 'right'), 6);
    }
  });

  it('forms a gull-wing that touches down at the spine and outer corners', () => {
    expect(surfaceOffset(0, 'right')).toBeCloseTo(0, 6);
    expect(surfaceOffset(PAGE_WIDTH, 'right')).toBeCloseTo(ARCH_EAVE, 6);
    expect(surfaceOffset(PAGE_WIDTH / 2, 'right')).toBeGreaterThan(
      surfaceOffset(PAGE_WIDTH, 'right'),
    );
    expect(surfaceOffset(0, 'left')).toBeCloseTo(ARCH_EAVE, 6);
    expect(surfaceOffset(PAGE_WIDTH, 'left')).toBeCloseTo(0, 6);
  });

  it('keeps every rule on the surface', () => {
    const rule = rulesFor('right')[0]!;
    const startY = baselineAt(RULE_FIRST, RULE_START, 'right');
    expect(rule).toContain(`M ${RULE_START.toFixed(2)} ${startY.toFixed(2)}`);
  });

  it('builds symmetric cubic ribbons with a straight foredge', () => {
    const left = pageShape('left');
    const right = pageShape('right');
    expect(left).toContain('C');
    expect(right).toContain('C');
    expect(left.startsWith(`M ${PAGE_WIDTH} `)).toBe(true);
    expect(right.startsWith('M 0 ')).toBe(true);
    expect(right).toContain('L 578');
  });

  it('changes the slope sign across the crest', () => {
    expect(baselineSlope(60, 'right')).toBeLessThan(0);
    expect(baselineSlope(PAGE_WIDTH - 60, 'right')).toBeGreaterThan(0);
  });

  it('scales glyphs up a little at the crest', () => {
    expect(crestScale(0, 'right')).toBeCloseTo(1, 6);
    expect(crestScale(PAGE_WIDTH / 2, 'right')).toBeGreaterThan(1);
    expect(crestScale(PAGE_WIDTH / 2, 'right')).toBeLessThan(1.1);
  });

  it('leaves a spare rule below the last written line', () => {
    expect(rulesFor('right')).toHaveLength(13);
    expect(ruleBases.at(-1)).toBeGreaterThan(RULE_FIRST + 11 * RULE_STEP);
  });
});
