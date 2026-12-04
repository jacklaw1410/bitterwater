export type ColorScheme = 'light' | 'dark';

export interface VisualMode {
  name: string;
  viewport: { width: number; height: number };
  colorScheme: ColorScheme;
}

const viewports = {
  desktop: { width: 1440, height: 900 },
  tablet: { width: 834, height: 1112 },
  mobile: { width: 390, height: 844 },
} as const;

const colorSchemes: readonly ColorScheme[] = ['light', 'dark'];

export const modes: readonly VisualMode[] = (
  Object.keys(viewports) as (keyof typeof viewports)[]
).flatMap((device) =>
  colorSchemes.map((colorScheme) => ({
    name: `${device}-${colorScheme}`,
    viewport: viewports[device],
    colorScheme,
  })),
);
