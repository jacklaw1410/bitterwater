/**
 * Canvas colors for the paper demos.
 *
 * Canvas has no access to CSS custom properties, so the demos read the live theme tokens and
 * repaint when the theme store changes. Fallbacks keep component tests independent of `app.css`.
 */
export interface CanvasPalette {
  paper: string;
  ink: string;
  rule: string;
  brand: string;
  dotInside: string;
  dotOutside: string;
}

const FALLBACK: CanvasPalette = {
  paper: '#fffdf6',
  ink: '#10233d',
  rule: 'rgb(16 35 61 / 0.07)',
  brand: '#2563eb',
  dotInside: '#2563eb',
  dotOutside: '#dc2626',
};

const readToken = (name: string, fallback: string): string => {
  if (typeof document === 'undefined') return fallback;

  const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return value || fallback;
};

/** Read the current paper, ink, grid and accent colors from the document. */
export const readCanvasPalette = (): CanvasPalette => ({
  paper: readToken('--surface-default', FALLBACK.paper),
  ink: readToken('--text-primary', FALLBACK.ink),
  rule: readToken('--rule-color', FALLBACK.rule),
  brand: readToken('--action-primary-bg', FALLBACK.brand),
  dotInside: readToken('--action-primary-bg', FALLBACK.dotInside),
  dotOutside: readToken('--status-error', FALLBACK.dotOutside),
});
