import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';

const centre = (box: { x: number; y: number; width: number; height: number } | null) => {
  if (!box) throw new Error('Element has no bounding box');

  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
};

// The card state is already settled, so a plain screenshot must not rewind its animations.
const settleScreenshot = (target: Locator) => target.screenshot();

/** Centre in page coordinates, so scrolling never looks like movement. */
const documentCentre = async (page: Page, target: Locator) => {
  const box = await target.boundingBox();
  const scrollY = await page.evaluate(() => window.scrollY);

  return { ...centre(box), y: centre(box).y + scrollY };
};

/** Hover without Playwright's automatic scrolling, which would move the viewport. */
const hoverInPlace = async (page: Page, target: Locator) => {
  const box = await target.boundingBox();

  if (!box) throw new Error('Element has no bounding box');

  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
};

/** Wait for finite entrance and hover animations, including ones hydration starts late. */
const waitForAnimations = (page: Page) =>
  page.evaluate(async () => {
    const quietForMs = 700;
    let quietSince = performance.now();

    for (let round = 0; round < 120; round += 1) {
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));

      const running = document.getAnimations().filter((animation) => {
        const timing = animation.effect?.getComputedTiming();

        return (
          timing?.iterations !== Infinity &&
          (animation.playState === 'running' || animation.playState === 'pending')
        );
      });

      if (running.length > 0) {
        quietSince = performance.now();
        await Promise.all(running.map((animation) => animation.finished.catch(() => undefined)));
        continue;
      }

      if (performance.now() - quietSince >= quietForMs) return;
    }
  });

/** Wait for entrance and hover animations to finish before measuring the layout. */
const waitForStableBox = async (target: Locator) => {
  let previous = await target.boundingBox();

  for (let attempt = 0; attempt < 40; attempt += 1) {
    await new Promise((resolve) => setTimeout(resolve, 50));

    const next = await target.boundingBox();

    if (
      previous &&
      next &&
      Math.abs(previous.x - next.x) < 0.1 &&
      Math.abs(previous.y - next.y) < 0.1 &&
      Math.abs(previous.width - next.width) < 0.1 &&
      Math.abs(previous.height - next.height) < 0.1
    ) {
      return;
    }

    previous = next;
  }

  throw new Error('Element layout did not stabilise');
};

/** Fraction of pixels that differ between two screenshots, decoded in the browser. */
const pixelDiffRatio = (page: Page, first: Buffer, second: Buffer) =>
  page.evaluate(
    async ({ a, b }) => {
      const load = (url: string) =>
        new Promise<ImageData>((resolve, reject) => {
          const image = new Image();
          image.onload = () => {
            const canvas = document.createElement('canvas');
            canvas.width = image.width;
            canvas.height = image.height;
            const context = canvas.getContext('2d');

            if (!context) {
              reject(new Error('2D canvas is unavailable'));
              return;
            }

            context.drawImage(image, 0, 0);
            resolve(context.getImageData(0, 0, image.width, image.height));
          };
          image.onerror = () => reject(new Error('Could not decode a screenshot'));
          image.src = url;
        });

      const [left, right] = await Promise.all([load(a), load(b)]);

      if (left.width !== right.width || left.height !== right.height) return 1;

      let different = 0;
      for (let index = 0; index < left.data.length; index += 4) {
        if (
          left.data[index] !== right.data[index] ||
          left.data[index + 1] !== right.data[index + 1] ||
          left.data[index + 2] !== right.data[index + 2] ||
          left.data[index + 3] !== right.data[index + 3]
        ) {
          different += 1;
        }
      }

      return different / (left.width * left.height);
    },
    {
      a: `data:image/png;base64,${first.toString('base64')}`,
      b: `data:image/png;base64,${second.toString('base64')}`,
    },
  );

test('home gallery navigates and station cards respond equally', async ({ page }) => {
  await page.goto('./');
  await page.evaluate(() => document.fonts.ready);
  // Smooth scrolling makes layout measurements race the viewport; instant scrolling in tests.
  await page.addStyleTag({ content: 'html { scroll-behavior: auto !important; }' });

  await expect(page).toHaveTitle('Bitter Water - Home');
  await expect(page.getByRole('heading', { name: 'Welcome to my digital garden' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Explore the Gallery' })).toBeVisible();
  await waitForAnimations(page);

  const stations = page.getByRole('region', { name: 'Experiments downstream' }).getByRole('link');
  await expect(stations.first()).toBeVisible();
  expect(await stations.count()).toBeGreaterThan(1);

  const left = stations.nth(0);
  const right = stations.nth(1);

  await left.scrollIntoViewIfNeeded();
  await waitForStableBox(left);
  const leftRest = await settleScreenshot(left);
  const leftRestCentre = await documentCentre(page, left);
  await hoverInPlace(page, left);
  await waitForAnimations(page);
  await waitForStableBox(left);
  const leftHover = await settleScreenshot(left);
  const leftHoverCentre = await documentCentre(page, left);

  await right.scrollIntoViewIfNeeded();
  await waitForStableBox(right);
  const rightRest = await settleScreenshot(right);
  const rightRestCentre = await documentCentre(page, right);
  await hoverInPlace(page, right);
  await waitForAnimations(page);
  await waitForStableBox(right);
  const rightHover = await settleScreenshot(right);
  const rightHoverCentre = await documentCentre(page, right);

  // A hovered card visibly changes and lifts. Measuring the centre keeps rotation out of the
  // comparison, so any layout technique that lifts the card passes.
  expect(leftHover.equals(leftRest)).toBe(false);
  expect(rightHover.equals(rightRest)).toBe(false);
  expect(leftRestCentre.x - leftHoverCentre.x).toBeCloseTo(0, 0);
  expect(leftRestCentre.y - leftHoverCentre.y).toBeCloseTo(3, 0);
  expect(rightRestCentre.x - rightHoverCentre.x).toBeCloseTo(0, 0);
  expect(rightRestCentre.y - rightHoverCentre.y).toBeCloseTo(3, 0);
  expect(rightRestCentre.y - rightHoverCentre.y).toBeCloseTo(
    leftRestCentre.y - leftHoverCentre.y,
    0,
  );

  // Keyboard focus must render the same card state as hover.
  await page.mouse.move(0, 0);
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());

  for (let press = 0; press < 30; press += 1) {
    await page.keyboard.press('Tab');
    if (await left.evaluate((element) => element === document.activeElement)) break;
  }

  await expect(left).toBeFocused();
  await waitForAnimations(page);
  await waitForStableBox(left);
  const leftFocus = await settleScreenshot(left);
  const leftFocusCentre = await documentCentre(page, left);
  // Antialiasing at the clipped edge can differ by a few pixels; the rendered card must match.
  expect(await pixelDiffRatio(page, leftFocus, leftHover)).toBeLessThan(0.002);
  expect(leftFocusCentre.x).toBeCloseTo(leftHoverCentre.x, 0);
  expect(leftFocusCentre.y).toBeCloseTo(leftHoverCentre.y, 0);

  await page.mouse.move(0, 0);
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

  const station = page
    .getByRole('region', { name: 'Experiments downstream' })
    .getByRole('link')
    .first();
  await expect(station).toBeVisible();

  await station.scrollIntoViewIfNeeded();
  await waitForStableBox(station);
  const restBox = await station.boundingBox();
  const restCentre = await documentCentre(page, station);
  const rest = await settleScreenshot(station);

  await hoverInPlace(page, station);
  await waitForStableBox(station);
  const hoverShot = await settleScreenshot(station);
  const hoverBox = await station.boundingBox();
  const hoverCentre = await documentCentre(page, station);

  // No movement or tilt change, but the card still shows its raised, inked state.
  expect(hoverCentre.x).toBeCloseTo(restCentre.x, 0);
  expect(hoverCentre.y).toBeCloseTo(restCentre.y, 0);
  expect(hoverBox?.width).toBeCloseTo(restBox?.width ?? 0, 0);
  expect(hoverBox?.height).toBeCloseTo(restBox?.height ?? 0, 0);
  expect(hoverShot.equals(rest)).toBe(false);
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
});
