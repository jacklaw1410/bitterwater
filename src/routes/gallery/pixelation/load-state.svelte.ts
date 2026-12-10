import { untrack } from 'svelte';

/** Overlay phase shown while the pixelation page loads. */
export type LoadState = 'module' | 'image';

/** Time taken to ramp module progress to 100% once the engine is ready. */
export const COMPLETION_RAMP_MS = 300;
/** Time progress stays at 100% before image processing starts. */
export const COMPLETION_HOLD_MS = 300;

const PROGRESS_INTERVAL_MS = 80;
const RAMP_INTERVAL_MS = 16;
const DECAY_RATE = 0.04;

/**
 * Explicit phases of the pixelation loading state machine.
 *
 * - `preparing`: engine loading, progress decays toward 100%.
 * - `completing`: engine ready, progress ramps to 100%.
 * - `holding`: progress at 100%, brief pause before image work.
 * - `processing`: engine ready and the image is busy.
 * - `idle`: engine ready and no image work is running.
 * - `failed`: engine load rejected.
 */
export type LoadingPhase =
  | 'preparing'
  | 'completing'
  | 'holding'
  | 'processing'
  | 'idle'
  | 'failed';

/** Map a machine phase to the overlay phase it displays, if any. */
export function loadStateForPhase(phase: LoadingPhase): LoadState | undefined {
  switch (phase) {
    case 'preparing':
    case 'completing':
    case 'holding':
      return 'module';
    case 'processing':
      return 'image';
    case 'idle':
    case 'failed':
      return undefined;
  }
}

export interface PixelationLoadingOptions {
  completionRampMs?: number;
  completionHoldMs?: number;
  progressIntervalMs?: number;
  rampIntervalMs?: number;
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
 * A single `phase` field replaces the previous boolean flags, so invalid combinations (ready and
 * failed, preparing and processing) cannot occur. `imageBusy` and `moduleProgress` are machine
 * context: busy is remembered while earlier phases run, and decides whether `holding` ends in
 * `processing` or `idle`. The page passes the engine loader in and flips image busy state via
 * `setImageBusy` as image work starts and finishes.
 */
export class PixelationLoading {
  phase = $state<LoadingPhase>('preparing');
  moduleProgress = $state(0);
  // Starts busy so the initial sample never flashes idle while the engine loads.
  imageBusy = $state(true);

  readonly loadState = $derived<LoadState | undefined>(loadStateForPhase(this.phase));

  readonly #engineReady = $derived(this.phase === 'processing' || this.phase === 'idle');

  /** True once the completion hold has elapsed and the engine can process images. */
  get engineReady() {
    return this.#engineReady;
  }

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

  /** Record image work state. Only toggles between `processing` and `idle` phases. */
  setImageBusy(busy: boolean) {
    // Untracked: callers invoke this from effects, and reading `phase` here
    // would subscribe their effect to phase changes, looping back into them.
    untrack(() => {
      this.imageBusy = busy;
      if (this.phase === 'processing' && !busy) this.phase = 'idle';
      else if (this.phase === 'idle' && busy) this.phase = 'processing';
    });
  }

  /** Run the engine load, driving decaying progress until it resolves. Returns cleanup. */
  startEngine(load: () => Promise<unknown>, onFailure?: () => void) {
    const generation = ++this.#generation;
    const isCurrent = () => generation === this.#generation;
    this.phase = 'preparing';

    const progressTimer = setInterval(() => {
      if (!isCurrent() || this.phase !== 'preparing') return;
      this.moduleProgress = decayingProgress(this.moduleProgress);
    }, this.#progressIntervalMs);

    const run = async () => {
      try {
        await load();
      } catch {
        if (!isCurrent()) return;
        clearInterval(progressTimer);
        this.phase = 'failed';
        this.imageBusy = false;
        onFailure?.();
        return;
      }
      if (!isCurrent()) return;
      // Fast-track cached loads to 100%, hold, then start image processing.
      this.phase = 'completing';
      await this.#rampToComplete(isCurrent);
      if (!isCurrent()) return;
      this.phase = 'holding';
      await new Promise((resolve) => setTimeout(resolve, this.#completionHoldMs));
      if (!isCurrent()) return;
      this.phase = this.imageBusy ? 'processing' : 'idle';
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
