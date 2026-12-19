import { expect } from '@playwright/test';

import { freezeSVGAt, waitForElementAnimations } from '../utils';
import { test } from './runner';
import type { VisualCase } from './runner';

/** Every visual page state, captured once per project mode. */
export const cases: readonly VisualCase[] = [
  {
    name: 'home-page',
    route: './',
    preset: 'animated',
  },
  {
    name: 'blog-page',
    route: 'blog',
    preset: 'animated',
    ready: async (page) => {
      if ((await page.getByRole('button', { name: 'Switch section' }).count()) === 0) {
        test.skip(true, 'Blog disabled: no published posts');
      }
      await expect(page.getByRole('heading', { name: 'Blog', exact: true })).toBeVisible();
      await expect(page.getByRole('heading', { level: 2 }).first()).toBeVisible();
    },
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
      await page.getByRole('button', { name: 'Pause' }).click();
      await page.getByRole('button', { name: 'Reset' }).click();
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
    preset: 'deterministic',
    ready: async (page, runFor) => {
      const transport = page.getByRole('group', { name: 'Writing playback' });
      if ((await transport.getAttribute('data-state')) === 'playing') {
        await page.getByRole('button', { name: 'Pause the writing' }).click();
      }
      const scrubber = page.getByLabel('Seek through the writing');
      await scrubber.evaluate((input) => {
        const range = input as HTMLInputElement;
        range.value = '0';
        range.dispatchEvent(new Event('input', { bubbles: true }));
        range.dispatchEvent(new Event('change', { bubbles: true }));
      });
      const label =
        (await transport.getAttribute('data-state')) === 'ended'
          ? 'Replay the writing'
          : 'Play the writing';
      await page.getByRole('button', { name: label }).click();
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
  {
    // Static Workers 404 page. Local harnesses cannot reproduce Workers
    // not_found_handling rewriting, so this navigates to the file directly;
    // it asserts rendering only, never a 404 status.
    name: '404-page',
    route: '404.html',
    ready: async (page) => {
      await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
      await expect(page.getByRole('link', { name: 'Back home' })).toBeVisible();
    },
  },
];
