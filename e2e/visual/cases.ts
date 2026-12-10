import { expect } from '@playwright/test';

import { freezeSVGAt, waitForElementAnimations } from '../utils';
import type { VisualCase } from './runner';

/** Every visual page state, captured once per project mode. */
export const cases: readonly VisualCase[] = [
  {
    name: 'home-page',
    route: './',
    preset: 'animated',
  },
  {
    name: 'css-paint',
    route: 'gallery/css-paint',
    ready: async (page) => {
      for (const name of ['Checkerboard', 'Punch hole', 'Circle']) {
        await page.getByRole('region', { name }).waitFor();
      }
    },
  },
  {
    name: 'pi-estimation',
    route: 'gallery/pi-estimation',
    preset: 'deterministic',
    ready: async (page, runFor) => {
      await page.getByRole('button', { name: 'Play' }).click();
      await runFor(1_000);
      await page.getByRole('button', { name: 'Pause' }).click();
    },
  },
  {
    name: 'brownian-motion',
    route: 'gallery/brownian-motion',
    preset: 'deterministic',
    ready: async (page, runFor) => {
      await page.getByRole('button', { name: 'Pause' }).click();
      const particles = page.getByLabel('Number of particles');
      await particles.fill('0');
      await particles.fill('100');
      await page.getByRole('button', { name: 'Play' }).click();
      await runFor(1_000);
      await page.getByRole('button', { name: 'Pause' }).click();
    },
  },
  {
    name: 'cover-flow',
    route: 'gallery/cover-flow',
    preset: 'animated',
    ready: async (page) => {
      await waitForElementAnimations(page.getByRole('list', { name: 'Cover flow of images' }));
    },
  },
  {
    name: 'blob-morphing',
    route: 'gallery/blob-morphing',
    ready: async (page) => {
      await freezeSVGAt(page.getByRole('img', { name: 'Animated blob morphing' }), 1.5);
    },
  },
  {
    name: 'copybook',
    route: 'gallery/copybook',
    // The fake clock drives requestAnimationFrame, which advances playback time; the ink itself
    // is a stroke-dashoffset style set from that time, not an SVG/CSS animation timeline.
    preset: 'deterministic',
    ready: async (page, runFor) => {
      await page.getByRole('button', { name: 'Play the writing' }).click();
      await runFor(7_000);
      await page.getByRole('button', { name: 'Pause the writing' }).click();
    },
  },
  {
    name: 'pixelation',
    route: 'gallery/pixelation',
    preset: 'expensive',
    ready: async (page) => {
      await expect(
        page.getByRole('status', { name: 'Pixelation status', includeHidden: true }),
      ).toHaveAttribute('data-state', 'idle', { timeout: 30_000 });
    },
  },
];
