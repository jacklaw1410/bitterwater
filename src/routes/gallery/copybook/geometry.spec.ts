import { describe, expect, it } from 'vitest';

import {
  ARCH_EAVE,
  COVER_LIP,
  PAGE_BOTTOM,
  PAGE_TOP,
  PAGE_WIDTH,
  RULE_FIRST,
  RULE_START,
  RULE_STEP,
  STACK_DEPTH,
  TILT_PIVOT,
  baselineSlope,
  coverBoardShape,
  crestScale,
  edgeShape,
  pageShape,
  projectY,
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

  it('runs every rule into the spine and keeps it on the surface', () => {
    const leftRule = rulesFor('left')[0]!;
    const rightRule = rulesFor('right')[0]!;
    const startY = projectY(RULE_START, RULE_FIRST, 'left', 0);
    const spineY = projectY(PAGE_WIDTH, RULE_FIRST, 'left', 0);

    expect(leftRule).toContain(`M ${RULE_START.toFixed(2)} ${startY.toFixed(2)}`);
    expect(leftRule).toContain(`L ${PAGE_WIDTH.toFixed(2)} ${spineY.toFixed(2)}`);
    expect(rightRule).toContain(`M 0.00 ${projectY(0, RULE_FIRST, 'right', 0).toFixed(2)}`);
  });

  it('builds symmetric page outlines with a straight foredge', () => {
    const left = pageShape('left');
    const right = pageShape('right');
    expect(left.startsWith(`M ${PAGE_WIDTH}.00 `)).toBe(true);
    expect(right.startsWith('M 0.00 ')).toBe(true);
    expect(right).toContain('L 578.00');
  });

  it('keeps a cover lip around the flat page, so the edge stays visible face-on', () => {
    expect(coverBoardShape('right', 0)).toContain(`M 0.00 ${PAGE_TOP - COVER_LIP}.00`);
    expect(pageShape('right', 0)).toContain(`M 0.00 ${PAGE_TOP}.00`);
    expect(PAGE_TOP - COVER_LIP).toBeLessThan(PAGE_TOP);
  });

  it('keeps the gull wing and thickness when the page lies flat', () => {
    const flat = pageShape('right', 90);
    expect(flat).not.toContain('NaN');
    // Face-on the arch is invisible; edge-on the arch and edge band remain.
    expect(projectY(PAGE_WIDTH / 2, PAGE_BOTTOM, 'right', 0)).toBeCloseTo(PAGE_BOTTOM, 6);
    expect(projectY(0, PAGE_BOTTOM, 'right', 90)).toBeCloseTo(TILT_PIVOT, 6);
    expect(projectY(PAGE_WIDTH / 2, PAGE_BOTTOM, 'right', 90)).toBeLessThan(TILT_PIVOT);
    expect(edgeShape('right', 90, STACK_DEPTH, PAGE_WIDTH)).not.toBe('');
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

  it('keeps the top rule clear above the writing', () => {
    expect(rulesFor('right')).toHaveLength(13);
    expect(ruleBases[0]).toBe(RULE_FIRST);
    expect(ruleBases.at(-1)).toBe(RULE_FIRST + 12 * RULE_STEP);
  });
});
