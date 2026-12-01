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
      await page.clock.install();

      await page.setViewportSize(size);
      await page.goto('gallery/cover-flow');

      await page.evaluate(() => document.fonts.ready);

      await expect(page).toHaveTitle('Bitter Water - Cover Flow');

      const heading = page.getByRole('heading', { name: 'Cover Flow' });
      await expect(heading).toBeVisible();

      const carousel = page.getByRole('list', { name: 'Cover flow of images' });
      await waitForAnimationEnd(carousel);
      await expect(carousel).toBeVisible();

      const snapshotName = `cover-flow-${name}-initial.png`;
      await expect(page).toHaveScreenshot(snapshotName, {
        animations: 'allow',
        fullPage: true,
        maxDiffPixelRatio: 0.03,
      });

      // Disable snapping and set an exact scroll offset: a centered offset that lands on a
      // half pixel can snap to either neighbouring card from one run to the next.
      await carousel.evaluate((el) => {
        el.style.scrollSnapType = 'none';
      });
      await page.getByLabel('Image 6').evaluate((card) => {
        const list = card.parentElement;
        if (list) list.scrollLeft = card.offsetLeft - (list.clientWidth - card.clientWidth) / 2;
      });
      await page.waitForTimeout(100);

      await expect(page).toHaveScreenshot(`cover-flow-${name}-scrolled.png`, {
        animations: 'allow',
        fullPage: true,
        maxDiffPixelRatio: 0.03,
      });
    });
  }
});
