import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

const seekToEnd = async (page: Page) => {
  const scrubber = page.getByLabel('Seek through the writing');
  await scrubber.evaluate((element) => {
    const input = element as HTMLInputElement;
    input.value = input.max;
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
  });
};

test.describe('Copybook page', () => {
  test('plays, pauses and scrubs the writing', async ({ page }) => {
    await page.goto('gallery/copybook');
    await page.waitForLoadState('networkidle');

    await expect(page).toHaveTitle('Bitter Water - Copybook');

    const scrubber = page.getByLabel('Seek through the writing');
    await expect(scrubber).toHaveValue('0');

    await page.getByRole('button', { name: 'Play the writing' }).click();
    await expect(page.getByRole('button', { name: 'Pause the writing' })).toBeVisible();

    await page.waitForTimeout(600);
    const moved = Number(await scrubber.inputValue());
    expect(moved).toBeGreaterThan(0);

    await page.getByRole('button', { name: 'Pause the writing' }).click();
    const paused = await scrubber.inputValue();
    await page.waitForTimeout(400);
    await expect(scrubber).toHaveValue(paused);

    await seekToEnd(page);
    await page.getByRole('button', { name: 'Replay the writing' }).click();
    await expect(page.getByRole('button', { name: 'Pause the writing' })).toBeVisible();

    const restarted = Number(await scrubber.inputValue());
    expect(restarted).toBeLessThan(moved);
  });

  test('follows the writing across pages on a narrow screen', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('gallery/copybook');
    await page.waitForLoadState('networkidle');

    const tent = page.locator('.tent');
    const metrics = await tent.evaluate((element) => ({
      client: element.clientWidth,
      scroll: element.scrollWidth,
    }));
    expect(metrics.scroll).toBeGreaterThanOrEqual(metrics.client * 1.9);

    const pageWidth = await page
      .locator('.page')
      .first()
      .evaluate((element) => element.clientWidth);
    expect(pageWidth).toBeCloseTo(metrics.client, 0);
    await expect(page.locator('.pager')).toHaveCount(0);

    await seekToEnd(page);
    await expect.poll(() => tent.evaluate((element) => element.scrollLeft)).toBeGreaterThan(0);
  });

  test('shows the finished spread when motion is reduced', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('gallery/copybook');
    await page.waitForLoadState('networkidle');

    const scrubber = page.getByLabel('Seek through the writing');
    const max = await scrubber.getAttribute('max');
    await expect(scrubber).toHaveValue(max!);
    const replay = page.getByRole('button', { name: 'Replay the writing' });
    await expect(replay).toBeVisible();

    await replay.click();
    await expect(scrubber).toHaveValue(max!);
    await expect(page.getByRole('button', { name: 'Pause the writing' })).toHaveCount(0);
  });
});
