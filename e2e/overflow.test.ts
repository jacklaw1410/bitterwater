import { expect, test } from '@playwright/test';

const WIDTHS = [320, 390, 768, 1024, 1440];

test('home has no horizontal overflow', async ({ page }) => {
  for (const width of WIDTHS) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('./');
    await page.evaluate(() => document.fonts.ready);

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );

    expect(overflow, `horizontal overflow at ${width}px`).toBeLessThanOrEqual(0);
  }
});

test('mobile controls meet the tap target size', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto('./');
  await page.evaluate(() => document.fonts.ready);

  const targets = await page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>('a, button')]
      .map((element) => {
        const box = element.getBoundingClientRect();

        return {
          label:
            element.getAttribute('aria-label') ??
            element.textContent?.trim().replace(/\s+/g, ' ').slice(0, 40) ??
            element.tagName,
          width: box.width,
          height: box.height,
        };
      })
      .filter((target) => target.width > 0 && target.height > 0),
  );

  for (const target of targets) {
    expect(target.width, `${target.label} is too narrow`).toBeGreaterThanOrEqual(44);
    expect(target.height, `${target.label} is too short`).toBeGreaterThanOrEqual(44);
  }
});
