import { execFileSync } from 'node:child_process';
import path from 'node:path';

import adapter from '@sveltejs/adapter-static';
import { enhancedImages } from '@sveltejs/enhanced-img';
import { sveltekit } from '@sveltejs/kit/vite';
import { playwright } from '@vitest/browser-playwright';
import { mdsvex } from 'mdsvex';
import type { Plugin, UserConfig } from 'vite';
import devtoolsJson from 'vite-plugin-devtools-json';
import { defineConfig } from 'vitest/config';

import { resolveBuildConfig, resolveBuildMode, type GitBuildInfo } from './src/lib/build-config.ts';

const dirname = import.meta.dirname;

/** Local git state passed into build config resolution; empty when git is unavailable. */
const gitBuildInfo = (): GitBuildInfo => {
  try {
    const options = { cwd: dirname, encoding: 'utf8' } as const;
    const sha = execFileSync('git', ['rev-parse', 'HEAD'], options).trim();
    const dirty = execFileSync('git', ['status', '--porcelain'], options).trim().length > 0;
    return { sha, dirty };
  } catch {
    return {};
  }
};

const buildConfig = resolveBuildConfig(process.env, resolveBuildMode(process.env), gitBuildInfo());

type StorybookTest = (options?: { configDir: string }) => Promise<Plugin[]>;

export default defineConfig(async () => {
  // The Storybook test plugin is only needed by the `storybook` Vitest project. Importing it costs
  // about a second, so skip it for `vite dev` and `vite build`, which never run those tests.
  const storybookTest: StorybookTest = process.env.VITEST
    ? (await import('@storybook/addon-vitest/vitest-plugin')).storybookTest
    : async () => [];

  return {
    define: {
      __INDEXABLE__: JSON.stringify(buildConfig.indexable),
      __ORIGIN__: JSON.stringify(buildConfig.origin ?? ''),
    },
    build: {
      rolldownOptions: {
        output: {
          // Keep OpenCV in its own chunk so pixelation wrapper edits do not rename the
          // ~3.9 MB (wire) library chunk and invalidate its immutable cache entry.
          codeSplitting: {
            groups: [{ name: 'opencv', test: /@techstark\/opencv-js/ }],
          },
        },
      },
    },
    plugins: [
      // mdsvex 1.x is a Vite plugin returning Plugin[], not a Svelte preprocessor.
      // Root-relative Markdown links go through SvelteKit's resolve so they follow the target base.
      mdsvex({ links: { base: { import: 'resolve', from: '$app/paths' } } }),
      await enhancedImages(),
      sveltekit({
        compilerOptions: { experimental: { async: true } },
        extensions: ['.svelte', '.svx'],
        adapter: adapter(),
        // The RSS endpoint is not linked by any crawled anchor; list it so it prerenders.
        // With no published posts the [slug] route legitimately generates no entries.
        prerender: {
          entries: ['*', '/rss.xml'],
          handleUnseenRoutes: ({ routes, message }) => {
            if (routes.every((route) => route === '/blog/[slug]')) return;
            throw new Error(message);
          },
        },
        version: { name: buildConfig.version },
        paths: {
          base: buildConfig.base,
          origin: buildConfig.origin,
        },
      }),
      devtoolsJson(),
    ],
    test: {
      expect: {
        requireAssertions: true,
      },
      projects: [
        {
          extends: './vite.config.ts',
          test: {
            name: 'client',
            browser: {
              enabled: true,
              viewport: { width: 1280, height: 720 },
              provider: playwright(),
              instances: [
                {
                  browser: 'chromium',
                  headless: true,
                },
              ],
            },
            include: [
              'src/**/*.svelte.{test,spec}.{js,ts}',
              'src/routes/gallery/pixelation/*.spec.ts',
            ],
            exclude: ['src/lib/server/**'],
          },
        },
        {
          extends: './vite.config.ts',
          test: {
            name: 'server',
            environment: 'node',
            include: ['src/**/*.{test,spec}.{js,ts}'],
            exclude: [
              'src/**/*.svelte.{test,spec}.{js,ts}',
              'src/routes/gallery/pixelation/*.spec.ts',
            ],
          },
        },
        {
          extends: true,
          plugins: [
            // The plugin will run tests for the stories defined in your Storybook config
            // See options at: https://storybook.js.org/docs/next/writing-tests/integrations/vitest-addon#storybooktest
            storybookTest({
              configDir: path.join(dirname, '.storybook'),
            }),
          ],
          test: {
            name: 'storybook',
            browser: {
              enabled: true,
              viewport: { width: 1280, height: 720 },
              headless: true,
              provider: playwright({}),
              instances: [
                {
                  browser: 'chromium',
                },
              ],
            },
          },
        },
      ],
    },
  } as UserConfig;
});
