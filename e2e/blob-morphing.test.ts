import { expect, test } from '@playwright/test';

import { pauseSVGAnimations } from './utils';

const PHONE_WIDTHS = [390, 320];
const PHONE_HEIGHT = 844;
const MIN_TOUCH_TARGET = 44;

test.describe('Blob Morphing page', () => {
  test('Animation sequences', async ({ page }) => {
    await page.goto('gallery/blob-morphing');
    await page.waitForLoadState('networkidle');

    await expect(page).toHaveTitle('Bitter Water - Blob Morphing');

    const blob = page.getByRole('img', { name: 'Animated blob morphing' });
    await pauseSVGAnimations(blob);
    await expect(blob).toBeVisible();

    const blobList = page.getByRole('list', { name: 'Blobs used in animation' });
    await expect(blobList).toBeVisible();
    await expect(blobList.getByRole('listitem')).toHaveCount(5);

    for (let ix = 1; ix <= 6; ix++) {
      await blob.evaluate(
        (svg, seconds) => {
          (svg as SVGSVGElement).setCurrentTime(seconds);
        },
        0.25 + (ix - 1) * 1,
      );

      const name = `blob-morphing-page-${ix}.png`;
      await expect(page).toHaveScreenshot(name, { fullPage: true, maxDiffPixelRatio: 0.01 });
    }
  });

  test('Playing and pausing animation', async ({ page }) => {
    await page.goto('gallery/blob-morphing');
    await page.waitForLoadState('networkidle');
    const blob = page.getByRole('img', { name: 'Animated blob morphing' });

    await expect(blob).toBeVisible();

    const playButton = page.getByRole('button', { name: 'Play' });
    const pauseButton = page.getByRole('button', { name: 'Pause' });

    await expect(playButton).not.toBeVisible();
    await expect(pauseButton).toBeEnabled();
    await expect(pauseButton).toBeVisible();

    await pauseButton.click();
    await page.waitForTimeout(100);

    const before = await blob.screenshot({
      path: 'test-results/screenshots/blob-morphing-before.png',
      animations: 'disabled',
    });

    await expect(playButton).toBeVisible();
    await expect(playButton).toBeEnabled();
    await expect(pauseButton).not.toBeVisible();

    await page.waitForTimeout(500);
    const afterPause = await blob.screenshot({
      path: 'test-results/screenshots/blob-morphing-after-pause.png',
      animations: 'disabled',
    });
    expect(afterPause).toEqual(before);

    await playButton.click();

    await expect(playButton).not.toBeVisible();
    await expect(pauseButton).toBeEnabled();
    await expect(pauseButton).toBeVisible();

    await page.waitForTimeout(500);
    const afterResume = await blob.screenshot({
      path: 'test-results/screenshots/blob-morphing-after-resume.png',
    });
    expect(afterResume).not.toEqual(afterPause);
  });

  test('Thumbnails stay on one row at phone widths', async ({ page }) => {
    await page.goto('gallery/blob-morphing');

    const sheet = page.getByRole('region', { name: 'Blob morphing specimen sheet' });
    const blobList = page.getByRole('list', { name: 'Blobs used in animation' });
    const items = blobList.getByRole('listitem');
    const buttons = page.getByRole('button', { name: /Jump to blob/ });

    await expect(items).toHaveCount(5);
    await expect(buttons).toHaveCount(5);

    for (const width of PHONE_WIDTHS) {
      await page.setViewportSize({ width, height: PHONE_HEIGHT });

      const itemBoxes = await items.evaluateAll((elements) =>
        elements.map((element) => ({ top: element.getBoundingClientRect().top })),
      );
      const firstTop = itemBoxes[0]!.top;
      for (const box of itemBoxes) {
        expect(box.top).toBeCloseTo(firstTop, 0);
      }

      const sheetBox = await sheet.boundingBox();
      expect(sheetBox).not.toBeNull();

      const specimenBox = await page.locator('.blob-specimen').boundingBox();
      expect(specimenBox).not.toBeNull();
      expect(specimenBox!.x).toBeGreaterThanOrEqual(sheetBox!.x);
      expect(specimenBox!.x + specimenBox!.width).toBeLessThanOrEqual(
        sheetBox!.x + sheetBox!.width,
      );

      for (const button of await buttons.all()) {
        const buttonBox = await button.boundingBox();
        expect(buttonBox).not.toBeNull();
        expect(buttonBox!.width).toBeGreaterThanOrEqual(MIN_TOUCH_TARGET);
        expect(buttonBox!.height).toBeGreaterThanOrEqual(MIN_TOUCH_TARGET);
        expect(buttonBox!.x).toBeGreaterThanOrEqual(sheetBox!.x);
        expect(buttonBox!.x + buttonBox!.width).toBeLessThanOrEqual(sheetBox!.x + sheetBox!.width);
      }

      const sheetOverflow = await sheet.evaluate((element) => ({
        scrollWidth: element.scrollWidth,
        clientWidth: element.clientWidth,
      }));
      const pageOverflow = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
      }));
      expect(sheetOverflow.scrollWidth).toBeLessThanOrEqual(sheetOverflow.clientWidth);
      expect(pageOverflow.scrollWidth).toBeLessThanOrEqual(pageOverflow.clientWidth);
    }
  });

  for (const colorScheme of ['light', 'dark'] as const) {
    test(`Mobile layout snapshot (${colorScheme})`, async ({ page }) => {
      await page.setViewportSize({ width: PHONE_WIDTHS[0], height: PHONE_HEIGHT });
      await page.emulateMedia({ colorScheme });
      await page.goto('gallery/blob-morphing');

      const blob = page.getByRole('img', { name: 'Animated blob morphing' });
      await pauseSVGAnimations(blob);
      await blob.evaluate((svg) => (svg as SVGSVGElement).setCurrentTime(0.25));

      await expect(page).toHaveScreenshot(`blob-morphing-mobile-${colorScheme}.png`, {
        fullPage: true,
      });
    });
  }

  test('Clicking snapshot button pauses animation and jumps to time', async ({ page }) => {
    await page.goto('gallery/blob-morphing');
    await page.waitForLoadState('networkidle');

    const blob = page.getByRole('img', { name: 'Animated blob morphing' });

    for (let ix = 1; ix <= 5; ix++) {
      const blobButton = page.getByRole('button', { name: `Jump to blob ${ix}` });
      await expect(blobButton).toBeVisible();
      await expect(blobButton).toBeEnabled();

      await blobButton.click();

      const currentTime = await blob.evaluate((svg) => {
        return (svg as SVGSVGElement).getCurrentTime();
      });

      expect(currentTime).toBeCloseTo(0.25 + (ix - 1) * 1, 1);
    }
  });
});
