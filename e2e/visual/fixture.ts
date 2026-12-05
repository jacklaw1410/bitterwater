import { test as base, expect } from '@playwright/test';
import type { Page } from '@playwright/test';

import { waitForAnimations, waitForFonts } from '../utils';

/** How long a case needs before its page is stable enough to capture. */
export type VisualPreset = 'static' | 'animated' | 'expensive' | 'deterministic';

/** One page state in the visual registry. */
export interface VisualCase {
  readonly name: string;
  readonly route: string;
  readonly preset?: VisualPreset;
  readonly animations?: 'allow' | 'disabled';
  readonly ready?: (page: Page) => Promise<void>;
}

const seed = 0x2f6e2b1;
const deterministicTime = new Date('2020-01-01T00:00:00.000Z');

const settle: Record<VisualPreset, (page: Page) => Promise<void>> = {
  static: async () => undefined,
  animated: (page) => waitForAnimations(page, { quietMs: 700 }),
  expensive: (page) => waitForAnimations(page, { quietMs: 700, timeoutMs: 20_000 }),
  deterministic: async () => undefined,
};

interface VisualRunner {
  runVisualCase: (visualCase: VisualCase) => Promise<void>;
}

interface LayoutState {
  height: number;
  since: number;
}

declare global {
  interface Window {
    __visualLayout?: LayoutState;
  }
}

/** Playwright test with the visual registry runner. */
export const test = base.extend<VisualRunner>({
  runVisualCase: async ({ page }, use) => {
    await use(async (visualCase) => {
      await page.addInitScript((value) => {
        let state = value;
        Math.random = () => {
          state = (state * 1664525 + 1013904223) % 4294967296;
          return state / 4294967296;
        };
      }, seed);

      if (visualCase.preset === 'deterministic') {
        await page.clock.install({ time: deterministicTime });
      }

      await page.goto(visualCase.route);
      if (visualCase.preset === 'deterministic') {
        // Fake timers can delay client hydration; settle the network before the page drives the clock.
        await page.waitForLoadState('networkidle');
      }
      // Full-page captures hide scrollbars; reserve the gutter so the layout cannot reflow mid-capture.
      await page.addStyleTag({ content: 'html { scrollbar-gutter: stable; }' });

      await waitForFonts(page);
      await page.evaluate(() =>
        Promise.all(Array.from(document.images, (image) => image.decode().catch(() => undefined))),
      );

      try {
        await visualCase.ready?.(page);
      } finally {
        // Deterministic cases pause the clock; the layout settle below needs time to move again.
        if (visualCase.preset === 'deterministic') await page.clock.resume();
      }
      await settle[visualCase.preset ?? 'static'](page);

      // A web font can arrive just after readiness; wait for the height to stay put.
      await page.waitForFunction(
        () => {
          const state = (window.__visualLayout ??= {
            height: document.documentElement.scrollHeight,
            since: performance.now(),
          });
          const height = document.documentElement.scrollHeight;
          if (state.height !== height) {
            state.height = height;
            state.since = performance.now();
          }

          return performance.now() - state.since >= 500;
        },
        undefined,
        { polling: 100, timeout: 15_000 },
      );

      await expect(page).toHaveScreenshot(`${visualCase.name}.png`, {
        fullPage: true,
        animations: visualCase.animations ?? 'disabled',
        timeout: 15_000,
      });
    });
  },
});
