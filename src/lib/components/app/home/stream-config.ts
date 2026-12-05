export type StreamVariant = 'spill' | 'flood' | 'thread' | 'cascade' | 'mist' | 'spring';
export type StreamEase = 'pour' | 'glide' | 'settle' | 'surge' | 'snap' | 'swell' | 'custom';
export type StreamHeadEntry = 'instant' | 'fade' | 'bloom';
export type StreamReveal = 'lift' | 'wash' | 'cut' | 'fade' | 'blur' | 'wipe';
export type StreamWater = 'bead' | 'veil' | 'needle' | 'surge';

export const streamWaterKeys = [
  'headScale',
  'washScale',
  'inkWidth',
  'headEntry',
  'dashed',
] as const;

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
  bead: boolean;
  curveAmplitude: number;
  curveTurns: number;
  reveal: StreamReveal;
  stagger: number;
  travel: number;
  blur: number;
  dashed: boolean;
}

export const easeCurves: Record<Exclude<StreamEase, 'custom'>, EaseCurve> = {
  pour: { x1: 0.42, y1: 0.05, x2: 0.2, y2: 1 },
  glide: { x1: 0.35, y1: 0.12, x2: 0.3, y2: 1 },
  settle: { x1: 0.45, y1: 0.25, x2: 0.35, y2: 1 },
  surge: { x1: 0.5, y1: 0.02, x2: 0.18, y2: 1 },
  snap: { x1: 0.55, y1: 0.1, x2: 0.35, y2: 1.12 },
  swell: { x1: 0.3, y1: 0.2, x2: 0.45, y2: 1.08 },
};

const formatEase = (curve: EaseCurve): string =>
  `cubic-bezier(${curve.x1}, ${curve.y1}, ${curve.x2}, ${curve.y2})`;

export const streamEases: Record<Exclude<StreamEase, 'custom'>, string> = {
  pour: formatEase(easeCurves.pour),
  glide: formatEase(easeCurves.glide),
  settle: formatEase(easeCurves.settle),
  surge: formatEase(easeCurves.surge),
  snap: formatEase(easeCurves.snap),
  swell: formatEase(easeCurves.swell),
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

const round = (value: number): number => Number(value.toFixed(2));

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

/** Delay before a block should start revealing, so its top meets the crest. */
export const revealDelayMs = (config: StreamConfig, progress: number): number => {
  const at = Math.min(1, Math.max(0, progress));

  return Math.max(0, config.delay + config.duration * easeTime(at, easeCurveFor(config)) - 60);
};

export const streamVariants: Record<StreamVariant, StreamConfig> = {
  spill: {
    variant: 'spill',
    duration: 1800,
    delay: 90,
    headScale: 1,
    washScale: 1,
    inkWidth: 3,
    ease: 'pour',
    easeCurve: { ...easeCurves.pour },
    headEntry: 'instant',
    bead: false,
    curveAmplitude: 32,
    curveTurns: 5,
    reveal: 'wash',
    stagger: 70,
    travel: 12,
    blur: 8,
    dashed: false,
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
    bead: true,
    curveAmplitude: 12,
    curveTurns: 2,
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
    bead: true,
    curveAmplitude: 8,
    curveTurns: 4,
    reveal: 'cut',
    stagger: 55,
    travel: 6,
    blur: 0,
    dashed: true,
  },
  cascade: {
    variant: 'cascade',
    duration: 2100,
    delay: 70,
    headScale: 1.25,
    washScale: 1.15,
    inkWidth: 2.8,
    ease: 'glide',
    easeCurve: { ...easeCurves.glide },
    headEntry: 'fade',
    bead: true,
    curveAmplitude: 18,
    curveTurns: 2,
    reveal: 'wash',
    stagger: 100,
    travel: 0,
    blur: 7,
    dashed: false,
  },
  mist: {
    variant: 'mist',
    duration: 1900,
    delay: 120,
    headScale: 0.9,
    washScale: 1.55,
    inkWidth: 1.5,
    ease: 'swell',
    easeCurve: { ...easeCurves.swell },
    headEntry: 'bloom',
    bead: false,
    curveAmplitude: 10,
    curveTurns: 2,
    reveal: 'blur',
    stagger: 120,
    travel: 8,
    blur: 14,
    dashed: false,
  },
  spring: {
    variant: 'spring',
    duration: 1250,
    delay: 60,
    headScale: 0.78,
    washScale: 0.88,
    inkWidth: 2.2,
    ease: 'surge',
    easeCurve: { ...easeCurves.surge },
    headEntry: 'instant',
    bead: true,
    curveAmplitude: 14,
    curveTurns: 4,
    reveal: 'fade',
    stagger: 60,
    travel: 18,
    blur: 0,
    dashed: true,
  },
};

export const streamWaters: Record<
  StreamWater,
  Pick<StreamConfig, (typeof streamWaterKeys)[number]>
> = {
  bead: {
    headScale: 1,
    washScale: 1,
    inkWidth: 3,
    headEntry: 'fade',
    dashed: true,
  },
  veil: {
    headScale: 1.3,
    washScale: 1.6,
    inkWidth: 1.5,
    headEntry: 'bloom',
    dashed: false,
  },
  needle: {
    headScale: 0.65,
    washScale: 0.7,
    inkWidth: 1.6,
    headEntry: 'instant',
    dashed: true,
  },
  surge: {
    headScale: 1.55,
    washScale: 1.2,
    inkWidth: 3.4,
    headEntry: 'fade',
    dashed: true,
  },
};

export const defaultStreamConfig: StreamConfig = streamVariants.spill;

export const matchesWater = (config: StreamConfig, water: StreamWater): boolean => {
  const preset = streamWaters[water];

  return streamWaterKeys.every((key) => config[key] === preset[key]);
};

export const streamCSSVariables = (config: StreamConfig): Record<string, string> => ({
  '--intro-duration': `${config.duration}ms`,
  '--intro-delay': `${config.delay}ms`,
  '--intro-ease': formatEase(easeCurveFor(config)),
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
