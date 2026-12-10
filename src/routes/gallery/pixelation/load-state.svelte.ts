/** Overlay phase shown while the pixelation page loads. */
export type LoadState = 'module' | 'image';

/** Time taken to ramp module progress to 100% once the engine is ready. */
export const COMPLETION_RAMP_MS = 300;
/** Time progress stays at 100% before image processing starts. */
export const COMPLETION_HOLD_MS = 300;

const PROGRESS_INTERVAL_MS = 80;
const RAMP_INTERVAL_MS = 16;
const DECAY_RATE = 0.04;

export interface LoadStateSnapshot {
  engineReady: boolean;
  engineFailed: boolean;
  imageBusy: boolean;
}

export interface PixelationLoadingOptions {
  completionRampMs?: number;
  completionHoldMs?: number;
  progressIntervalMs?: number;
  rampIntervalMs?: number;
}

/** Derive which overlay phase to show from the underlying loading flags. */
export function deriveLoadState({ engineReady, engineFailed, imageBusy }: LoadStateSnapshot) {
  if (engineReady) return imageBusy ? 'image' : undefined;
  return engineFailed ? undefined : 'module';
}

/** One decaying progress step: moves toward 100% without ever reaching it from below. */
export function decayingProgress(progress: number) {
  const clamped = Math.min(100, Math.max(0, progress));
  return Math.min(100, clamped + (100 - clamped) * DECAY_RATE);
}

/** Cubic ease-out progress between `from` and 100% over `durationMs`. */
export function rampedProgress(from: number, elapsedMs: number, durationMs: number) {
  const clampedFrom = Math.min(100, Math.max(0, from));
  if (durationMs <= 0) return 100;
  const t = Math.min(1, Math.max(0, elapsedMs / durationMs));
  return Math.min(100, clampedFrom + (100 - clampedFrom) * (1 - (1 - t) ** 3));
}

/**
 * Loading state machine for the pixelation page.
 *
 * Owns the module-preparation progress (decaying approach to 100%, then a completion ramp and hold
 * once the engine resolves) and the derived overlay phase. The page passes the engine loader in and
 * flips `imageBusy` as image work starts and finishes.
 */
export class PixelationLoading {
  engineReady = $state(false);
  engineFailed = $state(false);
  moduleProgress = $state(0);
  // Starts busy so the initial sample never flashes idle while the engine loads.
  imageBusy = $state(true);
  moduleCompleting = $state(false);

  readonly loadState = $derived<LoadState | undefined>(
    deriveLoadState({
      engineReady: this.engineReady,
      engineFailed: this.engineFailed,
      imageBusy: this.imageBusy,
    }),
  );

  readonly #completionRampMs: number;
  readonly #completionHoldMs: number;
  readonly #progressIntervalMs: number;
  readonly #rampIntervalMs: number;
  #generation = 0;

  constructor(options: PixelationLoadingOptions = {}) {
    this.#completionRampMs = options.completionRampMs ?? COMPLETION_RAMP_MS;
    this.#completionHoldMs = options.completionHoldMs ?? COMPLETION_HOLD_MS;
    this.#progressIntervalMs = options.progressIntervalMs ?? PROGRESS_INTERVAL_MS;
    this.#rampIntervalMs = options.rampIntervalMs ?? RAMP_INTERVAL_MS;
  }

  setImageBusy(busy: boolean) {
    this.imageBusy = busy;
  }

  /** Run the engine load, driving decaying progress until it resolves. Returns cleanup. */
  startEngine(load: () => Promise<unknown>, onFailure?: () => void) {
    const generation = ++this.#generation;
    const isCurrent = () => generation === this.#generation;

    const progressTimer = setInterval(() => {
      if (!isCurrent() || this.engineFailed || this.moduleCompleting) return;
      this.moduleProgress = decayingProgress(this.moduleProgress);
    }, this.#progressIntervalMs);

    const run = async () => {
      try {
        await load();
      } catch {
        if (!isCurrent()) return;
        clearInterval(progressTimer);
        this.engineFailed = true;
        this.imageBusy = false;
        onFailure?.();
        return;
      }
      if (!isCurrent()) return;
      // Fast-track cached loads to 100%, hold, then start image processing.
      this.moduleCompleting = true;
      await this.#rampToComplete(isCurrent);
      if (!isCurrent()) return;
      await new Promise((resolve) => setTimeout(resolve, this.#completionHoldMs));
      if (isCurrent()) this.engineReady = true;
    };
    void run();

    return () => {
      this.#generation++;
      clearInterval(progressTimer);
    };
  }

  #rampToComplete(isCurrent: () => boolean) {
    return new Promise<void>((resolve) => {
      const from = this.moduleProgress;
      const startedAt = performance.now();
      const timer = setInterval(() => {
        if (!isCurrent()) {
          clearInterval(timer);
          resolve();
          return;
        }
        const elapsed = performance.now() - startedAt;
        this.moduleProgress = rampedProgress(from, elapsed, this.#completionRampMs);
        if (elapsed >= this.#completionRampMs) {
          clearInterval(timer);
          this.moduleProgress = 100;
          resolve();
        }
      }, this.#rampIntervalMs);
    });
  }
}
