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

  const left = stations.nth(0);
  const leftSlot = slots.nth(0);
  const right = stations.nth(1);
  const rightSlot = slots.nth(1);

  // The slot does not move, so the card lifting inside it is visible in these screenshots.
  const leftRest = await settleScreenshot(leftSlot);
  await left.hover();
  await settleAnimations(page);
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

  // Both cards visibly change and move up. The one-pixel tolerance comes from measuring a
  // rotated card's antialiased pixels, so equal behaviour is not hidden by sampling noise.
  expect(leftCompare.diffRatio).toBeGreaterThan(0.001);
  expect(rightCompare.diffRatio).toBeGreaterThan(0.001);
  expect(leftCompare.offset.y).toBeLessThan(0);
  expect(rightCompare.offset.y).toBeLessThan(0);
  expect(Math.abs(leftCompare.offset.y - rightCompare.offset.y)).toBeLessThanOrEqual(1);
  expect(Math.abs(leftCompare.offset.x)).toBeLessThanOrEqual(1);
  expect(Math.abs(rightCompare.offset.x)).toBeLessThanOrEqual(1);
  const devicePixelRatio = await page.evaluate(() => window.devicePixelRatio);
  const leftLift = Math.abs(leftCompare.offset.y) / devicePixelRatio;
  const rightLift = Math.abs(rightCompare.offset.y) / devicePixelRatio;
  expect(leftLift).toBeGreaterThan(1);
  expect(leftLift).toBeLessThan(5);
  expect(rightLift).toBeGreaterThan(1);
  expect(rightLift).toBeLessThan(5);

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

test('station connectors meet the stream at every breakpoint', async ({ page }) => {
  const breakpoints = [
    { width: 1280, height: 900 },
    { width: 900, height: 900 },
    { width: 390, height: 844 },
    { width: 320, height: 700 },
  ];

  for (const breakpoint of breakpoints) {
    await page.setViewportSize(breakpoint);
    await page.goto('./');
    await page.evaluate(() => document.fonts.ready);
    await settleAnimations(page);

    const connectors = await page.evaluate(() => {
      const flow = document.querySelector<SVGSVGElement>('.stream-flow');
      const ink = document.querySelector<SVGPathElement>('.stream-ink');
      const wash = document.querySelector<SVGPathElement>('.stream-wash');
      if (!flow || !ink || !wash) throw new Error('Stream is missing');

      const flowBox = flow.getBoundingClientRect();
      const washWidth = parseFloat(getComputedStyle(wash).strokeWidth);
      const length = ink.getTotalLength();
      const samples = Array.from({ length: 2001 }, (_, index) =>
        ink.getPointAtLength((length * index) / 2000),
      );

      return [...document.querySelectorAll<HTMLAnchorElement>('#stations a.station')].map(
        (station) => {
          const box = station.getBoundingClientRect();
          const after = getComputedStyle(station, '::after');
          const right = parseFloat(after.right);
          const left = parseFloat(after.left);
          const tipX = right < 0 ? box.right + Math.abs(right) : box.left - Math.abs(left);
          const pathY = ((box.top + box.height / 2 - flowBox.top) / flowBox.height) * 1000;
          let nearest = samples[0] ?? { x: 50, y: 0 };

          for (const sample of samples) {
            if (Math.abs(sample.y - pathY) < Math.abs(nearest.y - pathY)) nearest = sample;
          }

          return {
            label: station.getAttribute('aria-labelledby') ?? station.href,
            gap: tipX - (flowBox.left + (nearest.x / 100) * flowBox.width),
            washWidth,
          };
        },
      );
    });

    for (const connector of connectors) {
      expect(
        Math.abs(connector.gap),
        `${connector.label} misses the stream at ${breakpoint.width}px`,
      ).toBeLessThanOrEqual(connector.washWidth / 2);
    }
  }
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
