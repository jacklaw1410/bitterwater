import { describe, expect, it } from 'vitest';

import { SOURCE_PARAGRAPH } from './source.js';
import {
  BEATS,
  BEAT_LABELS,
  CINEMATIC_DURATION,
  HERO_PANELS,
  READING_WORDS_PER_SECOND,
  beatById,
  frameAt,
  wordCount,
} from './timeline.js';

describe('cinematic timeline', () => {
  it('partitions the paragraph exactly once, in order', () => {
    expect(BEATS.map((beat) => beat.clause).join('')).toBe(SOURCE_PARAGRAPH);
  });

  it('gives every beat a readable span and sums to the full duration', () => {
    for (const beat of BEATS) {
      expect(beat.endsAt - beat.startsAt).toBeGreaterThanOrEqual(2.5);
      // No beat rushes its clause past twice reading pace.
      expect(beat.endsAt - beat.startsAt).toBeGreaterThanOrEqual(
        wordCount(beat.clause) / (READING_WORDS_PER_SECOND * 2),
      );
    }
    expect(BEATS[0]?.startsAt).toBe(0);
    expect(BEATS[BEATS.length - 1]?.endsAt).toBeCloseTo(CINEMATIC_DURATION, 6);
    expect(CINEMATIC_DURATION).toBeGreaterThan(16);
  });

  it('keys every beat to its storyboard panel, heroes included', () => {
    expect(BEATS.map((beat) => beat.panel)).toEqual([1, 2, 3, 5, 6]);
    for (const panel of HERO_PANELS) {
      expect(BEATS.some((beat) => beat.panel === panel)).toBe(true);
    }
  });

  it('keeps beats contiguous', () => {
    for (let index = 1; index < BEATS.length; index += 1) {
      expect(BEATS[index]?.startsAt).toBeCloseTo(BEATS[index - 1]?.endsAt ?? -1, 6);
    }
  });

  it('runs longer than the pilot cut', () => {
    expect(CINEMATIC_DURATION).toBeGreaterThanOrEqual(
      Math.ceil(wordCount(SOURCE_PARAGRAPH) / READING_WORDS_PER_SECOND),
    );
  });

  it('names the beat at each clause', () => {
    expect(beatById('fall').clause).toContain('Either the well was very deep');
    expect(beatById('dark').clause).toContain('too dark to see anything');
    expect(beatById('sides').clause).toContain('maps and pictures hung upon pegs');
    expect(beatById('jar').clause).toContain('ORANGE MARMALADE');
    expect(beatById('empty').clause).toContain('great disappointment it was empty');
  });

  it('fades in and out without a cut', () => {
    expect(frameAt(0).envelope).toBe(0);
    expect(frameAt(CINEMATIC_DURATION / 2).envelope).toBe(1);
    expect(frameAt(CINEMATIC_DURATION).envelope).toBe(0);
  });

  it('scrolls the wall fast during the fall and drifts in the close-up', () => {
    const jarEnd = beatById('jar').endsAt;
    const before = frameAt(jarEnd - 1).wallTurns;
    const atJarEnd = frameAt(jarEnd).wallTurns;
    const drift = frameAt(CINEMATIC_DURATION).wallTurns - atJarEnd;
    expect(atJarEnd - before).toBeCloseTo(0.25, 1);
    expect(drift).toBeGreaterThan(0);
    expect(drift).toBeLessThan(atJarEnd);
    // The loop ends with the tile home, so the framed plates rest beside Alice.
    expect(frameAt(CINEMATIC_DURATION).wallTurns % 1).toBeCloseTo(0, 6);
  });

  it('pushes in only during the closing beat', () => {
    const jarEnd = beatById('jar').endsAt;
    expect(frameAt(beatById('dark').endsAt).zoom).toBeLessThan(1.15);
    expect(frameAt(beatById('sides').endsAt).zoom).toBeGreaterThan(1.12);
    expect(frameAt(jarEnd).zoom).toBeLessThan(1.3);
    expect(frameAt(CINEMATIC_DURATION - 0.5).zoom).toBeGreaterThan(1.45);
    expect(frameAt(CINEMATIC_DURATION - 0.5).zoom).toBeLessThan(1.75);
  });

  it('swings to the shelves during the sides beat', () => {
    const sides = beatById('sides');
    expect(frameAt(sides.startsAt + 1.2).panX).toBeLessThan(-60);
    expect(frameAt(sides.endsAt).panX).toBeGreaterThan(60);
  });

  it('keeps every beat caption inside the paragraph', () => {
    for (const label of Object.values(BEAT_LABELS)) {
      expect(SOURCE_PARAGRAPH).toContain(label);
    }
  });

  it('shows the jar only from the sides beat into the empty beat', () => {
    expect(frameAt(beatById('fall').endsAt).jar.alpha).toBe(0);
    expect(frameAt(beatById('jar').startsAt + 2.6).jar.alpha).toBeGreaterThan(0.5);
    // The empty beat still holds the jar, smaller and tilted, before the loop fade.
    const held = frameAt(beatById('empty').startsAt + 1.5).jar;
    expect(held.alpha).toBeGreaterThan(0.5);
    expect(held.scale).toBeLessThan(0.8);
    expect(held.scale).toBeGreaterThan(0.6);
    expect(held.y).toBeGreaterThan(285);
    expect(frameAt(CINEMATIC_DURATION - 0.2).jar.alpha).toBeLessThan(0.2);
  });

  it('dips the camera down with her gaze in the dark beat', () => {
    const dark = beatById('dark');
    const midDark = frameAt((dark.startsAt + dark.endsAt) / 2).panY;
    const earlyFall = frameAt(beatById('fall').startsAt + 1).panY;
    expect(midDark).toBeGreaterThan(14);
    expect(midDark).toBeGreaterThan(earlyFall + 10);
  });

  it('spins gently while falling, then settles upright', () => {
    const fall = beatById('fall');
    const rotations = [1, 2, 3, 4, 5, 6].map(
      (offset) => frameAt(fall.startsAt + offset).aliceRotation,
    );
    expect(Math.max(...rotations) - Math.min(...rotations)).toBeGreaterThan(0.08);
    // Spin term is gone once the dark beat passes: two samples a full period
    // apart in the sides beat differ only by the stage-side wobble-free pose.
    const sides = beatById('sides');
    const a = frameAt(sides.startsAt + 1).aliceRotation;
    const b = frameAt(sides.endsAt - 1).aliceRotation;
    expect(Math.abs(b - a)).toBeLessThan(0.1);
  });

  it('dims the frame while it is too dark to see', () => {
    const dark = beatById('dark');
    expect(frameAt((dark.startsAt + dark.endsAt) / 2).darkDim).toBeGreaterThan(0.2);
    expect(frameAt(beatById('fall').startsAt + 1).darkDim).toBe(0);
    expect(frameAt(beatById('sides').startsAt + 1).darkDim).toBe(0);
  });

  it('grips before it pulls, and tilts after the pull', () => {
    const start = beatById('jar').startsAt;
    expect(frameAt(start + 1.8).jar.reach).toBeGreaterThan(0.9);
    expect(frameAt(start + 1.8).jar.rotation).toBeGreaterThan(-0.13);
    expect(frameAt(start + 3.4).jar.rotation).toBeLessThan(-0.05);
    expect(frameAt(beatById('empty').startsAt + 1).jar.rotation).toBeGreaterThan(0.2);
  });

  it('clamps poses outside the loop', () => {
    expect(frameAt(-5).wallTurns).toBe(0);
    expect(frameAt(CINEMATIC_DURATION + 60).zoom).toBe(frameAt(CINEMATIC_DURATION).zoom);
  });
});
