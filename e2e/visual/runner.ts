import { test as base, expect } from '@playwright/test';
import type { Page } from '@playwright/test';

import { waitForPageAnimations, waitForFonts, waitForImages } from '../utils';

/** How long a case needs before its page is stable enough to capture. */
export type VisualPreset = 'static' | 'animated' | 'expensive' | 'deterministic';

interface VisualCaseBase {
  readonly name: string;
  readonly route: string;
}

/** A case that does not drive the fake clock. */
export interface StaticVisualCase extends VisualCaseBase {
  readonly preset?: 'static' | 'animated' | 'expensive';
  readonly ready?: (page: Page) => Promise<void>;
}

/** A case that can advance the installed fake clock by a fixed duration. */
export interface DeterministicVisualCase extends VisualCaseBase {
  readonly preset: 'deterministic';
  readonly ready?: (page: Page, runFor: (milliseconds: number) => Promise<void>) => Promise<void>;
}

/** One page state in the visual registry. */
export type VisualCase = StaticVisualCase | DeterministicVisualCase;

const seed = 0x2f6e2b1;
const deterministicTime = new Date('2020-01-01T00:00:00.000Z');

const preparePage = async (page: Page, preset: VisualPreset | undefined) => {
  await page.addInitScript((value) => {
    let state = value;
    const reset = () => {
      state = value;
    };
    Math.random = () => {
      state = (state * 1664525 + 1013904223) % 4294967296;
      return state / 4294967296;
    };
    window.__resetVisualRandom = reset;
  }, seed);

  if (preset === 'deterministic') {
    await page.clock.install({ time: deterministicTime });
  }
};

const pauseClock = async (page: Page) => {
  const now = await page.evaluate(() => Date.now());
  await page.clock.pauseAt(new Date(Math.ceil((now + 5_000) / 1_000) * 1_000));
};

interface LayoutState {
  height: number;
  since: number;
}

declare global {
  interface Window {
    __visualLayout?: LayoutState;
    __resetVisualRandom?: () => void;
  }
}

const waitForStableHeight = async (page: Page) => {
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
};

type VisualRunnerTestFixtures = Record<string, unknown>;

type VisualRunnerWorkerFixtures = {
  sharedPage: Page;
  runVisualCase: (visualCase: VisualCase) => Promise<void>;
};

/** Playwright test with the visual registry runner. */
export const test = base.extend<VisualRunnerTestFixtures, VisualRunnerWorkerFixtures>({
  sharedPage: [
    async ({ browser }, use) => {
      const context = await browser.newContext();
      const page = await context.newPage();
      await use(page);
      await context.close();
    },
    { scope: 'worker' },
  ],
  runVisualCase: [
    async ({ sharedPage: page }, use) => {
      await use(async (visualCase) => {
        await preparePage(page, visualCase.preset);

        await page.goto(visualCase.route);
        if (visualCase.preset === 'deterministic') {
          // Fake timers can delay client hydration; settle the network before the page drives the clock.
          await page.waitForLoadState('networkidle');
        }
        // Full-page captures hide scrollbars; reserve the gutter so the layout cannot reflow mid-capture.
        await page.addStyleTag({ content: 'html { scrollbar-gutter: stable; }' });

        await waitForFonts(page);
        await waitForImages(page);

        const runFor = (milliseconds: number) => page.clock.runFor(milliseconds);

        if (visualCase.preset === 'deterministic') {
          await pauseClock(page);
          // Pages that play by default consume random values and advance timers while loading.
          // Restore the seed after pausing so `ready` always starts from the same state.
          await page.evaluate(() => window.__resetVisualRandom?.());
        }

        try {
          if (visualCase.preset === 'deterministic') {
            await visualCase.ready?.(page, runFor);
          } else {
            await visualCase.ready?.(page);
          }

          switch (visualCase.preset ?? 'static') {
            case 'static':
              break;
            case 'animated':
              await waitForPageAnimations(page, { quietMs: 700 });
              break;
            case 'expensive':
              await waitForPageAnimations(page, { quietMs: 700, timeoutMs: 20_000 });
              break;
            case 'deterministic':
              // The clock resumes in `finally`, even when `ready` throws.
              break;
          }
        } finally {
          if (visualCase.preset === 'deterministic') await page.clock.resume();
        }

        // Route chunks can register fonts after the first readiness wait.
        await waitForFonts(page);
        await waitForStableHeight(page);

        await expect(page).toHaveScreenshot(`${visualCase.name}.png`, {
          fullPage: true,
          animations: visualCase.preset === 'animated' ? 'allow' : 'disabled',
          timeout: 15_000,
        });
      });
    },
    { scope: 'worker' },
  ],
});
