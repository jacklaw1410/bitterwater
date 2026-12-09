import path from 'path';

import { expect, test, type Page } from '@playwright/test';

const TIMEOUT = 30_000;

test.setTimeout(90_000);

const loadingOverlay = (page: Page) =>
  page.getByRole('status', { name: 'Pixelation status', includeHidden: true });
const waitForPixelationIdle = (page: Page) =>
  expect(loadingOverlay(page)).toHaveAttribute('data-state', 'idle', { timeout: TIMEOUT });

test('Pixelation page', async ({ page }) => {
  await page.goto('gallery/pixelation');

  await page.evaluate(() => document.fonts.ready);

  await expect(page).toHaveTitle('Bitter Water - Pixelation');
  await expect(page.getByRole('heading', { name: 'Pixelation' })).toBeVisible();

  await expect(
    page.getByText('Transform any image into pixel art, no matter the resolution.'),
  ).toBeVisible();

  await waitForPixelationIdle(page);

  await expect(page.getByText('Sample image - try uploading')).toBeVisible();

  const uploadButton = page.getByRole('button', { name: 'Upload' });
  const resetButton = page.getByRole('button', { name: 'Reset' });
  await expect(uploadButton).toBeVisible();
  await expect(uploadButton).toBeEnabled();
  await expect(resetButton).toBeVisible();
  await expect(resetButton).toBeDisabled();

  await expect(page.getByRole('region', { name: 'Input Stage' })).toBeVisible();
  await expect(page.getByRole('img', { name: 'Original input' })).toBeVisible();

  await expect(page.getByRole('region', { name: 'Edge Detection Stage' })).toBeVisible();
  await expect(page.getByLabel('Preprocessed Phase')).toBeVisible();
  await expect(page.getByLabel('Edges Phase')).toBeVisible();
  await expect(page.getByLabel('Closed Phase')).toBeVisible();

  await expect(page.getByRole('region', { name: 'Mesh Analysis Stage' })).toBeVisible();
  await expect(page.getByLabel('Mesh Applied Phase')).toBeVisible();
  await expect(page.getByLabel('Homogeneous Mesh Phase')).toBeVisible();

  await expect(page.getByRole('region', { name: 'Result Stage' })).toBeVisible();
  await expect(page.getByLabel('Downsampled Phase')).toBeVisible();
  await expect(page.getByLabel('Upscaled Phase')).toBeVisible();

  await expect(page).toHaveScreenshot('pixelation-page-processed.png', {
    fullPage: true,
    maxDiffPixelRatio: 0.01,
    timeout: 30_000,
  });

  const fileChooserPromise = page.waitForEvent('filechooser');
  await uploadButton.click();
  const fileChooser = await fileChooserPromise;
  await fileChooser.setFiles(path.join(process.cwd(), 'static/pixelation/slime.png'));

  await expect(page.getByText('Uploaded: slime.png')).toBeVisible({ timeout: TIMEOUT });

  await waitForPixelationIdle(page);

  await expect(page).toHaveScreenshot('pixelation-page-uploaded.png', {
    fullPage: true,
    maxDiffPixelRatio: 0.01,
    timeout: 30_000,
  });

  await expect(resetButton).toBeEnabled();
  await resetButton.click();

  await expect(page.getByText('Sample image - try uploading')).toBeVisible({ timeout: TIMEOUT });
  await waitForPixelationIdle(page);

  await expect(page).toHaveScreenshot('pixelation-page-reset.png', {
    fullPage: true,
    maxDiffPixelRatio: 0.01,
    timeout: 30_000,
  });
});

test('Pixelation separates engine preparation from image processing', async ({ page }) => {
  // Delay the huge engine chunk so the module state stays observable. The chunk
  // name is hashed in production builds, so identify it by size instead of path.
  await page.route('**/*', async (route) => {
    const request = route.request();
    const isScript =
      request.resourceType() === 'script' || /\.(js|ts|svelte)(\?|$)/.test(request.url());
    if (!isScript) {
      await route.continue();
      return;
    }
    const response = await route.fetch();
    const body = await response.body();
    if (body.length > 1_000_000) {
      await new Promise((resolve) => setTimeout(resolve, 1_500));
    }
    await route.fulfill({ response });
  });

  // Hold each frame so the short image-processing state stays observable.
  await page.addInitScript(() => {
    const raf = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (callback) => window.setTimeout(() => raf(callback), 400);

    const recordHundred = () => {
      const status = document.querySelector('[aria-label="Pixelation status"]');
      if (status?.getAttribute('data-state') === 'module' && status.textContent?.includes('100%')) {
        (window as Window & { __pixelation100?: boolean }).__pixelation100 = true;
      }
    };
    new MutationObserver(recordHundred).observe(document, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
      attributeFilter: ['data-state'],
    });
  });

  await page.goto('gallery/pixelation', { waitUntil: 'commit' });

  const overlay = loadingOverlay(page);
  await expect(overlay).toHaveAttribute('data-state', 'module');
  await expect(overlay).toHaveText(/Preparing engine\.\.\.\s*\d+%/);

  await expect(overlay).toHaveAttribute('data-state', 'image', { timeout: TIMEOUT });
  await expect(overlay).toHaveText('Pixelating image...');

  await waitForPixelationIdle(page);

  expect(
    await page.evaluate(() => (window as Window & { __pixelation100?: boolean }).__pixelation100),
  ).toBe(true);
});

test('Pixelation mobile layout', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('gallery/pixelation');
  await page.evaluate(() => document.fonts.ready);
  await waitForPixelationIdle(page);

  const pageMetrics = await page.evaluate(() => ({
    height: document.documentElement.scrollHeight,
    width: document.documentElement.scrollWidth,
    viewportWidth: document.documentElement.clientWidth,
  }));
  const [preprocessed, edges] = await Promise.all([
    page.getByLabel('Preprocessed Phase').boundingBox(),
    page.getByLabel('Edges Phase').boundingBox(),
  ]);

  expect(pageMetrics.height).toBeLessThanOrEqual(2400);
  expect(pageMetrics.width).toBeLessThanOrEqual(pageMetrics.viewportWidth);
  expect(Math.round(preprocessed!.y)).toBe(Math.round(edges!.y));
  expect(preprocessed!.x).toBeLessThan(edges!.x);

  await page.setViewportSize({ width: 320, height: 800 });

  const narrow = await page.evaluate(() => ({
    width: document.documentElement.scrollWidth,
    viewportWidth: document.documentElement.clientWidth,
  }));

  expect(narrow.width).toBeLessThanOrEqual(narrow.viewportWidth);
});
