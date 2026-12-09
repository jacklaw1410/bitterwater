import type { StorybookConfig } from '@storybook/sveltekit';

import { resolveOrigin } from '../src/lib/build-config.ts';

const siteOrigin = resolveOrigin(process.env.SITE_ORIGIN);

const config: StorybookConfig = {
  stories: ['../src/**/*.mdx', '../src/**/*.stories.@(js|ts|svelte)'],
  addons: [
    '@chromatic-com/storybook',
    '@storybook/addon-vitest',
    '@storybook/addon-a11y',
    '@storybook/addon-docs',
  ],
  framework: '@storybook/sveltekit',
  staticDirs: ['../static'],
  env: (env) => (siteOrigin ? { ...env, SITE_ORIGIN: siteOrigin } : env),
};
export default config;
