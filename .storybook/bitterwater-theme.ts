import { create } from 'storybook/theming/create';

import { resolveOrigin } from '../src/lib/build-config.ts';

const siteOrigin = resolveOrigin(process.env.SITE_ORIGIN);

export default create({
  base: 'light',

  brandUrl: siteOrigin ? `${siteOrigin}/` : './',
  brandTarget: '_self',

  colorPrimary: '#3b82f6',
  colorSecondary: '#3b82f6',

  appBg: '#f9fafb',
  appContentBg: '#ffffff',
  appPreviewBg: '#ffffff',
  appBorderColor: '#e5e7eb',
  appBorderRadius: 6,

  textColor: '#111827',
  textInverseColor: '#ffffff',
  textMutedColor: '#6b7280',

  barTextColor: '#6b7280',
  barSelectedColor: '#3b82f6',
  barHoverColor: '#111827',

  inputBg: '#ffffff',
  inputBorder: '#e5e7eb',
  inputTextColor: '#111827',
  inputBorderRadius: 4,

  fontBase: 'Itim, cursive, sans-serif',
  fontCode: 'Roboto Mono, monospace',
});
