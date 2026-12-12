import { defineConfig, devices } from '@playwright/test';

import { modes } from './e2e/visual/modes';
import { resolveBuildConfig } from './src/lib/build-config';

// Child web-server processes inherit this default.
if (process.env.CI && !process.env.SITE_ORIGIN) process.env.SITE_ORIGIN = 'http://localhost:4173';

const { base } = resolveBuildConfig(process.env);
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
