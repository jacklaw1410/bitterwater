import type { Page } from '@playwright/test';

import { waitForAnimationEnd } from '../utils';
import type { VisualCase } from './fixture';

const pauseClock = async (page: Page) => {
  const now = await page.evaluate(() => Date.now());
  await page.clock.pauseAt(new Date(Math.ceil((now + 5_000) / 1_000) * 1_000));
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
    ready: async (page) => {
      await pauseClock(page);
      await page.getByRole('button', { name: 'Play' }).click();
      await page.clock.runFor(1_000);
      await page.getByRole('button', { name: 'Pause' }).click();
      await page.clock.resume();
    },
  },
  {
    name: 'brownian-motion',
    route: 'gallery/brownian-motion',
    preset: 'deterministic',
    ready: async (page) => {
      await pauseClock(page);
      await page.getByRole('button', { name: 'Pause' }).click();
      const particles = page.getByLabel('Number of particles');
      await particles.fill('0');
      await particles.fill('100');
      await page.getByRole('button', { name: 'Play' }).click();
      await page.clock.runFor(1_000);
      await page.getByRole('button', { name: 'Pause' }).click();
      await page.clock.resume();
    },
  },
  {
    name: 'cover-flow',
    route: 'gallery/cover-flow',
    preset: 'animated',
    ready: async (page) => {
      await waitForAnimationEnd(page.getByRole('list', { name: 'Cover flow of images' }));
    },
  },
  {
    name: 'blob-morphing',
    route: 'gallery/blob-morphing',
    ready: async (page) => {
      await page.getByRole('img', { name: 'Animated blob morphing' }).evaluate((svg) => {
        const element = svg as SVGSVGElement;
        element.pauseAnimations();
        element.setCurrentTime(1.5);
      });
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
