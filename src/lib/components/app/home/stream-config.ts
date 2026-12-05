export type StreamHeadEntry = 'instant' | 'fade' | 'bloom';
export type StreamReveal = 'lift' | 'wash' | 'cut' | 'fade' | 'blur' | 'wipe';

export interface EaseCurve {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export interface StreamConfig {
  duration: number;
  delay: number;
  headScale: number;
  washScale: number;
  inkWidth: number;
  easeCurve: EaseCurve;
  headEntry: StreamHeadEntry;
  bead: boolean;
  curveAmplitude: number;
  curveTurns: number;
  reveal: StreamReveal;
  stagger: number;
  travel: number;
  blur: number;
  dashed: boolean;
}

export const defaultStreamConfig: StreamConfig = {
  duration: 1800,
  delay: 90,
  headScale: 1,
  washScale: 1,
  inkWidth: 3,
  easeCurve: { x1: 0.42, y1: 0.05, x2: 0.2, y2: 1 },
  headEntry: 'instant',
  bead: false,
  curveAmplitude: 32,
  curveTurns: 5,
  reveal: 'wash',
  stagger: 70,
  travel: 12,
  blur: 8,
  dashed: false,
};

const formatEase = (curve: EaseCurve): string =>
  `cubic-bezier(${curve.x1}, ${curve.y1}, ${curve.x2}, ${curve.y2})`;

const cubic = (t: number, a: number, b: number): number =>
  3 * a * t * (1 - t) ** 2 + 3 * b * t ** 2 * (1 - t) + t ** 3;

const easeTime = (progress: number, curve: EaseCurve): number => {
  const { x1, y1, x2, y2 } = curve;
  let low = 0;
  let high = 1;

  for (let i = 0; i < 24; i += 1) {
    const mid = (low + high) / 2;

    if (cubic(mid, x1, x2) < progress) {
      low = mid;
    } else {
      high = mid;
    }
  }

  return cubic((low + high) / 2, y1, y2);
};

const round = (value: number): number => Number(value.toFixed(2));

const spinePoint = (t: number, from: number, to: number): number =>
  from * (1 - t) ** 2 * (1 + 2 * t) + to * t ** 2 * (3 - 2 * t);

/** Builds a smooth spine: every knot shares a vertical tangent, so no corner appears. */
export const streamSpinePath = (config: StreamConfig): string => {
  const center = 50;
  const amplitude = Math.min(40, Math.max(0, config.curveAmplitude));
  const turns = Math.min(8, Math.max(1, Math.round(config.curveTurns)));
  const segment = 1000 / (turns + 1);
  let path = `M${center} 0`;
  let from = center;

  for (let index = 1; index <= turns; index += 1) {
    const to = center + (index % 2 === 1 ? amplitude : -amplitude);
    const startY = (index - 1) * segment;
    const endY = index * segment;

    path += `C${from} ${round(startY + segment / 3)} ${to} ${round(endY - segment / 3)} ${to} ${round(endY)}`;
    from = to;
  }

  const startY = turns * segment;

  path += `C${from} ${round(startY + segment / 3)} ${center} ${round(1000 - segment / 3)} ${center} 1000`;

  return path;
};

/** Horizontal spine position (0–100) at a given vertical position (0–1000). */
export const streamSpineX = (config: StreamConfig, y: number): number => {
  const center = 50;
  const amplitude = Math.min(40, Math.max(0, config.curveAmplitude));
  const turns = Math.min(8, Math.max(1, Math.round(config.curveTurns)));
  const segment = 1000 / (turns + 1);
  const targetY = Math.min(1000, Math.max(0, y));
  let from = center;

  for (let index = 1; index <= turns; index += 1) {
    const to = center + (index % 2 === 1 ? amplitude : -amplitude);

    if (targetY <= index * segment) {
      return spinePoint((targetY - (index - 1) * segment) / segment, from, to);
    }

    from = to;
  }

  return spinePoint((targetY - turns * segment) / segment, from, center);
};

/** Delay before a block should start revealing, so its top meets the crest. */
export const revealDelayMs = (config: StreamConfig, progress: number): number => {
  const at = Math.min(1, Math.max(0, progress));

  return Math.max(0, config.delay + config.duration * easeTime(at, config.easeCurve) - 60);
};

export const streamCSSVariables = (config: StreamConfig): Record<string, string> => ({
  '--intro-duration': `${config.duration}ms`,
  '--intro-delay': `${config.delay}ms`,
  '--intro-ease': formatEase(config.easeCurve),
  '--stream-head-scale': `${config.headScale}`,
  '--stream-wash-scale': `${config.washScale}`,
  '--stream-ink-width': `${config.inkWidth}px`,
  '--reveal-travel': `${config.travel}px`,
  '--reveal-blur': `${config.blur}px`,
  '--stream-dash-opacity': config.dashed ? '1' : '0',
});

export const streamStyle = (config: StreamConfig): string =>
  Object.entries(streamCSSVariables(config))
    .map(([name, value]) => `${name}: ${value}`)
    .join('; ');
