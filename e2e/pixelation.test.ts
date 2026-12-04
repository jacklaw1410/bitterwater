import path from 'path';

import { expect, test } from '@playwright/test';

const TIMEOUT = 30_000;

test.setTimeout(90_000);

test('Pixelation page', async ({ page }) => {
  await page.goto('gallery/pixelation');

  await page.evaluate(() => document.fonts.ready);

  await expect(page).toHaveTitle('Bitter Water - Pixelation');
  await expect(page.getByRole('heading', { name: 'Pixelation' })).toBeVisible();

  await expect(
    page.getByText('Transform any image into pixel art, no matter the resolution.'),
  ).toBeVisible();

  await page.getByText('Processing image...').waitFor({ state: 'hidden', timeout: TIMEOUT });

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

  await page.getByText('Processing image...').waitFor({ state: 'hidden', timeout: TIMEOUT });

  await expect(page.getByText('Uploaded: slime.png')).toBeVisible({ timeout: TIMEOUT });

  await expect(page).toHaveScreenshot('pixelation-page-uploaded.png', {
    fullPage: true,
    maxDiffPixelRatio: 0.01,
    timeout: 30_000,
  });

  await expect(resetButton).toBeEnabled();
  await resetButton.click();

  await page.getByText('Processing image...').waitFor({ state: 'hidden', timeout: TIMEOUT });

  await expect(page.getByText('Sample image - try uploading')).toBeVisible({ timeout: TIMEOUT });

  await expect(page).toHaveScreenshot('pixelation-page-reset.png', {
    fullPage: true,
    maxDiffPixelRatio: 0.01,
    timeout: 30_000,
  });

  const rail = page.getByRole('navigation', { name: 'Pixelation stages' });
  await expect(rail.getByRole('link')).toHaveCount(4);

  await page.evaluate(() => window.scrollTo(0, 1000));
  await expect
    .poll(() => rail.evaluate((element) => Math.round(element.getBoundingClientRect().top)))
    .toBe(0);

  await rail.getByRole('link', { name: 'Result', exact: true }).click();
  await expect(rail.getByRole('link', { name: 'Result', exact: true })).toHaveAttribute(
    'aria-current',
    'location',
  );

  const heading = page.getByRole('heading', { name: 'Result Stage' });
  const [headingBox, railBox] = await Promise.all([heading.boundingBox(), rail.boundingBox()]);
  expect(headingBox!.y).toBeGreaterThanOrEqual(railBox!.y + railBox!.height);
});

test('Pixelation dark theme', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('gallery/pixelation');
  await page.evaluate(() => document.fonts.ready);
  await page.getByText('Processing image...').waitFor({ state: 'hidden', timeout: TIMEOUT });

  await expect(page).toHaveScreenshot('pixelation-page-dark.png', {
    fullPage: true,
    maxDiffPixelRatio: 0.01,
    timeout: 30_000,
  });
});

test('Pixelation mobile layout', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('gallery/pixelation');
  await page.evaluate(() => document.fonts.ready);
  await page.getByText('Processing image...').waitFor({ state: 'hidden', timeout: TIMEOUT });

  const rail = page.getByRole('navigation', { name: 'Pixelation stages' });
  await expect(rail).toBeVisible();

  const pageMetrics = await page.evaluate(() => ({
    height: document.documentElement.scrollHeight,
    width: document.documentElement.scrollWidth,
    viewportWidth: document.documentElement.clientWidth,
  }));
  const railMetrics = await rail.evaluate((element) => ({
    width: element.clientWidth,
    scrollWidth: element.scrollWidth,
  }));
  const [preprocessed, edges] = await Promise.all([
    page.getByLabel('Preprocessed Phase').boundingBox(),
    page.getByLabel('Edges Phase').boundingBox(),
  ]);
  const linkBox = await rail.getByRole('link').first().boundingBox();

  expect(pageMetrics.height).toBeLessThanOrEqual(2400);
  expect(pageMetrics.width).toBeLessThanOrEqual(pageMetrics.viewportWidth);
  expect(Math.round(preprocessed!.y)).toBe(Math.round(edges!.y));
  expect(preprocessed!.x).toBeLessThan(edges!.x);
  expect(linkBox!.height).toBeGreaterThanOrEqual(44);
  expect(railMetrics.scrollWidth).toBeGreaterThan(railMetrics.width);

  await expect(page).toHaveScreenshot('pixelation-page-mobile.png', {
    fullPage: true,
    maxDiffPixelRatio: 0.01,
    timeout: 30_000,
  });

  await page.setViewportSize({ width: 320, height: 800 });

  const narrow = await page.evaluate(() => ({
    width: document.documentElement.scrollWidth,
    viewportWidth: document.documentElement.clientWidth,
  }));
  const narrowRail = await rail.evaluate((element) => ({
    width: element.clientWidth,
    scrollWidth: element.scrollWidth,
  }));

  expect(narrow.width).toBeLessThanOrEqual(narrow.viewportWidth);
  expect(narrowRail.scrollWidth).toBeGreaterThan(narrowRail.width);
});
