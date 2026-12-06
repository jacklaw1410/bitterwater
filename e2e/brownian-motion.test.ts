import { expect, test } from '@playwright/test';

test('Brownian Motion page', async ({ page }) => {
  await page.goto('gallery/brownian-motion');
  await page.waitForLoadState('networkidle');
  await expect(page).toHaveTitle('Bitter Water - Brownian Motion');

  // Check that main elements are present
  await expect(page.getByRole('heading', { name: 'Brownian Motion Visualizer' })).toBeVisible();
  const canvas = page.locator('canvas');
  await expect(canvas).toBeVisible();

  // Take initial screenshot
  await page.screenshot({ path: 'test-results/screenshots/bn-page.png', fullPage: true });

  // Test pause functionality: canvas should not change after a delay
  await page.getByRole('button', { name: 'Pause' }).click();
  await expect(page.getByRole('button', { name: 'Play' })).toBeVisible();

  const pausedCanvas1 = await canvas.screenshot({
    path: 'test-results/screenshots/bn-1-paused.png',
  });
  await page.waitForTimeout(500);
  const pausedCanvas2 = await canvas.screenshot({
    path: 'test-results/screenshots/bn-2-paused-still.png',
  });
  expect(pausedCanvas1).toEqual(pausedCanvas2);

  // Test changing particle count updates the canvas
  const particleSlider = page.getByLabel('Number of particles');
  await particleSlider.fill('200');
  await expect(particleSlider).toHaveValue('200');
  const pausedCanvas3 = await canvas.screenshot({
    path: 'test-results/screenshots/bn-3-particles-updated.png',
  });
  expect(pausedCanvas3).not.toEqual(pausedCanvas2);

  // Test changing width updates the canvas
  const widthSelect = page.getByLabel('Canvas width');
  await widthSelect.selectOption('600');
  const pausedCanvas4 = await canvas.screenshot({
    path: 'test-results/screenshots/bn-4-width-updated.png',
  });
  expect(pausedCanvas4).not.toEqual(pausedCanvas3);

  // Test changing height updates the canvas
  const heightSelect = page.getByLabel('Canvas height');
  await heightSelect.selectOption('400');
  const pausedCanvas5 = await canvas.screenshot({
    path: 'test-results/screenshots/bn-5-height-updated.png',
  });
  expect(pausedCanvas5).not.toEqual(pausedCanvas4);

  // Test play functionality: canvas should change
  await page.getByRole('button', { name: 'Play' }).click();
  await expect(page.getByRole('button', { name: 'Pause' })).toBeVisible();
  await page.waitForTimeout(500);
  expect(
    await canvas.screenshot({ path: 'test-results/screenshots/bn-6-replayed.png' }),
  ).not.toEqual(pausedCanvas5);

  // Test speed slider
  const speedSlider = page.getByLabel('Particle speed');
  await speedSlider.fill('5');
  await expect(speedSlider).toHaveValue('5');

  // Test statistics display
  const statsTable = page.getByRole('table', { name: 'Particle statistics' });
  await expect(statsTable).toBeVisible();

  const statCells = statsTable.locator('code');
  await expect(statCells).toHaveCount(5);
  await expect(statCells.nth(0)).toContainText(/^\d+\.\d{4}$/);
  await expect(statCells.nth(1)).toContainText(/^\d+\.\d{4}$/);
  await expect(statCells.nth(2)).toContainText(/^-?\d+\.\d{4}$/); // could be negative
  await expect(statCells.nth(3)).toContainText(/^-?\d+\.\d{4}$/); // could be negative
  await expect(statCells.nth(4)).toContainText(/^\d+\.\d{4}$/);

  // Test reset functionality
  await page.getByRole('button', { name: 'Reset' }).click();
  // After reset the particles should be reinitialized
  await expect(canvas).toBeVisible();

  // Take final screenshot after reset
  await page.waitForTimeout(300);
  await page.screenshot({ path: 'test-results/screenshots/bn-10-reset.png', fullPage: true });
});
