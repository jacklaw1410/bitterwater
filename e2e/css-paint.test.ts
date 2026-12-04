import { expect, test } from '@playwright/test';

test('CSS Paint page', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('gallery/css-paint');

  await page.evaluate(() => document.fonts.ready);

  await expect(page).toHaveTitle('Bitter Water - CSS Paint');
  await expect(page.getByRole('heading', { name: 'CSS Paint API' })).toBeVisible();

  await expect(page.getByRole('region', { name: 'Checkerboard' })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Punch hole' })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Circle' })).toBeVisible();

  for (const name of ['Checkerboard', 'Punch hole', 'Circle']) {
    const row = page.getByRole('group', { name });
    await expect(row).toBeVisible();
    expect(
      await row.evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(' ').length),
    ).toBe(3);
  }

  for (const label of ['1:1', '16:9', '2:3']) {
    await expect(page.getByText(label, { exact: true })).toBeVisible();
  }

  await expect(page).toHaveScreenshot('css-paint-page.png', {
    animations: 'disabled',
    fullPage: true,
    maxDiffPixelRatio: 0.01,
    timeout: 30_000,
  });
});

test('CSS Paint page in dark theme', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('gallery/css-paint');

  await page.evaluate(() => document.fonts.ready);

  // The server renders the light-theme toggle; the dark label appears once the client bundle has
  // applied the preferred colour scheme.
  await expect(page.getByRole('button', { name: 'Switch to light theme' })).toBeVisible();

  for (const label of ['1:1', '16:9', '2:3']) {
    await expect(page.getByText(label, { exact: true })).toBeVisible();
  }

  await expect(page).toHaveScreenshot('css-paint-page-dark.png', {
    animations: 'disabled',
    fullPage: true,
    maxDiffPixelRatio: 0.01,
    timeout: 30_000,
  });
});

test('CSS Paint page on mobile', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('gallery/css-paint');

  await page.evaluate(() => document.fonts.ready);

  for (const name of ['Checkerboard', 'Punch hole', 'Circle']) {
    const row = page.getByRole('group', { name });
    const metrics = await row.evaluate((el) => {
      const style = getComputedStyle(el);
      const first = el.firstElementChild?.getBoundingClientRect();
      return {
        clientWidth: el.clientWidth,
        scrollWidth: el.scrollWidth,
        snap: style.scrollSnapType,
        tileWidth: first?.width ?? 0,
        rowWidth: el.getBoundingClientRect().width,
      };
    });

    expect(metrics.scrollWidth).toBeGreaterThan(metrics.clientWidth);
    expect(metrics.snap).toBe('x mandatory');
    expect(metrics.tileWidth / metrics.rowWidth).toBeCloseTo(0.72, 1);
  }

  const pageOverflows = await page.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
  );
  expect(pageOverflows).toBe(false);

  for (const label of ['1:1', '16:9', '2:3']) {
    await expect(page.getByText(label, { exact: true })).toBeVisible();
  }

  await expect(page).toHaveScreenshot('css-paint-page-mobile.png', {
    animations: 'disabled',
    fullPage: true,
    maxDiffPixelRatio: 0.01,
    timeout: 30_000,
  });

  const checkerboard = page.getByRole('group', { name: 'Checkerboard' });
  await checkerboard.focus();
  expect(await checkerboard.evaluate((el) => el.scrollLeft)).toBe(0);
  await page.keyboard.press('ArrowRight');
  await expect.poll(async () => checkerboard.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0);
});

test('CSS Paint page on mobile in dark theme', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('gallery/css-paint');

  await page.evaluate(() => document.fonts.ready);

  await expect(page.getByRole('button', { name: 'Switch to light theme' })).toBeVisible();

  await expect(page).toHaveScreenshot('css-paint-page-mobile-dark.png', {
    animations: 'disabled',
    fullPage: true,
    maxDiffPixelRatio: 0.01,
    timeout: 30_000,
  });
});
