import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';

import { compareScreenshots, waitForAnimations } from './utils';

// The card state is already settled, so a plain screenshot must not rewind its animations.
const settleScreenshot = (target: Locator) => target.screenshot();

// Entrance delay (180 ms plus a per-card offset) can start an animation after the first frame.
const settleAnimations = (page: Page) => waitForAnimations(page, { quietMs: 700 });

test('home gallery navigates and station cards respond equally', async ({ page }) => {
  await page.goto('./');
  await page.evaluate(() => document.fonts.ready);
  // Smooth scrolling makes screenshots race the viewport; instant scrolling in tests.
  await page.addStyleTag({ content: 'html { scroll-behavior: auto !important; }' });

  await expect(page).toHaveTitle('Bitter Water - Home');
  await expect(page.getByRole('heading', { name: 'Welcome to my digital garden' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Explore the Gallery' })).toBeVisible();
  await settleAnimations(page);

  const region = page.getByRole('region', { name: 'Experiments downstream' });
  const stations = region.getByRole('link');
  const slots = region.getByRole('listitem');
  await expect(stations.first()).toBeVisible();
  expect(await stations.count()).toBeGreaterThan(1);

  const box = async (target: Locator) => {
    const bounds = await target.boundingBox();
    if (!bounds) throw new Error('Station element has no layout box');

    return { ...bounds, bottom: bounds.y + bounds.height };
  };

  const left = stations.nth(0);
  const leftSlot = slots.nth(0);
  const right = stations.nth(1);
  const rightSlot = slots.nth(1);

  const leftSurface = left.locator('.station-surface');
  const leftTape = left.locator('.tape');
  // Keep the card fully in view so hovering cannot scroll the page between measurements.
  await left.scrollIntoViewIfNeeded();
  await settleAnimations(page);
  const leftRestSurface = await box(leftSurface);
  const leftRestTape = await box(leftTape);

  // The slot does not move, so the card peeling inside it is visible in these screenshots.
  const leftRest = await settleScreenshot(leftSlot);
  await left.hover();
  await settleAnimations(page);
  const leftHoverSurface = await box(leftSurface);
  const leftHoverTape = await box(leftTape);
  const leftHoverTransform = await leftSurface.evaluate(
    (element) => getComputedStyle(element).transform,
  );
  const leftHoverCard = await settleScreenshot(left);
  const leftHover = await settleScreenshot(leftSlot);
  const leftCompare = await compareScreenshots(page, leftRest, leftHover);

  await page.mouse.move(0, 0);
  await settleAnimations(page);
  const rightRest = await settleScreenshot(rightSlot);
  await right.hover();
  await settleAnimations(page);
  const rightHover = await settleScreenshot(rightSlot);
  const rightCompare = await compareScreenshots(page, rightRest, rightHover);

  // Both cards visibly change, but the taped edge stays planted: the card peels from the top
  // rather than translating as a whole. The one-pixel tolerance comes from measuring a rotated
  // card's antialiased pixels, so equal behaviour is not hidden by sampling noise.
  expect(leftCompare.diffRatio).toBeGreaterThan(0.001);
  expect(rightCompare.diffRatio).toBeGreaterThan(0.001);
  expect(Math.abs(leftCompare.offset.y)).toBeLessThanOrEqual(1);
  expect(Math.abs(rightCompare.offset.y)).toBeLessThanOrEqual(1);
  expect(Math.abs(leftCompare.offset.y - rightCompare.offset.y)).toBeLessThanOrEqual(1);

  // Hinge geometry: the top edge is fixed, the free edge opens toward the viewer, and the tape
  // does not move with the paper.
  expect(leftHoverTransform).toContain('matrix3d');
  expect(Math.abs(leftHoverSurface.y - leftRestSurface.y)).toBeLessThanOrEqual(1);
  expect(leftHoverSurface.bottom).toBeGreaterThan(leftRestSurface.bottom);
  expect(Math.abs(leftHoverTape.y - leftRestTape.y)).toBeLessThanOrEqual(0.5);
  expect(Math.abs(leftHoverTape.x - leftRestTape.x)).toBeLessThanOrEqual(0.5);

  // Keyboard focus must render the same card state as hover.
  await page.mouse.move(0, 0);
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());

  for (let press = 0; press < 30; press += 1) {
    await page.keyboard.press('Tab');
    if (await left.evaluate((element) => element === document.activeElement)) break;
  }

  await expect(left).toBeFocused();
  await settleAnimations(page);
  const leftFocus = await settleScreenshot(left);
  const focusCompare = await compareScreenshots(page, leftFocus, leftHoverCard);
  // Antialiasing at the clipped edge can differ by a few pixels; the rendered card must match.
  expect(focusCompare.diffRatio).toBeLessThan(0.002);
  expect(focusCompare.offset).toEqual({ x: 0, y: 0 });

  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect(page).toHaveScreenshot('home-page.png', { fullPage: true, animations: 'disabled' });

  const stationHref = await left.getAttribute('href');
  expect(stationHref).toMatch(/\/gallery\//);
  await left.click();
  await expect(page).toHaveURL(new RegExp(`${stationHref}$`));
});

test('dark theme looks right and toggles', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('./');
  await page.evaluate(() => document.fonts.ready);

  // The server renders the light-theme toggle; the dark label appears once the client bundle has
  // applied the preferred colour scheme. Waiting for it proves the page is interactive.
  const toggle = page.getByRole('button', { name: 'Switch to light theme' });
  await expect(toggle).toBeVisible();

  await expect(page).toHaveScreenshot('home-page-dark.png', {
    fullPage: true,
    animations: 'disabled',
  });
  const dark = await page.screenshot({ fullPage: true, animations: 'disabled' });

  await toggle.click();
  await expect(page.getByRole('button', { name: 'Switch to dark theme' })).toBeVisible();

  const light = await page.screenshot({ fullPage: true, animations: 'disabled' });
  expect(light.equals(dark)).toBe(false);
});

test('station cards keep a visible state without motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./');
  await page.evaluate(() => document.fonts.ready);

  const region = page.getByRole('region', { name: 'Experiments downstream' });
  const station = region.getByRole('link').first();
  const slot = region.getByRole('listitem').first();
  await expect(station).toBeVisible();
  await settleAnimations(page);

  const rest = await settleScreenshot(slot);
  await station.hover();
  await settleAnimations(page);
  const hover = await settleScreenshot(slot);
  const compare = await compareScreenshots(page, rest, hover);

  // No movement or tilt change, but the card still shows its raised, inked state.
  expect(compare.offset).toEqual({ x: 0, y: 0 });
  expect(compare.diffRatio).toBeGreaterThan(0.001);
});

test('Home gallery page on mobile', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('./');
  await page.evaluate(() => document.fonts.ready);

  await expect(page).toHaveTitle('Bitter Water - Home');
  await expect(page.getByRole('heading', { name: 'Welcome to my digital garden' })).toBeVisible();

  await expect(page).toHaveScreenshot('home-page-mobile.png', {
    fullPage: true,
    animations: 'disabled',
  });

  await page.getByRole('button', { name: 'Switch to dark theme' }).click();
  await expect(page.getByRole('button', { name: 'Switch to light theme' })).toBeVisible();

  await expect(page).toHaveScreenshot('home-page-mobile-dark.png', {
    fullPage: true,
    animations: 'disabled',
  });
});
