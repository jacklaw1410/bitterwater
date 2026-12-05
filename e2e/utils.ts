import type { Locator, Page } from '@playwright/test';

/** Wait for fonts, including faces the page has not used yet, and let layout settle. */
export const waitForFonts = async (page: Page) =>
  page.evaluate(async () => {
    await document.fonts.ready;
    // Force declared faces to fetch even when they are not used yet; a late swap changes wrapping.
    await Promise.all(Array.from(document.fonts, (font) => font.load().catch(() => undefined)));
    await document.fonts.ready;
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  });

/** Wait for every rendered image to finish decoding. */
export const waitForImages = async (page: Page) =>
  page.evaluate(() =>
    Promise.all(Array.from(document.images, (image) => image.decode().catch(() => undefined))),
  );

export const waitForElementAnimations = async (locator: Locator) => {
  return locator.evaluate((element) =>
    Promise.all(element.getAnimations().map((animation) => animation.finished)),
  );
};

export const unpauseSVGAnimations = async (locator: Locator) => {
  return locator.evaluate((element) => {
    (element as SVGSVGElement).unpauseAnimations();
  });
};

export const freezeSVGAt = async (locator: Locator, seconds: number) => {
  return locator.evaluate((element, time) => {
    const svg = element as SVGSVGElement;
    svg.pauseAnimations();
    svg.setCurrentTime(time);
  }, seconds);
};

interface WaitForPageAnimationsOptions {
  /** How long the page must stay free of finite animations before returning. */
  quietMs?: number;
  /** Fails the test instead of waiting forever. */
  timeoutMs?: number;
}

/**
 * Wait for finite animations and transitions to settle.
 *
 * Infinite animations are ignored; waiting on them would never finish. The quiet window catches
 * animations that hydration or an interaction creates after the first check.
 */
export const waitForPageAnimations = async (
  page: Page,
  { quietMs = 250, timeoutMs = 10_000 }: WaitForPageAnimationsOptions = {},
) => {
  await page.evaluate(
    async ({ quiet, timeout }) => {
      const deadline = performance.now() + timeout;
      let quietSince = performance.now();

      while (performance.now() < deadline) {
        await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));

        const running = document.getAnimations().filter((animation) => {
          const timing = animation.effect?.getComputedTiming();
          const timeDriven = !animation.timeline || animation.timeline instanceof DocumentTimeline;

          return timeDriven && timing?.iterations !== Infinity && animation.playState === 'running';
        });

        if (running.length > 0) {
          quietSince = performance.now();
          await Promise.all(running.map((animation) => animation.finished.catch(() => undefined)));
          continue;
        }

        if (performance.now() - quietSince >= quiet) return;
      }

      throw new Error(`Animations did not settle within ${timeout}ms`);
    },
    { quiet: quietMs, timeout: timeoutMs },
  );
};

interface CompareScreenshotsOptions {
  /** Largest offset searched on each axis, in image pixels. */
  maxShift?: number;
}

interface ScreenshotComparison {
  /** Fraction of pixels whose colour changed inside the compared region. */
  diffRatio: number;
  /** Translation of the second frame relative to the first, in image pixels. */
  offset: { x: number; y: number };
}

/**
 * Compare two screenshots in the browser.
 *
 * Preconditions: same size, same content, and translation as the only expected motion. Rotation,
 * reflection, scale, and shear are unsupported and produce an average offset rather than a motion
 * model. Offsets are found on central strips, where a small tilt contributes almost no
 * displacement, and are searched per axis (vertical, then horizontal).
 *
 * `diffRatio` ignores an 8% border, so focus rings and other edge-only chrome do not count as a
 * content mismatch. A negative offset means the second frame moved up or left.
 */
export const compareScreenshots = (
  page: Page,
  first: Buffer,
  second: Buffer,
  { maxShift = 16 }: CompareScreenshotsOptions = {},
): Promise<ScreenshotComparison> =>
  page.evaluate(
    async ({ a, b, limit }) => {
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
        return { diffRatio: 1, offset: { x: 0, y: 0 } };
      }

      const channelDifference = (firstIndex: number, secondIndex: number) =>
        Math.abs((left.data[firstIndex] ?? 0) - (right.data[secondIndex] ?? 0)) +
        Math.abs((left.data[firstIndex + 1] ?? 0) - (right.data[secondIndex + 1] ?? 0)) +
        Math.abs((left.data[firstIndex + 2] ?? 0) - (right.data[secondIndex + 2] ?? 0));

      const centreX = Math.floor(left.width / 2);
      const centreY = Math.floor(left.height / 2);
      const stripHalfX = Math.max(4, Math.floor(left.width * 0.08));
      const stripHalfY = Math.max(4, Math.floor(left.height * 0.1));
      const marginY = Math.floor(left.height * 0.12);
      const marginX = Math.floor(left.width * 0.08);
      const insetX = Math.floor(left.width * 0.08);
      const insetY = Math.floor(left.height * 0.08);

      let different = 0;
      for (let y = insetY; y < left.height - insetY; y += 1) {
        for (let x = insetX; x < left.width - insetX; x += 1) {
          const index = (y * left.width + x) * 4;
          if (channelDifference(index, index) > 0) different += 1;
        }
      }

      const comparedPixels = (left.width - insetX * 2) * (left.height - insetY * 2);

      // Vertical pass: a narrow central column ignores the vertical component of a small tilt.
      let offsetY = 0;
      let bestY = Number.POSITIVE_INFINITY;

      for (let candidate = -limit; candidate <= limit; candidate += 1) {
        const startY = Math.max(marginY, marginY - candidate);
        const endY = Math.min(left.height - marginY, left.height - marginY - candidate);
        let error = 0;

        for (let y = startY; y < endY; y += 1) {
          const otherY = y + candidate;

          for (let x = centreX - stripHalfX; x < centreX + stripHalfX; x += 1) {
            error += channelDifference((y * left.width + x) * 4, (otherY * right.width + x) * 4);
          }
        }

        if (error < bestY) {
          bestY = error;
          offsetY = candidate;
        }
      }

      // Horizontal pass: a narrow central row band ignores the horizontal component of a tilt.
      let offsetX = 0;
      let bestX = Number.POSITIVE_INFINITY;

      for (let candidate = -limit; candidate <= limit; candidate += 1) {
        let error = 0;

        for (let y = centreY - stripHalfY; y < centreY + stripHalfY; y += 1) {
          const otherY = y + offsetY;

          for (let x = marginX; x < left.width - marginX; x += 1) {
            error += channelDifference(
              (y * left.width + x) * 4,
              (otherY * right.width + x + candidate) * 4,
            );
          }
        }

        if (error < bestX) {
          bestX = error;
          offsetX = candidate;
        }
      }

      return {
        diffRatio: different / comparedPixels,
        offset: { x: offsetX, y: offsetY },
      };
    },
    {
      a: `data:image/png;base64,${first.toString('base64')}`,
      b: `data:image/png;base64,${second.toString('base64')}`,
      limit: maxShift,
    },
  );
