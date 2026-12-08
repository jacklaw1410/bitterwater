import { expect, test } from '@playwright/test';

const seekToEnd = async (page: import('@playwright/test').Page) => {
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
