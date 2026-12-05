import { describe, expect, it } from 'vite-plus/test';

import {
  defaultStreamConfig,
  revealDelayMs,
  streamEases,
  streamSpinePath,
  streamStyle,
  streamVariants,
  type StreamEase,
} from './stream-config.ts';

describe('stream entry config', () => {
  it('gives every variation its own settings', () => {
    const variants = Object.values(streamVariants);

    expect(new Set(variants.map((variant) => variant.variant)).size).toBe(6);
    expect(new Set(variants.map((variant) => variant.duration)).size).toBe(6);
    expect(new Set(variants.map((variant) => variant.headEntry)).size).toBe(3);
    expect(new Set(variants.map((variant) => variant.reveal)).size).toBeGreaterThanOrEqual(4);
    expect(variants.every((variant) => typeof variant.bead === 'boolean')).toBe(true);
  });

  it('builds a smooth spine from amplitude and turns', () => {
    const path = streamSpinePath({ ...defaultStreamConfig, curveAmplitude: 15, curveTurns: 3 });

    expect(path).toBe(
      'M50 0C50 83.33 65 166.67 65 250C65 333.33 35 416.67 35 500C35 583.33 65 666.67 65 750C65 833.33 50 916.67 50 1000',
    );
  });

  it('holds content until the crest reaches it', () => {
    for (const ease of Object.keys(streamEases) as StreamEase[]) {
      const config = { ...defaultStreamConfig, ease };
      let previous = -1;

      for (const progress of [0, 0.25, 0.5, 0.75, 1]) {
        const delay = revealDelayMs(config, progress);

        expect(delay).toBeGreaterThanOrEqual(previous);
        previous = delay;
      }
    }
  });

  it('scales reveal timing with the pour', () => {
    const quick = revealDelayMs({ ...defaultStreamConfig, duration: 900 }, 0.5);
    const slow = revealDelayMs({ ...defaultStreamConfig, duration: 1800 }, 0.5);

    expect(quick).toBeGreaterThan(0);
    expect(slow).toBeGreaterThan(quick);
  });

  it('publishes timing and drawing values as CSS variables', () => {
    const style = streamStyle({ ...defaultStreamConfig, duration: 1234, delay: 56, blur: 3 });

    expect(style).toContain('--intro-duration: 1234ms');
    expect(style).toContain('--intro-delay: 56ms');
    expect(style).toContain('--stream-ink-width: 3px');
    expect(style).toContain('--reveal-travel: 12px');
    expect(style).toContain('--reveal-blur: 3px');
  });

  it('publishes a custom easing curve', () => {
    const style = streamStyle({
      ...defaultStreamConfig,
      ease: 'custom',
      easeCurve: { x1: 0.5, y1: 0.25, x2: 0.4, y2: 1.2 },
    });

    expect(style).toContain('--intro-ease: cubic-bezier(0.5, 0.25, 0.4, 1.2)');
  });
});
