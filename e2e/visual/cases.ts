import type { Page } from '@playwright/test';

import { freezeSVGAt, waitForAnimationEnd } from '../utils';
import type { VisualCase } from './fixture';

const withPausedClock = async (page: Page, run: () => Promise<void>) => {
  const now = await page.evaluate(() => Date.now());
  await page.clock.pauseAt(new Date(Math.ceil((now + 5_000) / 1_000) * 1_000));
  try {
    await run();
  } finally {
    await page.clock.resume();
  }
};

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
    ready: (page) =>
      withPausedClock(page, async () => {
        await page.getByRole('button', { name: 'Play' }).click();
        await page.clock.runFor(1_000);
        await page.getByRole('button', { name: 'Pause' }).click();
      }),
  },
  {
    name: 'brownian-motion',
    route: 'gallery/brownian-motion',
    preset: 'deterministic',
    ready: (page) =>
      withPausedClock(page, async () => {
        await page.getByRole('button', { name: 'Pause' }).click();
        const particles = page.getByLabel('Number of particles');
        await particles.fill('0');
        await particles.fill('100');
        await page.getByRole('button', { name: 'Play' }).click();
        await page.clock.runFor(1_000);
        await page.getByRole('button', { name: 'Pause' }).click();
      }),
  },
  {
    name: 'cover-flow',
    route: 'gallery/cover-flow',
    preset: 'animated',
    animations: 'allow',
    ready: async (page) => {
      await waitForAnimationEnd(page.getByRole('list', { name: 'Cover flow of images' }));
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
    name: 'pixelation',
    route: 'gallery/pixelation',
    preset: 'expensive',
    ready: async (page) => {
      await page.getByText('Processing image...').waitFor({ state: 'hidden', timeout: 30_000 });
    },
  },
];
