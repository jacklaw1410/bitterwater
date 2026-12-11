import { expect, test } from '@playwright/test';
import type { Locator } from '@playwright/test';

/**
 * Frame identity from the canvas backing store, not screenshots: headless compositor surfaces can
 * lag a repaint, pixels cannot.
 */
const framePixels = (canvas: Locator): Promise<string> =>
  canvas.evaluate((element) => (element as HTMLCanvasElement).toDataURL());

test('calligram plays, pauses, and rebuilds at a new grain', async ({ page }) => {
  await page.goto('gallery/calligram');
  await page.waitForLoadState('networkidle');
  await expect(page).toHaveTitle(/Down the Rabbit-Hole/);
  await expect(page.getByRole('heading', { name: 'Down the Rabbit-Hole' })).toBeVisible();

  const canvas = page.locator('canvas');
  await expect(canvas).toBeVisible();
  await expect
    .poll(() => canvas.evaluate((element) => (element as HTMLCanvasElement).width), {
      timeout: 15000,
    })
    .toBeGreaterThan(0);

  // The animation is actually moving.
  const playingA = await framePixels(canvas);
  await page.waitForTimeout(600);
  expect(await framePixels(canvas)).not.toBe(playingA);

  // Pause freezes the frame exactly.
  await page.getByRole('button', { name: 'Pause' }).click();
  await expect(page.getByRole('button', { name: 'Play' })).toBeVisible();
  await page.waitForTimeout(250);
  const pausedA = await framePixels(canvas);
  await page.waitForTimeout(500);
  expect(await framePixels(canvas)).toBe(pausedA);

  // Grain rebuilds the engraving, even while paused.
  const grain = page.getByLabel('Contour grain');
  await grain.fill('1.5');
  await expect(grain).toHaveValue('1.5');
  await expect
    .poll(async () => (await framePixels(canvas)) !== pausedA, {
      timeout: 20000,
      intervals: [500],
    })
    .toBe(true);

  // Play resumes motion.
  await page.getByRole('button', { name: 'Play' }).click();
  await expect(page.getByRole('button', { name: 'Pause' })).toBeVisible();
  const resumed = await framePixels(canvas);
  await page.waitForTimeout(600);
  expect(await framePixels(canvas)).not.toBe(resumed);
});

test('calligram holds a still frame under reduced motion', async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: 'reduce' });
  const page = await context.newPage();
  await page.goto('gallery/calligram');
  await page.waitForLoadState('networkidle');

  const canvas = page.locator('canvas');
  await expect(canvas).toBeVisible();
  await expect
    .poll(() => canvas.evaluate((element) => (element as HTMLCanvasElement).width), {
      timeout: 15000,
    })
    .toBeGreaterThan(0);

  await page.waitForTimeout(400);
  const first = await framePixels(canvas);
  await page.waitForTimeout(700);
  expect(await framePixels(canvas)).toBe(first);
  await context.close();
});
