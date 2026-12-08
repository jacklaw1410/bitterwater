import { describe, expect, it } from 'vitest';

import { shotEnvelope } from './geometry.js';

describe('shot envelope', () => {
  it('fades in, holds, and fades out without a cut', () => {
    expect(shotEnvelope(0, 5.2, 0.6, 0.7)).toBe(0);
    expect(shotEnvelope(0.6, 5.2, 0.6, 0.7)).toBe(1);
    expect(shotEnvelope(3, 5.2, 0.6, 0.7)).toBe(1);
    expect(shotEnvelope(5.2, 5.2, 0.6, 0.7)).toBe(0);
  });

  it('never leaves the 0..1 range', () => {
    for (let t = 0; t <= 5.2; t += 0.1) {
      const value = shotEnvelope(t, 5.2, 0.6, 0.7);
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThanOrEqual(1);
    }
  });
});
