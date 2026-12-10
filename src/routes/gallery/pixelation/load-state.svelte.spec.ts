import { describe, expect, it, vi } from 'vitest';

import {
  PixelationLoading,
  decayingProgress,
  deriveLoadState,
  rampedProgress,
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

const fastLoading = () =>
  new PixelationLoading({
    completionRampMs: 30,
    completionHoldMs: 10,
    progressIntervalMs: 5,
    rampIntervalMs: 5,
  });

describe('deriveLoadState', () => {
  it('shows module preparation until the engine is ready', () => {
    expect(deriveLoadState({ engineReady: false, engineFailed: false, imageBusy: true })).toBe(
      'module',
    );
    expect(deriveLoadState({ engineReady: false, engineFailed: false, imageBusy: false })).toBe(
      'module',
    );
  });

  it('shows image processing only when the engine is ready and the image is busy', () => {
    expect(deriveLoadState({ engineReady: true, engineFailed: false, imageBusy: true })).toBe(
      'image',
    );
    expect(deriveLoadState({ engineReady: true, engineFailed: false, imageBusy: false })).toBe(
      undefined,
    );
  });

  it('shows nothing after engine failure', () => {
    expect(deriveLoadState({ engineReady: false, engineFailed: true, imageBusy: true })).toBe(
      undefined,
    );
    expect(deriveLoadState({ engineReady: false, engineFailed: true, imageBusy: false })).toBe(
      undefined,
    );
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

describe('PixelationLoading', () => {
  it('starts in the module state with the image marked busy', () => {
    const loading = fastLoading();

    expect(loading.loadState).toBe('module');
    expect(loading.moduleProgress).toBe(0);
    expect(loading.imageBusy).toBe(true);
    expect(loading.engineReady).toBe(false);
  });

  it('advances progress while loading, then ramps to 100% before image processing', async () => {
    const loading = fastLoading();
    const engine = deferred();
    const dispose = loading.startEngine(() => engine.promise);

    await tick(40);
    expect(loading.moduleProgress).toBeGreaterThan(0);
    expect(loading.moduleProgress).toBeLessThan(100);
    expect(loading.loadState).toBe('module');

    engine.resolve();
    await vi.waitFor(() => expect(loading.engineReady).toBe(true));

    expect(loading.moduleProgress).toBe(100);
    expect(loading.loadState).toBe('image');

    loading.setImageBusy(false);
    expect(loading.loadState).toBeUndefined();

    dispose();
  });

  it('marks the engine failed and reports it when loading rejects', async () => {
    const loading = fastLoading();
    const onFailure = vi.fn();
    const dispose = loading.startEngine(() => Promise.reject(new Error('boom')), onFailure);

    await vi.waitFor(() => expect(onFailure).toHaveBeenCalledTimes(1));

    expect(loading.engineFailed).toBe(true);
    expect(loading.imageBusy).toBe(false);
    expect(loading.loadState).toBeUndefined();

    dispose();
  });

  it('stops advancing and never becomes ready after disposal', async () => {
    const loading = fastLoading();
    const engine = deferred();
    const dispose = loading.startEngine(() => engine.promise);

    await tick(20);
    dispose();
    engine.resolve();
    await tick(60);

    expect(loading.engineReady).toBe(false);
    expect(loading.moduleProgress).toBeLessThan(100);
  });
});
