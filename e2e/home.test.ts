import * as fs from 'fs';
import * as path from 'path';

import { expect, test } from '@playwright/test';
import type { Locator } from '@playwright/test';

const cardStyle = (card: Locator) =>
  card.evaluate((element) => {
    const style = getComputedStyle(element);
    return {
      translate: style.translate,
      rotate: style.rotate,
      boxShadow: style.boxShadow,
      background: style.backgroundColor,
    };
  });

const waitForTransition = (card: Locator) =>
  card.evaluate(async (element) => {
    await new Promise<void>((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
    );
    await Promise.all(element.getAnimations().map((animation) => animation.finished));
  });

test('Home gallery page', async ({ page }) => {
  await page.goto('./');

  await page.evaluate(() => document.fonts.ready);

  await expect(page).toHaveTitle('Bitter Water - Home');

  await expect(page.getByRole('heading', { name: 'Welcome to my digital garden' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Explore the Gallery' })).toBeVisible();

  const galleryPath = path.resolve(process.cwd(), 'src/routes/gallery');
  const featureCount = fs
    .readdirSync(galleryPath, { withFileTypes: true })
    .filter((dirent) => dirent.isDirectory())
    .filter((dirent) => fs.existsSync(path.join(galleryPath, dirent.name, 'meta.ts'))).length;

  const stationLinks = page.locator('.stations .station');
  await expect(stationLinks).toHaveCount(featureCount);
  for (const station of await stationLinks.all()) {
    await expect(station).toBeVisible();
  }

  await page.evaluate(() =>
    Promise.all(document.getAnimations().map((animation) => animation.finished)),
  );

  await expect(page).toHaveScreenshot('home-page.png', { fullPage: true });
});

test('home bundle excludes experiment code', () => {
  const html = fs.readFileSync(path.resolve(process.cwd(), 'build/index.html'), 'utf8');
  const scripts = [...html.matchAll(/href="\.\/(_app\/[^"]+\.js)"/g)].map((match) => match[1]);

  expect(scripts.length).toBeGreaterThan(0);

  const source = scripts
    .map((script) => fs.readFileSync(path.resolve(process.cwd(), 'build', script), 'utf8'))
    .join('\n');

  expect(source).not.toMatch(/opencv|paintWorklet|initializeEffects/);
});

test('home hydrates', async ({ page }) => {
  await page.goto('./');

  const html = page.locator('html');
  const initialTheme = await html.getAttribute('data-theme');
  const nextTheme = initialTheme === 'dark' ? 'light' : 'dark';
  const themeButton = page.getByRole('button', { name: /switch to .* theme/i });

  // Poll the click so it cannot be lost before the client bundle has hydrated.
  await expect
    .poll(
      async () => {
        if ((await html.getAttribute('data-theme')) !== nextTheme) {
          await themeButton.click();
        }

        return html.getAttribute('data-theme');
      },
      { timeout: 10_000 },
    )
    .toBe(nextTheme);

  const firstStation = page.locator('.stations .station').first();
  const stationHref = await firstStation.getAttribute('href');
  expect(stationHref).toMatch(/\/gallery\//);

  await firstStation.click();
  await expect(page).toHaveURL(new RegExp(`${stationHref}$`));
});

test('station cards share one hover and focus response', async ({ page }) => {
  await page.goto('./');

  const stations = page.locator('.stations .station');
  await expect(stations.nth(1)).toBeVisible();

  const rest = await cardStyle(stations.nth(1));

  await stations.nth(0).hover();
  await waitForTransition(stations.nth(0));
  const leftHover = await cardStyle(stations.nth(0));

  await stations.nth(1).hover();
  await waitForTransition(stations.nth(1));
  const rightHover = await cardStyle(stations.nth(1));

  expect(rightHover.translate).toBe(leftHover.translate);
  expect(rightHover.rotate).toBe(leftHover.rotate);
  expect(rightHover.boxShadow).toBe(leftHover.boxShadow);
  expect(rightHover.background).toBe(leftHover.background);

  expect(leftHover.translate).not.toBe(rest.translate);
  expect(leftHover.rotate).not.toBe(rest.rotate);
  expect(leftHover.boxShadow).not.toBe(rest.boxShadow);
  expect(leftHover.background).not.toBe(rest.background);

  await page.mouse.move(0, 0);
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());

  for (let press = 0; press < 30; press += 1) {
    await page.keyboard.press('Tab');
    if (await stations.nth(0).evaluate((element) => element === document.activeElement)) break;
  }

  await expect(stations.nth(0)).toBeFocused();
  await waitForTransition(stations.nth(0));
  const focused = await cardStyle(stations.nth(0));

  expect(focused.translate).toBe(leftHover.translate);
  expect(focused.rotate).toBe(leftHover.rotate);
  expect(focused.boxShadow).toBe(leftHover.boxShadow);
  expect(focused.background).toBe(leftHover.background);
});

test('station cards keep a visible state without motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./');

  const station = page.locator('.stations .station').first();
  const rest = await cardStyle(station);

  await station.hover();
  await waitForTransition(station);
  const hovered = await cardStyle(station);

  expect(hovered.translate).toBe(rest.translate);
  expect(hovered.rotate).toBe(rest.rotate);
  expect(hovered.boxShadow).not.toBe(rest.boxShadow);
  expect(hovered.background).not.toBe(rest.background);
});

test('Home gallery page on mobile', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('./');

  await page.evaluate(() => document.fonts.ready);

  await expect(page).toHaveTitle('Bitter Water - Home');
  await expect(page.getByRole('heading', { name: 'Welcome to my digital garden' })).toBeVisible();

  await page.evaluate(() =>
    Promise.all(document.getAnimations().map((animation) => animation.finished)),
  );

  await expect(page).toHaveScreenshot('home-page-mobile.png', { fullPage: true });
});
