import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';

import { compareScreenshots, waitForPageAnimations, waitForFonts } from './utils';

// The card state is already settled, so a plain screenshot must not rewind its animations.
const settleScreenshot = (target: Locator) => target.screenshot();

// Entrance delay (180 ms plus a per-card offset) can start an animation after the first frame.
const settleAnimations = (page: Page) => waitForPageAnimations(page, { quietMs: 700 });

// locator.hover() re-scrolls a tilted card that crosses the viewport edge, moving the hinge.
const hoverCentre = async (page: Page, target: Locator) => {
  const bounds = await target.boundingBox();
  if (!bounds) throw new Error('Station element has no layout box');
  await page.mouse.move(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2);
};

// Centre the slot once so element screenshots cannot scroll between the two frames.
const centreInView = async (target: Locator) =>
  target.evaluate((element) => element.scrollIntoView({ block: 'center', behavior: 'instant' }));

test('home gallery navigates and station cards respond equally', async ({ page }) => {
  // Tall enough that both stations fit without element screenshots auto-scrolling at max scroll.
  await page.setViewportSize({ width: 1280, height: 1200 });
  await page.goto('./');
  await waitForFonts(page);
  // Smooth scrolling makes screenshots race the viewport; instant scrolling in tests.
  await page.addStyleTag({ content: 'html { scroll-behavior: auto !important; }' });

  await expect(page).toHaveTitle('Bitter Water - Home');
  await expect(page.getByRole('heading', { name: 'Welcome to my digital garden' })).toBeVisible();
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
  // Element screenshots scroll their target into view, so take the resting frame before
  // measuring. Otherwise a scroll between rest and hover looks like a moving hinge.
  await centreInView(leftSlot);
  await settleAnimations(page);
  const leftRest = await settleScreenshot(leftSlot);
  await settleAnimations(page);
  const leftRestSurface = await box(leftSurface);
  const leftRestTape = await box(leftTape);

  // The slot does not move, so the card peeling inside it is visible in these screenshots.
  await hoverCentre(page, left);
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
  await centreInView(rightSlot);
  await settleAnimations(page);
  const rightRest = await settleScreenshot(rightSlot);
  await hoverCentre(page, right);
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

  const stationHref = await left.getAttribute('href');
  expect(stationHref).toMatch(/\/gallery\//);
  await left.click();
  await expect(page).toHaveURL(new RegExp(`${stationHref}$`));
});

test('home gallery lists the Copybook stage card', async ({ page }) => {
  await page.goto('./');
  await waitForFonts(page);

  const card = page.getByRole('link', { name: /Copybook/ });
  await expect(card).toBeVisible();
  await expect(card).toHaveAttribute('href', /\/gallery\/copybook$/);
  await expect(card.getByRole('heading', { name: 'Copybook' })).toBeVisible();
  await expect(card.getByText('Curved paper and careful ink')).toBeVisible();

  const thumbnail = card.getByRole('img', { name: 'Copybook preview' });
  await expect(thumbnail).toBeVisible();
  await expect
    .poll(() => thumbnail.evaluate((image: HTMLImageElement) => image.naturalWidth > 0))
    .toBe(true);
});

test('station cards keep a visible state without motion', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 1200 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./');
  await waitForFonts(page);

  const region = page.getByRole('region', { name: 'Experiments downstream' });
  const station = region.getByRole('link').first();
  const slot = region.getByRole('listitem').first();
  await expect(station).toBeVisible();
  await settleAnimations(page);

  await centreInView(slot);
  const relativeBox = async () => {
    const slotBox = await slot.boundingBox();
    const stationBox = await station.boundingBox();
    if (!slotBox || !stationBox) throw new Error('Station has no layout box');

    return {
      top: stationBox.y - slotBox.y,
      bottom: stationBox.y + stationBox.height - slotBox.y - slotBox.height,
    };
  };
  const restBox = await relativeBox();
  const surface = station.locator('.station-surface');
  const isFlat = (element: Element) => {
    const transform = getComputedStyle(element).transform;

    return transform === 'none' || transform === 'matrix(1, 0, 0, 1, 0, 0)';
  };
  expect(await surface.evaluate(isFlat)).toBe(true);
  const rest = await settleScreenshot(slot);
  await hoverCentre(page, station);
  await settleAnimations(page);

  // No movement or tilt change, but the card still shows its raised, inked state.
  expect(await relativeBox()).toEqual(restBox);
  expect(await surface.evaluate(isFlat)).toBe(true);

  const hover = await settleScreenshot(slot);
  expect((await compareScreenshots(page, rest, hover)).diffRatio).toBeGreaterThan(0.001);
});

test('gallery redirects home', async ({ page }) => {
  await page.goto('gallery');

  await expect(page).toHaveURL(/(|\/bitterwater)\/$/);
  await expect(page).toHaveTitle('Bitter Water - Home');
});
