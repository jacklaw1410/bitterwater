export type ColorScheme = 'light' | 'dark';

/** One viewport and colour-scheme pair that a visual project runs. */
export interface VisualMode {
  readonly name: string;
  readonly viewport: { readonly width: number; readonly height: number };
  readonly colorScheme: ColorScheme;
}

const viewports = {
  desktop: { width: 1440, height: 900 },
  tablet: { width: 834, height: 1112 },
  mobile: { width: 390, height: 844 },
} as const;

const devices = ['desktop', 'tablet', 'mobile'] as const;
const colorSchemes: readonly ColorScheme[] = ['light', 'dark'];

/** Canonical desktop, tablet, and mobile modes in both colour schemes. */
export const modes: readonly VisualMode[] = devices.flatMap((device) =>
  colorSchemes.map((colorScheme) => ({
    name: `${device}-${colorScheme}`,
    viewport: viewports[device],
    colorScheme,
  })),
);
