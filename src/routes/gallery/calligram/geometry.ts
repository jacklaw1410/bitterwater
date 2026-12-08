export interface Slot {
  readonly x: number;
  readonly y: number;
  readonly width: number;
}

export const clamp01 = (value: number): number => Math.min(1, Math.max(0, value));

/** Fade a shot in and out so the loop restarts without a cut. */
export const shotEnvelope = (
  elapsed: number,
  duration: number,
  fadeIn: number,
  fadeOut: number,
): number => {
  const inP = clamp01(elapsed / fadeIn);
  const outP = clamp01((duration - elapsed) / fadeOut);
  return Math.min(inP * (2 - inP), outP * (2 - outP));
};
