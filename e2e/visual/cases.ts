import type { VisualCase } from './fixture';

/** Every visual page state, captured once per project mode. */
export const cases: readonly VisualCase[] = [
  {
    name: 'home-page',
    route: './',
    preset: 'animated',
  },
];
