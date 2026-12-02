import { expect, test } from '@playwright/test';
import type { Locator } from '@playwright/test';

import { waitForAnimationEnd } from './utils';

const VIEWPORTS = {
  desktop: { width: 1280, height: 720 },
  tablet: { width: 640, height: 480 },
  mobile: { width: 375, height: 667 },
} as const;

const centerCard = async (carousel: Locator, label: string) => {
  await carousel.evaluate(async (el, cardLabel) => {
    const card = el.querySelector<HTMLElement>(`[aria-label="${cardLabel}"]`);
    if (!card) throw new Error(`${cardLabel} card not found`);

    const offsetFromCenter = () => {
      const cardRect = card.getBoundingClientRect();
      const carouselRect = el.getBoundingClientRect();
      return cardRect.left + cardRect.width / 2 - (carouselRect.left + carouselRect.width / 2);
    };

    const settle = () =>
      new Promise<void>((resolve) => {
        let last = el.scrollLeft;
        let stableFrames = 0;
        let frames = 0;

        const tick = () => {
          frames += 1;
          if (Math.abs(el.scrollLeft - last) < 0.5) {
            stableFrames += 1;
          } else {
            stableFrames = 0;
            last = el.scrollLeft;
          }

          if (stableFrames >= 3 || frames > 120) {
            resolve();
          } else {
            requestAnimationFrame(tick);
          }
        };

        requestAnimationFrame(tick);
      });

    // Scroll snapping runs on the compositor and can land on a neighbour if the
    // carousel is still settling. Re-aim until the requested card is centred.
    for (let attempt = 0; attempt < 8; attempt += 1) {
      const offset = offsetFromCenter();
      if (Math.abs(offset) < 1) return;

      el.scrollBy({ left: offset, behavior: 'instant' });
      await settle();
    }

    if (Math.abs(offsetFromCenter()) >= 1) {
      throw new Error(`${cardLabel} did not centre`);
    }
  }, label);
};

test.describe('Cover Flow page', () => {
  for (const [name, size] of Object.entries(VIEWPORTS)) {
    test(`${name} viewport`, async ({ page }) => {
      await page.setViewportSize(size);
      await page.goto('gallery/cover-flow');

      await page.evaluate(() => document.fonts.ready);
      await page.evaluate(() =>
        Promise.all(Array.from(document.images, (image) => image.decode().catch(() => undefined))),
      );

      await expect(page).toHaveTitle('Bitter Water - Cover Flow');

      const heading = page.getByRole('heading', { name: 'Cover Flow' });
      await expect(heading).toBeVisible();

      const carousel = page.getByRole('list', { name: 'Cover flow of images' });
      await waitForAnimationEnd(carousel);
      await expect(carousel).toBeVisible();

      // The page centres Image 8 on mount.
      await centerCard(carousel, 'Image 8');

      const snapshotName = `cover-flow-${name}-initial.png`;
      await expect(page).toHaveScreenshot(snapshotName, {
        animations: 'allow',
        fullPage: true,
        maxDiffPixelRatio: 0.03,
      });

      await centerCard(carousel, 'Image 6');

      await expect(page).toHaveScreenshot(`cover-flow-${name}-scrolled.png`, {
        animations: 'allow',
        fullPage: true,
        maxDiffPixelRatio: 0.03,
      });
    });
  }
});
