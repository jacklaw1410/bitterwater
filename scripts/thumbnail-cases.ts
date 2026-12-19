import type { Page } from '@playwright/test';

/** How long an animated thumbnail runs before its screenshot, in milliseconds. */
const THUMBNAIL_PLAY_MS = 5_000;

/** One gallery page state worth photographing for the home stream. */
export interface ThumbnailCase {
  readonly name: string;
  /** Drive the page to the state the thumbnail should show; paused pages would photograph empty. */
  readonly prepare?: (page: Page) => Promise<void>;
}

/** Thumbnail states the generator cannot reach by loading the page alone. */
export const thumbnailCases: readonly ThumbnailCase[] = [
  {
    name: 'pi-estimation',
    prepare: async (page) => {
      await page.waitForTimeout(THUMBNAIL_PLAY_MS);
    },
  },
  {
    name: 'copybook',
    prepare: async (page) => {
      await page.getByRole('button', { name: 'Pause the writing' }).click();
      // Photograph the moment the left page is complete: seek to its last stroke end.
      const leftPageEnd = await page
        .locator('.page-svg')
        .first()
        .locator('[data-stroke-end]')
        .evaluateAll((strokes) =>
          Math.max(...strokes.map((stroke) => Number(stroke.getAttribute('data-stroke-end')))),
        );
      const scrubber = page.getByLabel('Seek through the writing');
      await scrubber.evaluate((element, value) => {
        (element as HTMLInputElement).value = String(value);
        element.dispatchEvent(new Event('input', { bubbles: true }));
        element.dispatchEvent(new Event('change', { bubbles: true }));
      }, leftPageEnd + 0.05);
      await page.waitForTimeout(120);
    },
  },
];

/** The preparation registered for a gallery page, if any. */
export const thumbnailCaseFor = (name: string): ThumbnailCase | undefined =>
  thumbnailCases.find((thumbnailCase) => thumbnailCase.name === name);
