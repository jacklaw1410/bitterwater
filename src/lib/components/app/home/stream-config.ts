export type StreamVariant = 'spill' | 'flood' | 'thread';
export type StreamEase = 'pour' | 'settle' | 'snap' | 'custom';
export type StreamHeadEntry = 'instant' | 'fade' | 'bloom';
export type StreamReveal = 'lift' | 'wash' | 'cut';

export interface EaseCurve {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export interface StreamConfig {
  variant: StreamVariant;
  duration: number;
  delay: number;
  headScale: number;
  washScale: number;
  inkWidth: number;
  ease: StreamEase;
  easeCurve: EaseCurve;
  headEntry: StreamHeadEntry;
  reveal: StreamReveal;
  stagger: number;
  travel: number;
  blur: number;
  dashed: boolean;
}

export const easeCurves: Record<Exclude<StreamEase, 'custom'>, EaseCurve> = {
  pour: { x1: 0.42, y1: 0.05, x2: 0.2, y2: 1 },
  settle: { x1: 0.45, y1: 0.25, x2: 0.35, y2: 1 },
  snap: { x1: 0.55, y1: 0.1, x2: 0.35, y2: 1.12 },
};

const formatEase = (curve: EaseCurve): string =>
  `cubic-bezier(${curve.x1}, ${curve.y1}, ${curve.x2}, ${curve.y2})`;

export const streamEases: Record<Exclude<StreamEase, 'custom'>, string> = {
  pour: formatEase(easeCurves.pour),
  settle: formatEase(easeCurves.settle),
  snap: formatEase(easeCurves.snap),
};

export const easeCurveFor = (config: StreamConfig): EaseCurve =>
  config.ease === 'custom' ? config.easeCurve : easeCurves[config.ease];

const cubic = (t: number, a: number, b: number): number =>
  3 * a * t * (1 - t) ** 2 + 3 * b * t ** 2 * (1 - t) + t ** 3;

const easeTime = (progress: number, curve: EaseCurve): number => {
  const { x1, y1, x2, y2 } = curve;
  let low = 0;
  let high = 1;

  for (let i = 0; i < 24; i += 1) {
    const mid = (low + high) / 2;

    if (cubic(mid, y1, y2) < progress) low = mid;
    else high = mid;
  }

  return cubic((low + high) / 2, x1, x2);
};

/** Delay before a block should start revealing, so its top meets the crest. */
export const revealDelayMs = (config: StreamConfig, progress: number): number => {
  const at = Math.min(1, Math.max(0, progress));

  return Math.max(0, config.delay + config.duration * easeTime(at, easeCurveFor(config)) - 60);
};

export const streamVariants: Record<StreamVariant, StreamConfig> = {
  spill: {
    variant: 'spill',
    duration: 1450,
    delay: 90,
    headScale: 1,
    washScale: 1,
    inkWidth: 3,
    ease: 'pour',
    easeCurve: { ...easeCurves.pour },
    headEntry: 'fade',
    reveal: 'lift',
    stagger: 70,
    travel: 12,
    blur: 3,
    dashed: true,
  },
  flood: {
    variant: 'flood',
    duration: 1750,
    delay: 80,
    headScale: 1.45,
    washScale: 1.35,
    inkWidth: 2.5,
    ease: 'settle',
    easeCurve: { ...easeCurves.settle },
    headEntry: 'bloom',
    reveal: 'wash',
    stagger: 90,
    travel: 0,
    blur: 9,
    dashed: true,
  },
  thread: {
    variant: 'thread',
    duration: 1050,
    delay: 50,
    headScale: 0.68,
    washScale: 0.7,
    inkWidth: 2,
    ease: 'snap',
    easeCurve: { ...easeCurves.snap },
    headEntry: 'instant',
    reveal: 'cut',
    stagger: 55,
    travel: 6,
    blur: 0,
    dashed: true,
  },
};

export const defaultStreamConfig: StreamConfig = streamVariants.spill;

export const streamCSSVariables = (config: StreamConfig): Record<string, string> => ({
  '--intro-duration': `${config.duration}ms`,
  '--intro-delay': `${config.delay}ms`,
  '--intro-ease': formatEase(easeCurveFor(config)),
  '--stream-head-scale': `${config.headScale}`,
  '--stream-wash-scale': `${config.washScale}`,
  '--stream-ink-width': `${config.inkWidth}px`,
  '--reveal-stagger': `${config.stagger}ms`,
  '--reveal-travel': `${config.travel}px`,
  '--reveal-blur': `${config.blur}px`,
  '--stream-dash-opacity': config.dashed ? '1' : '0',
});

export const streamStyle = (config: StreamConfig): string =>
  Object.entries(streamCSSVariables(config))
    .map(([name, value]) => `${name}: ${value}`)
    .join('; ');
