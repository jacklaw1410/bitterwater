import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';

import { compareScreenshots, waitForAnimations } from './utils';

// The card state is already settled, so a plain screenshot must not rewind its animations.
const settleScreenshot = (target: Locator) => target.screenshot();

// Entrance delay (180 ms plus a per-card offset) can start an animation after the first frame.
const settleAnimations = (page: Page) => waitForAnimations(page, { quietMs: 700 });

const gotoHome = async (page: Page) => {
  await page.goto('./');
  await page.evaluate(() => document.fonts.ready);
  await settleAnimations(page);
};

test('home gallery navigates and station cards respond equally', async ({ page }) => {
  await gotoHome(page);
  // Smooth scrolling makes screenshots race the viewport; instant scrolling in tests.
  await page.addStyleTag({ content: 'html { scroll-behavior: auto !important; }' });

  await expect(page).toHaveTitle('Bitter Water - Home');
  await expect(page.getByRole('heading', { name: 'Welcome to my digital garden' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Explore the Gallery' })).toBeVisible();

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
  await gotoHome(page);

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
  await gotoHome(page);

  const region = page.getByRole('region', { name: 'Experiments downstream' });
  const station = region.getByRole('link').first();
  const slot = region.getByRole('listitem').first();
  await expect(station).toBeVisible();

  const rest = await settleScreenshot(slot);
  await station.hover();
  await settleAnimations(page);
  const hover = await settleScreenshot(slot);
  const compare = await compareScreenshots(page, rest, hover);

  // No movement or tilt change, but the card still shows its raised, inked state.
  expect(compare.offset).toEqual({ x: 0, y: 0 });
  expect(compare.diffRatio).toBeGreaterThan(0.001);
});

test('home hero stacks the gallery call to action under the copy', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await gotoHome(page);

  const heading = page.getByRole('heading', { name: 'Welcome to my digital garden' });
  const lead = page
    .getByRole('paragraph')
    .filter({ hasText: 'This is my playful corner of the web' });
  const cta = page.getByRole('link', { name: 'Explore the Gallery' });

  await expect(cta).toBeVisible();

  const [headingBox, leadBox, ctaBox] = await Promise.all([
    heading.boundingBox(),
    lead.boundingBox(),
    cta.boundingBox(),
  ]);

  expect(headingBox).not.toBeNull();
  expect(leadBox).not.toBeNull();
  expect(ctaBox).not.toBeNull();
  if (!headingBox || !leadBox || !ctaBox) throw new Error('Hero boxes are missing');

  expect(ctaBox.y).toBeGreaterThanOrEqual(leadBox.y + leadBox.height);
  // Keep the CTA in the copy block rather than drifting into the next section.
  expect(ctaBox.y - (leadBox.y + leadBox.height)).toBeLessThanOrEqual(48);
  // The CTA aligns with the headline, not the far edge of a two-column hero.
  expect(Math.abs(ctaBox.x - headingBox.x)).toBeLessThanOrEqual(8);
});

test('home stations interleave on desktop without same-side or stream collisions', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 1100 });
  await gotoHome(page);

  const region = page.getByRole('region', { name: 'Experiments downstream' });
  const cards = region.getByRole('link');
  const cardBoxes = await cards.evaluateAll((elements) =>
    elements.map((element) => {
      const box = element.getBoundingClientRect();
      return { top: box.top, bottom: box.bottom, left: box.left, right: box.right };
    }),
  );
  const regionBox = await region.boundingBox();

  expect(cardBoxes.length).toBeGreaterThan(2);
  expect(regionBox).not.toBeNull();
  if (!regionBox) throw new Error('Downstream region box is missing');

  const centerX = regionBox.x + regionBox.width / 2;
  // The stream is 9rem wide and centred on the downstream column.
  const rootFontSize = await page.evaluate(() =>
    parseFloat(getComputedStyle(document.documentElement).fontSize),
  );
  const streamHalfWidth = 4.5 * rootFontSize;

  for (let index = 1; index < cardBoxes.length; index += 1) {
    expect(cardBoxes[index]!.top).toBeLessThan(cardBoxes[index - 1]!.bottom);
  }

  for (let index = 2; index < cardBoxes.length; index += 1) {
    expect(cardBoxes[index]!.top).toBeGreaterThanOrEqual(cardBoxes[index - 2]!.bottom);
  }

  for (const card of cardBoxes) {
    const clearance = card.right <= centerX ? centerX - card.right : card.left - centerX;
    expect(clearance).toBeGreaterThanOrEqual(streamHalfWidth);
  }
});

test('home stations stay compact with the full copy on mobile', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await gotoHome(page);

  const region = page.getByRole('region', { name: 'Experiments downstream' });
  const cards = region.getByRole('link');
  const count = await cards.count();

  expect(count).toBeGreaterThan(1);

  for (let index = 0; index < count; index += 1) {
    const card = cards.nth(index);
    const thumb = card.getByRole('img');
    const title = card.getByRole('heading');
    const description = card.getByRole('paragraph');

    const [cardBox, thumbBox, titleBox, descriptionBox] = await Promise.all([
      card.boundingBox(),
      thumb.boundingBox(),
      title.boundingBox(),
      description.boundingBox(),
    ]);
    const thumbSize = await thumb.evaluate((element) => ({
      width: parseFloat(getComputedStyle(element).width),
      height: parseFloat(getComputedStyle(element).height),
    }));

    expect(cardBox).not.toBeNull();
    expect(thumbBox).not.toBeNull();
    expect(titleBox).not.toBeNull();
    expect(descriptionBox).not.toBeNull();
    if (!cardBox || !thumbBox || !titleBox || !descriptionBox) {
      throw new Error('Station card boxes are missing');
    }

    expect(cardBox.height).toBeLessThanOrEqual(150);
    // The spec pins the mobile thumbnail at exactly 5rem (80px at root size).
    expect(thumbSize.width).toBeCloseTo(80, 0);
    expect(thumbSize.height).toBeCloseTo(80, 0);
    expect(titleBox.x).toBeLessThan(thumbBox.x);
    expect(descriptionBox.x).toBeLessThan(thumbBox.x);

    const clamp = await description.evaluate(
      (element) => getComputedStyle(element).webkitLineClamp,
    );
    const clipped = await description.evaluate(
      (element) => element.scrollHeight - element.clientHeight,
    );

    expect(clamp).toBe('none');
    expect(clipped).toBeLessThanOrEqual(1);
  }
});

test('home layout has no horizontal scroll and keeps targets at least 44px', async ({ page }) => {
  for (const width of [320, 390, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await gotoHome(page);

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    const undersized = await page.evaluate(() =>
      [...document.querySelectorAll<HTMLElement>('main a, main button')]
        .filter((element) => {
          const style = getComputedStyle(element);
          const box = element.getBoundingClientRect();
          const visible =
            style.visibility !== 'hidden' && style.display !== 'none' && box.width > 0;
          return visible && (box.width < 44 || box.height < 44);
        })
        .map((element) => element.textContent?.trim() ?? element.tagName),
    );

    expect(overflow, `horizontal overflow at ${width}px`).toBeLessThanOrEqual(0);
    expect(undersized, `undersized targets at ${width}px`).toEqual([]);
  }
});

test('Home gallery page on mobile', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await gotoHome(page);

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
