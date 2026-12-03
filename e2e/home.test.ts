import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';

// The card state is already settled, so a plain screenshot must not rewind its animations.
const settleScreenshot = (target: Locator) => target.screenshot();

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

/**
 * Compare two screenshots in the browser. `diffRatio` is the fraction of changed pixels. `shift` is
 * the vertical offset in image pixels that aligns the second frame to the first, found by
 * minimising the difference over the central content. Negative means the content moved up.
 * Everything comes from the rendered pixels, not from layout properties.
 */
const compareScreenshots = (page: Page, first: Buffer, second: Buffer) =>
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

      if (left.width !== right.width || left.height !== right.height) {
        return { diffRatio: 1, shift: 0 };
      }

      let different = 0;
      for (let index = 0; index < left.data.length; index += 4) {
        if (
          left.data[index] !== right.data[index] ||
          left.data[index + 1] !== right.data[index + 1] ||
          left.data[index + 2] !== right.data[index + 2]
        ) {
          different += 1;
        }
      }

      const stripHalf = Math.max(4, Math.floor(left.width * 0.08));
      const stripStart = Math.floor(left.width / 2) - stripHalf;
      const stripEnd = Math.floor(left.width / 2) + stripHalf;
      const marginY = Math.floor(left.height * 0.12);
      const maxShift = 16;
      let shift = 0;
      let bestError = Number.POSITIVE_INFINITY;

      for (let candidate = -maxShift; candidate <= maxShift; candidate += 1) {
        const startY = Math.max(marginY, marginY - candidate);
        const endY = Math.min(left.height - marginY, left.height - marginY - candidate);
        let error = 0;

        for (let y = startY; y < endY; y += 1) {
          const otherY = y + candidate;

          for (let x = stripStart; x < stripEnd; x += 1) {
            const index = (y * left.width + x) * 4;
            const otherIndex = (otherY * right.width + x) * 4;

            error +=
              Math.abs((left.data[index] ?? 0) - (right.data[otherIndex] ?? 0)) +
              Math.abs((left.data[index + 1] ?? 0) - (right.data[otherIndex + 1] ?? 0)) +
              Math.abs((left.data[index + 2] ?? 0) - (right.data[otherIndex + 2] ?? 0));
          }
        }

        if (error < bestError) {
          bestError = error;
          shift = candidate;
        }
      }

      return { diffRatio: different / (left.width * left.height), shift };
    },
    {
      a: `data:image/png;base64,${first.toString('base64')}`,
      b: `data:image/png;base64,${second.toString('base64')}`,
    },
  );

test('home gallery navigates and station cards respond equally', async ({ page }) => {
  await page.goto('./');
  await page.evaluate(() => document.fonts.ready);
  // Smooth scrolling makes screenshots race the viewport; instant scrolling in tests.
  await page.addStyleTag({ content: 'html { scroll-behavior: auto !important; }' });

  await expect(page).toHaveTitle('Bitter Water - Home');
  await expect(page.getByRole('heading', { name: 'Welcome to my digital garden' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Explore the Gallery' })).toBeVisible();
  await waitForAnimations(page);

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
  await waitForAnimations(page);
  const leftHoverCard = await settleScreenshot(left);
  const leftHover = await settleScreenshot(leftSlot);
  const leftCompare = await compareScreenshots(page, leftRest, leftHover);

  await page.mouse.move(0, 0);
  await waitForAnimations(page);
  const rightRest = await settleScreenshot(rightSlot);
  await right.hover();
  await waitForAnimations(page);
  const rightHover = await settleScreenshot(rightSlot);
  const rightCompare = await compareScreenshots(page, rightRest, rightHover);

  // Both cards visibly change and move up. The one-pixel tolerance comes from measuring a
  // rotated card's antialiased pixels, so equal behaviour is not hidden by sampling noise.
  expect(leftCompare.diffRatio).toBeGreaterThan(0.001);
  expect(rightCompare.diffRatio).toBeGreaterThan(0.001);
  expect(leftCompare.shift).toBeLessThan(0);
  expect(rightCompare.shift).toBeLessThan(0);
  expect(Math.abs(leftCompare.shift - rightCompare.shift)).toBeLessThanOrEqual(1);
  const devicePixelRatio = await page.evaluate(() => window.devicePixelRatio);
  const leftLift = Math.abs(leftCompare.shift) / devicePixelRatio;
  const rightLift = Math.abs(rightCompare.shift) / devicePixelRatio;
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
  await waitForAnimations(page);
  const leftFocus = await settleScreenshot(left);
  const focusCompare = await compareScreenshots(page, leftFocus, leftHoverCard);
  // Antialiasing at the clipped edge can differ by a few pixels; the rendered card must match.
  expect(focusCompare.diffRatio).toBeLessThan(0.002);
  expect(focusCompare.shift).toBe(0);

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
  await waitForAnimations(page);

  const rest = await settleScreenshot(slot);
  await station.hover();
  await waitForAnimations(page);
  const hover = await settleScreenshot(slot);
  const compare = await compareScreenshots(page, rest, hover);

  // No movement or tilt change, but the card still shows its raised, inked state.
  expect(compare.shift).toBe(0);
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
});
