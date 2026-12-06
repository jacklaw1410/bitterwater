import { expect, test } from '@playwright/test';

test('Pi Estimation page', async ({ page }) => {
  await page.goto('gallery/pi-estimation');
  // Wait for client hydration so the first play click is handled.
  await page.waitForLoadState('networkidle');

  await expect(page).toHaveTitle('Bitter Water - π Estimation');

  await expect(page.getByRole('heading', { name: 'π Estimation' })).toBeVisible();

  await expect(page.getByTestId('darts-fraction')).toHaveText('0 / 0');
  await expect(page.getByTestId('darts-share')).toHaveText('—');
  await expect(page.getByTestId('pi-estimate')).toHaveText('—');
  await expect(page.getByText('No darts thrown yet.')).toBeVisible();

  await page.getByRole('button', { name: 'Play' }).click();

  await page.waitForTimeout(1000);
  await page.screenshot({
    path: 'test-results/screenshots/pi-estimation-page.png',
    fullPage: true,
  });

  await page.getByRole('button', { name: 'Pause' }).click();

  const totalDartsText = await page.getByTestId('darts-total').textContent();
  expect(totalDartsText).not.toBeNull();
  const totalDarts = parseInt(totalDartsText ?? '', 10);
  expect(totalDarts).not.toBeNaN();
  expect(totalDarts).toBeGreaterThan(0);

  const piEstimationText = await page.getByTestId('pi-estimate').textContent();
  expect(piEstimationText).not.toBeNull();
  const piEstimation = parseFloat(piEstimationText ?? '');
  expect(piEstimation).toBeGreaterThan(0);

  await page.getByRole('button', { name: 'Reset' }).click();

  await expect(page.getByTestId('darts-fraction')).toHaveText('0 / 0');
  await expect(page.getByTestId('darts-share')).toHaveText('—');
  await expect(page.getByTestId('pi-estimate')).toHaveText('—');
});
