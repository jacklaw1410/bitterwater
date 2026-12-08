import { defineConfig, devices } from '@playwright/test';

import { modes } from './e2e/visual/modes';
import { resolveBasePath } from './src/lib/base-path';

const production = Boolean(process.env.CI) || process.env.NODE_ENV === 'production';
const base = resolveBasePath(process.env.BASE_PATH, production);
const url = `http://localhost:4173${base}`;
const ciWebServerCommand = process.env.E2E_PREBUILT ? 'vite preview' : 'vite build && vite preview';

export default defineConfig({
  expect: {
    toHaveScreenshot: { maxDiffPixelRatio: 0.01 },
  },
  webServer: {
    command: process.env.CI ? ciWebServerCommand : 'vite dev --port 4173',
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    url,
  },
  use: {
    baseURL: `${url}/`,
    video: 'on',
  },
  testDir: './e2e',
  projects: [
    {
      name: 'behaviour',
      testIgnore: '**/visual/**',
      // Keep the existing behaviour baselines unsuffixed; only visual baselines carry the mode.
      snapshotPathTemplate:
        '{snapshotDir}/{testFileDir}/{testFileName}-snapshots/{arg}{-snapshotSuffix}{ext}',
    },
    ...modes.map((mode) => ({
      name: mode.name,
      testMatch: '**/visual/**/*.test.ts',
      use: {
        ...devices['Desktop Chrome'],
        viewport: mode.viewport,
        colorScheme: mode.colorScheme,
      },
    })),
  ],
});
