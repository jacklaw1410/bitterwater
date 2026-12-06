import { expect, test } from '@playwright/test';
import type { Locator } from '@playwright/test';

import { waitForElementAnimations, waitForImages } from './utils';

const VIEWPORTS = {
  desktop: { width: 1440, height: 900 },
  tablet: { width: 640, height: 480 },
  mobile: { width: 390, height: 844 },
} as const;

/**
 * Freeze or resume the scroll-driven cover transforms. Document-timeline entrances are left alone,
 * so pausing does not leave the page mid-fade.
 */
const setScrollAnimationState = (carousel: Locator, paused: boolean) =>
  carousel.evaluate((el, shouldPause) => {
    for (const animation of document.getAnimations()) {
      if (animation.timeline?.constructor.name !== 'ViewTimeline') continue;
      if (shouldPause) {
        animation.pause();
      } else {
        animation.play();
      }
    }
  }, paused);

/** Wait until the page's own mount effect has centred the middle card. */
const waitForMountCentring = (carousel: Locator) =>
  carousel.evaluate(
    (el) =>
      new Promise<void>((resolve) => {
        const list = el as HTMLElement;
        const child = list.children[Math.floor(list.children.length / 2) - 1] as
          | HTMLElement
          | undefined;
        const target = child
          ? child.offsetLeft - list.offsetLeft - (list.clientWidth - child.offsetWidth) / 2
          : (list.scrollWidth - list.clientWidth) / 2;

        const start = performance.now();

        const tick = () => {
          if (Math.abs(list.scrollLeft - target) < 1) {
            resolve();
          } else if (performance.now() - start > 5000) {
            resolve();
          } else {
            requestAnimationFrame(tick);
          }
        };

        requestAnimationFrame(tick);
      }),
  );

const centerCard = async (carousel: Locator, label: string) => {
  for (let attempt = 0; attempt < 3; attempt += 1) {
    await setScrollAnimationState(carousel, false);
    await carousel.evaluate(
      () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve())),
    );

    const centred = await carousel.evaluate(async (el, cardLabel) => {
      const list = el as HTMLElement;
      const card = list.querySelector<HTMLElement>(`[aria-label="${cardLabel}"]`);
      if (!card) throw new Error(`${cardLabel} card not found`);

      const target = card.offsetLeft - list.offsetLeft - (list.clientWidth - card.offsetWidth) / 2;
      list.scrollLeft = target;

      // Give the scroll timeline a frame to apply the new progress, then wait until the offset and
      // the transformed card position stop changing.
      await new Promise<void>((resolve) => setTimeout(resolve, 200));

      await new Promise<void>((resolve) => {
        let lastLeft = card.getBoundingClientRect().left;
        let stableFrames = 0;
        let frames = 0;

        const tick = () => {
          frames += 1;
          const left = card.getBoundingClientRect().left;
          if (Math.abs(left - lastLeft) < 0.1 && Math.abs(list.scrollLeft - target) < 1) {
            stableFrames += 1;
          } else {
            stableFrames = 0;
            lastLeft = left;
          }

          if (stableFrames >= 3 || frames > 90) {
            resolve();
          } else {
            requestAnimationFrame(tick);
          }
        };

        requestAnimationFrame(tick);
      });

      const cardRect = card.getBoundingClientRect();
      const carouselRect = el.getBoundingClientRect();
      const offset =
        cardRect.left + cardRect.width / 2 - (carouselRect.left + carouselRect.width / 2);

      return Math.abs(el.scrollLeft - target) < 1 && Math.abs(offset) < 2;
    }, label);

    await setScrollAnimationState(carousel, true);
    if (centred) return;
  }

  throw new Error(`${label} did not centre`);
};

test.describe('Cover Flow page', () => {
  for (const [name, size] of Object.entries(VIEWPORTS)) {
    test(`${name} viewport`, async ({ page }) => {
      await page.setViewportSize(size);
      await page.goto('gallery/cover-flow');

      // Compositor scroll snapping can settle after the screenshot frame. The comparison turns it
      // off and sets an exact scroll offset; the 3D effect still comes from the view timeline.
      await page.addStyleTag({ content: '.carousell { scroll-snap-type: none !important; }' });

      await page.evaluate(() => document.fonts.ready);
      await waitForImages(page);

      await expect(page).toHaveTitle('Bitter Water - Cover Flow');

      const heading = page.getByRole('heading', { name: 'Cover Flow' });
      await expect(heading).toBeVisible();

      const carousel = page.getByRole('list', { name: 'Cover flow of images' });
      await waitForMountCentring(carousel);
      await waitForElementAnimations(carousel);
      await expect(carousel).toBeVisible();

      await expect(page.getByRole('banner')).toBeVisible();
      expect(await page.evaluate(() => window.scrollY)).toBe(0);
      await expect(page.getByText('16 covers', { exact: true })).toBeVisible();

      const progress = page.getByRole('progressbar', { name: 'Cover flow scroll position' });
      const initialProgress = Number(await progress.getAttribute('aria-valuenow'));

      // The page centres Image 8 on mount.
      await centerCard(carousel, 'Image 8');

      const snapshotName = `cover-flow-${name}-initial.png`;
      await expect(page).toHaveScreenshot(snapshotName, {
        animations: 'allow',
        fullPage: true,
        maxDiffPixelRatio: 0.03,
      });

      await centerCard(carousel, 'Image 6');
      await expect
        .poll(async () => Number(await progress.getAttribute('aria-valuenow')))
        .toBeLessThan(initialProgress);

      await expect(page).toHaveScreenshot(`cover-flow-${name}-scrolled.png`, {
        animations: 'allow',
        fullPage: true,
        maxDiffPixelRatio: 0.03,
      });
    });

    test(`${name} viewport snaps the edge covers flush`, async ({ page }) => {
      await page.setViewportSize(size);
      await page.goto('gallery/cover-flow');

      const carousel = page.getByRole('list', { name: 'Cover flow of images' });
      await waitForMountCentring(carousel);
      await waitForElementAnimations(carousel);

      for (const edge of ['start', 'end'] as const) {
        await carousel.evaluate((el, edge) => {
          el.scrollLeft = edge === 'start' ? 0 : el.scrollWidth;
        }, edge);

        await expect
          .poll(
            () =>
              carousel.evaluate((el, edge) => {
                const slides = el.querySelectorAll<HTMLElement>('.slide');
                const slide = edge === 'start' ? slides[0] : slides[slides.length - 1];
                const slideRect = slide.getBoundingClientRect();
                const carouselRect = el.getBoundingClientRect();
                const offset = Math.abs(
                  slideRect.left + slideRect.width / 2 - (carouselRect.left + el.clientWidth / 2),
                );
                const card = slide.querySelector<HTMLElement>('.card');

                return (
                  card !== null &&
                  offset < 2 &&
                  getComputedStyle(card).transform.startsWith('matrix(1.4,')
                );
              }, edge),
            { timeout: 5000 },
          )
          .toBe(true);
      }
    });
  }

  test('does not scroll horizontally at 320px', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await page.goto('gallery/cover-flow');

    const carousel = page.getByRole('list', { name: 'Cover flow of images' });
    await waitForMountCentring(carousel);

    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
      ),
    ).toBe(true);
  });
});
