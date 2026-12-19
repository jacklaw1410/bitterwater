import { describe, expect, it } from 'vitest';

import {
  commitSeek,
  createPlayback,
  playbackLabel,
  seekPlayback,
  setReducedMotion,
  tickPlayback,
  togglePlayback,
} from './playback';

const DURATION = 12;
/** Letters per second at full speed, as on the Copybook page. */
const RATE = 41.6;

describe('copybook playback', () => {
  it('starts playing at zero and labels each phase', () => {
    const state = createPlayback(DURATION, RATE);
    expect(state).toMatchObject({ time: 0, phase: 'playing', scrubbing: false, reduced: false });
    expect(playbackLabel(state.phase)).toBe('Pause the writing');
    expect(playbackLabel('idle')).toBe('Play the writing');
    expect(playbackLabel('ended')).toBe('Replay the writing');
  });

  it('starts ended at the final frame when motion is reduced', () => {
    const state = createPlayback(DURATION, RATE, { reduced: true });
    expect(state).toMatchObject({ time: DURATION, phase: 'ended', reduced: true });
  });

  it('toggles between playing and idle without moving time', () => {
    const playing = createPlayback(DURATION, RATE);
    expect(playing).toMatchObject({ time: 0, phase: 'playing' });
    const idle = togglePlayback(playing);
    expect(idle).toMatchObject({ time: 0, phase: 'idle' });
    expect(togglePlayback(idle)).toMatchObject({ time: 0, phase: 'playing' });
  });

  it('replays from the start once ended', () => {
    const ended = { ...createPlayback(DURATION, RATE), time: DURATION, phase: 'ended' as const };
    expect(togglePlayback(ended)).toMatchObject({ time: 0, phase: 'playing' });
  });

  it('holds the finished frame when toggled under reduced motion', () => {
    const reduced = createPlayback(DURATION, RATE, { reduced: true });
    expect(togglePlayback(reduced)).toMatchObject({ time: DURATION, phase: 'ended' });
  });

  it('advances slowly at first, then at full speed after warm-up', () => {
    const start = createPlayback(DURATION, RATE);
    const settled = tickPlayback(start, 1);
    expect(settled.time).toBeGreaterThan(0);
    expect(settled.time).toBeLessThan(0.2);

    const warm = { ...settled, time: DURATION / 2 };
    expect(tickPlayback(warm, 1).time).toBeCloseTo(DURATION / 2 + 1, 6);
  });

  it('ends playback at the final frame instead of overshooting', () => {
    const nearEnd = { ...createPlayback(DURATION, RATE), time: DURATION - 0.1 };
    expect(tickPlayback(nearEnd, 60)).toMatchObject({ time: DURATION, phase: 'ended' });
  });

  it('does not advance while idle or scrubbing', () => {
    const idle = togglePlayback(createPlayback(DURATION, RATE));
    expect(tickPlayback(idle, 1)).toBe(idle);

    const scrubbing = seekPlayback(createPlayback(DURATION, RATE), 3);
    expect(tickPlayback(scrubbing, 1)).toBe(scrubbing);
  });

  it('clamps seeks to the passage and ends playback at the final frame', () => {
    const playing = createPlayback(DURATION, RATE);
    expect(seekPlayback(playing, -5)).toMatchObject({ time: 0, scrubbing: true, phase: 'playing' });
    expect(seekPlayback(playing, 99)).toMatchObject({
      time: DURATION,
      scrubbing: true,
      phase: 'ended',
    });
  });

  it('resumes from the previewed frame on commit, unless it ended', () => {
    const playing = createPlayback(DURATION, RATE);
    const preview = seekPlayback(playing, 4);
    expect(commitSeek(preview, 4)).toMatchObject({ time: 4, scrubbing: false, phase: 'playing' });
    expect(commitSeek(preview, DURATION)).toMatchObject({
      time: DURATION,
      scrubbing: false,
      phase: 'ended',
    });
  });

  it('jumps to the finished frame when reduced motion turns on, without rewinding when it turns off', () => {
    const mid = { ...createPlayback(DURATION, RATE), time: 5 };
    const reduced = setReducedMotion(mid, true);
    expect(reduced).toMatchObject({ time: DURATION, phase: 'ended', reduced: true });
    expect(setReducedMotion(reduced, false)).toMatchObject({
      time: DURATION,
      phase: 'ended',
      reduced: false,
    });
  });
});
