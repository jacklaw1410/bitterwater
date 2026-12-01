import { defineConfig } from '@playwright/test';

const url = process.env.CI ? 'http://localhost:4173/bitterwater' : 'http://localhost:4173';

export default defineConfig({
  expect: {
    toHaveScreenshot: { maxDiffPixelRatio: 0.01 },
  },
  webServer: {
    command: process.env.CI ? 'vp build && vp preview' : 'vp dev --port 4173',
    reuseExistingServer: !process.env.CI,
    url,
  },
  use: {
    baseURL: `${url}/`,
    video: 'on',
  },
  testDir: './e2e',
});
