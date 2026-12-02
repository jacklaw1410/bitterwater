import { expect, test } from '@playwright/test';

import { waitForAnimationEnd } from './utils';

const VIEWPORTS = {
  desktop: { width: 1280, height: 720 },
  tablet: { width: 640, height: 480 },
  mobile: { width: 375, height: 667 },
} as const;

test.describe('Cover Flow page', () => {
  for (const [name, size] of Object.entries(VIEWPORTS)) {
    test(`${name} viewport`, async ({ page }) => {
      await page.setViewportSize(size);
      await page.goto('cover-flow');

      await page.evaluate(() => document.fonts.ready);

      await expect(page).toHaveTitle('Bitter Water - Cover Flow');

      const heading = page.getByRole('heading', { name: 'Cover Flow' });
      await expect(heading).toBeVisible();

      const carousel = page.getByRole('list', { name: 'Cover flow of images' });
      await waitForAnimationEnd(carousel);
      await expect(carousel).toBeVisible();

      // The page centres Image 8 on mount. Wait for that scroll to settle so the
      // snapshot does not depend on how far the browser got before the screenshot.
      await carousel.evaluate(async (el) => {
        const card = el.querySelector('[aria-label="Image 8"]');
        if (!card) throw new Error('Image 8 card not found');

        const ended = new Promise<void>((resolve) => {
          const fallback = setTimeout(resolve, 2000);
          el.addEventListener(
            'scrollend',
            () => {
              clearTimeout(fallback);
              resolve();
            },
            { once: true },
          );
        });

        card.scrollIntoView({ behavior: 'instant', block: 'nearest', inline: 'center' });
        await ended;
      });

      const snapshotName = `cover-flow-${name}-initial.png`;
      await expect(page).toHaveScreenshot(snapshotName, {
        animations: 'allow',
        fullPage: true,
        maxDiffPixelRatio: 0.03,
      });

      // Scroll to a known card and let the page's own snapping finish. Native scroll is
      // compositor work, so wait for the real scrollend event instead of a test timer.
      await carousel.evaluate(async (el) => {
        const card = el.querySelector('[aria-label="Image 6"]');
        if (!card) throw new Error('Image 6 card not found');

        const ended = new Promise<void>((resolve) => {
          const fallback = setTimeout(resolve, 2000);
          el.addEventListener(
            'scrollend',
            () => {
              clearTimeout(fallback);
              resolve();
            },
            { once: true },
          );
        });

        card.scrollIntoView({ behavior: 'instant', block: 'nearest', inline: 'center' });
        await ended;
      });

      await expect(page).toHaveScreenshot(`cover-flow-${name}-scrolled.png`, {
        animations: 'allow',
        fullPage: true,
        maxDiffPixelRatio: 0.03,
      });
    });
  }
});
