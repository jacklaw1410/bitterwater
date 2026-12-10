import { describe, expect, it, vi } from 'vitest';

import {
  PixelationLoading,
  decayingProgress,
  loadStateForPhase,
  rampedProgress,
  type LoadingPhase,
  type PixelationLoadingOptions,
} from './load-state.svelte';

function deferred<T = void>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((resolvePromise, rejectPromise) => {
    resolve = resolvePromise;
    reject = rejectPromise;
  });
  return { promise, resolve, reject };
}

const tick = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const makeLoading = (options: PixelationLoadingOptions = {}) =>
  new PixelationLoading({
    completionRampMs: 30,
    completionHoldMs: 10,
    progressIntervalMs: 5,
    rampIntervalMs: 5,
    ...options,
  });

const waitForPhase = async (loading: PixelationLoading, phase: LoadingPhase) =>
  vi.waitFor(() => expect(loading.phase).toBe(phase));

describe('loadStateForPhase', () => {
  it.each([
    ['preparing', 'module'],
    ['completing', 'module'],
    ['holding', 'module'],
    ['processing', 'image'],
    ['idle', undefined],
    ['failed', undefined],
  ] as const)('maps %s to %s', (phase, overlay) => {
    expect(loadStateForPhase(phase)).toBe(overlay);
  });
});

describe('decayingProgress', () => {
  it('moves toward 100% with a decaying step', () => {
    expect(decayingProgress(0)).toBeCloseTo(4);
    expect(decayingProgress(50)).toBeCloseTo(52);
    expect(decayingProgress(99)).toBeCloseTo(99.04);
  });

  it('never reaches or exceeds 100% from below', () => {
    let progress = 0;
    for (let i = 0; i < 1000; i++) progress = decayingProgress(progress);
    expect(progress).toBeLessThan(100);
    expect(progress).toBeGreaterThan(99);
  });

  it('clamps out-of-range input', () => {
    expect(decayingProgress(120)).toBe(100);
    expect(decayingProgress(-50)).toBeCloseTo(4);
  });
});

describe('rampedProgress', () => {
  it('eases from the current progress to 100%', () => {
    expect(rampedProgress(20, 0, 100)).toBe(20);
    expect(rampedProgress(20, 50, 100)).toBe(90);
    expect(rampedProgress(20, 100, 100)).toBe(100);
  });

  it('clamps elapsed time and progress', () => {
    expect(rampedProgress(20, 500, 100)).toBe(100);
    expect(rampedProgress(120, 0, 100)).toBe(100);
    expect(rampedProgress(20, 0, 0)).toBe(100);
  });
});

describe('PixelationLoading state machine', () => {
  it('starts in preparing with progress at 0 and the image marked busy', () => {
    const loading = makeLoading();

    expect(loading.phase).toBe('preparing');
    expect(loading.loadState).toBe('module');
    expect(loading.moduleProgress).toBe(0);
    expect(loading.imageBusy).toBe(true);
    expect(loading.engineReady).toBe(false);
  });

  it('preparing --engine resolves--> completing, with progress still below 100%', async () => {
    const loading = makeLoading({ completionRampMs: 200 });
    const engine = deferred();
    const dispose = loading.startEngine(() => engine.promise);

    try {
      await tick(40);
      expect(loading.phase).toBe('preparing');
      expect(loading.moduleProgress).toBeGreaterThan(0);
      expect(loading.moduleProgress).toBeLessThan(100);

      engine.resolve();
      await waitForPhase(loading, 'completing');
      expect(loading.loadState).toBe('module');
      expect(loading.engineReady).toBe(false);
    } finally {
      dispose();
    }
  });

  it('completing --ramp elapses--> holding at 100%, still showing module', async () => {
    const loading = makeLoading({ completionRampMs: 30, completionHoldMs: 300 });
    const dispose = loading.startEngine(() => Promise.resolve());

    try {
      await waitForPhase(loading, 'holding');
      expect(loading.moduleProgress).toBe(100);
      expect(loading.loadState).toBe('module');
      expect(loading.engineReady).toBe(false);
    } finally {
      dispose();
    }
  });

  it('holding --hold elapses--> processing when the image is busy', async () => {
    const loading = makeLoading();
    const dispose = loading.startEngine(() => Promise.resolve());

    try {
      await waitForPhase(loading, 'processing');
      expect(loading.moduleProgress).toBe(100);
      expect(loading.loadState).toBe('image');
      expect(loading.engineReady).toBe(true);
    } finally {
      dispose();
    }
  });

  it('holding --hold elapses--> idle when busy was cleared during holding', async () => {
    const loading = makeLoading({ completionRampMs: 30, completionHoldMs: 300 });
    const dispose = loading.startEngine(() => Promise.resolve());

    try {
      await waitForPhase(loading, 'holding');
      loading.setImageBusy(false);
      expect(loading.phase).toBe('holding');

      await waitForPhase(loading, 'idle');
      expect(loading.loadState).toBeUndefined();
      expect(loading.engineReady).toBe(true);
    } finally {
      dispose();
    }
  });

  it('processing <--image busy flips--> idle after the engine is ready', async () => {
    const loading = makeLoading();
    const dispose = loading.startEngine(() => Promise.resolve());

    try {
      await waitForPhase(loading, 'processing');

      loading.setImageBusy(false);
      expect(loading.phase).toBe('idle');
      expect(loading.loadState).toBeUndefined();

      loading.setImageBusy(true);
      expect(loading.phase).toBe('processing');
      expect(loading.loadState).toBe('image');
    } finally {
      dispose();
    }
  });

  it('setImageBusy during preparing is remembered and decides the post-hold phase', async () => {
    const loading = makeLoading();
    loading.setImageBusy(false);
    expect(loading.phase).toBe('preparing');
    expect(loading.imageBusy).toBe(false);

    const dispose = loading.startEngine(() => Promise.resolve());
    try {
      await waitForPhase(loading, 'idle');
      expect(loading.loadState).toBeUndefined();
    } finally {
      dispose();
    }
  });

  it('preparing --engine rejects--> failed, reports failure, and shows nothing', async () => {
    const loading = makeLoading();
    const onFailure = vi.fn();
    const dispose = loading.startEngine(() => Promise.reject(new Error('boom')), onFailure);

    try {
      await vi.waitFor(() => expect(onFailure).toHaveBeenCalledTimes(1));

      expect(loading.phase).toBe('failed');
      expect(loading.imageBusy).toBe(false);
      expect(loading.loadState).toBeUndefined();
      expect(loading.engineReady).toBe(false);
    } finally {
      dispose();
    }
  });

  it('disposal freezes the machine: a late resolve causes no transition', async () => {
    const loading = makeLoading();
    const engine = deferred();
    const dispose = loading.startEngine(() => engine.promise);

    await tick(20);
    const progressAtDisposal = loading.moduleProgress;
    dispose();
    engine.resolve();
    await tick(80);

    expect(loading.phase).toBe('preparing');
    expect(loading.moduleProgress).toBe(progressAtDisposal);
    expect(loading.moduleProgress).toBeLessThan(100);
    expect(loading.engineReady).toBe(false);
  });

  it('disposal during completing stops the ramp before 100%', async () => {
    const loading = makeLoading({ completionRampMs: 300 });
    const engine = deferred();
    const dispose = loading.startEngine(() => engine.promise);

    engine.resolve();
    await waitForPhase(loading, 'completing');
    dispose();
    await tick(80);

    expect(loading.phase).toBe('completing');
    expect(loading.moduleProgress).toBeLessThan(100);
  });
});
