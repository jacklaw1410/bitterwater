import { clamp01, shotEnvelope } from './geometry.js';

/**
 * The storyboard for the fall, as data.
 *
 * Five beats partition the paragraph in order. Beat lengths follow the word count of each clause at
 * a reading pace, so the whole paragraph passes before the loop restarts. Camera, Alice and jar
 * poses are keyframed against beat boundaries, never bare seconds, so retiming stays coherent.
 */

export type BeatId = 'fall' | 'dark' | 'sides' | 'jar' | 'empty';

/** Caption for each beat, lifted from the clause it covers. */
export const BEAT_LABELS: Record<BeatId, string> = {
  fall: 'very deep, or she fell very slowly',
  dark: 'too dark to see anything',
  sides: 'cupboards and book-shelves',
  jar: 'ORANGE MARMALADE',
  empty: 'great disappointment it was empty',
};

export interface Beat {
  readonly id: BeatId;
  /** Primary storyboard panel (storyboard/README.md) framing this beat. */
  readonly panel: number;
  /** The exact words this beat covers. Concatenated beats rebuild the paragraph. */
  readonly clause: string;
  readonly startsAt: number;
  readonly endsAt: number;
}

export const BEAT_CLAUSES = [
  {
    id: 'fall',
    panel: 1,
    clause:
      'Either the well was very deep, or she fell very slowly, for she had plenty of time as she went down to look about her and to wonder what was going to happen next. ',
  },
  {
    id: 'dark',
    panel: 2,
    clause:
      'First, she tried to look down and make out what she was coming to, but it was too dark to see anything; ',
  },
  {
    id: 'sides',
    panel: 3,
    clause:
      'then she looked at the sides of the well, and noticed that they were filled with cupboards and book-shelves; here and there she saw maps and pictures hung upon pegs. ',
  },
  {
    id: 'jar',
    panel: 5,
    clause:
      'She took down a jar from one of the shelves as she passed; it was labelled “ORANGE MARMALADE”, ',
  },
  { id: 'empty', panel: 6, clause: 'but to her great disappointment it was empty.' },
] as const;

export const wordCount = (text: string): number =>
  text.split(/\s+/).filter((word) => word.length > 0).length;

/** Pace the paragraph passes at: slow enough to read as it streams past. */
export const READING_WORDS_PER_SECOND = 4;

const MIN_BEAT_SECONDS = 3;

const totalWords = BEAT_CLAUSES.reduce((sum, beat) => sum + wordCount(beat.clause), 0);

/** One full reading of the paragraph, in seconds. */
export const CINEMATIC_DURATION = Math.ceil(totalWords / READING_WORDS_PER_SECOND);

const buildBeats = (): Beat[] => {
  const shares = BEAT_CLAUSES.map((beat) => wordCount(beat.clause) / totalWords);
  const raw = shares.map((share) => Math.max(MIN_BEAT_SECONDS, share * CINEMATIC_DURATION));
  const scale = CINEMATIC_DURATION / raw.reduce((sum, value) => sum + value, 0);

  let cursor = 0;
  return BEAT_CLAUSES.map((beat, index) => {
    const length = (raw[index] ?? MIN_BEAT_SECONDS) * scale;
    const startsAt = cursor;
    cursor += length;
    return { id: beat.id, panel: beat.panel, clause: beat.clause, startsAt, endsAt: cursor };
  });
};

export const BEATS: readonly Beat[] = buildBeats();

/** Storyboard panels chosen as hero frames for the calligram's key compositions. */
export const HERO_PANELS: readonly number[] = [1, 3, 5, 6];

export const beatById = (id: BeatId): Beat => {
  const beat = BEATS.find((candidate) => candidate.id === id);
  if (!beat) throw new Error(`unknown beat ${id}`);
  return beat;
};

const ease = (value: number): number => value * value * (3 - 2 * value);

export const segment = (value: number, from: number, to: number): number =>
  ease(clamp01((value - from) / (to - from)));

export const sampleKeys = (
  value: number,
  frames: readonly (readonly [number, number])[],
): number => {
  const first = frames[0];
  if (!first) return 0;
  if (value <= first[0]) return first[1];

  for (let index = 1; index < frames.length; index += 1) {
    const before = frames[index - 1];
    const after = frames[index];
    if (!before || !after) continue;
    if (value <= after[0]) {
      const t = ease(clamp01((value - before[0]) / (after[0] - before[0])));
      return before[1] + (after[1] - before[1]) * t;
    }
  }

  return frames[frames.length - 1]?.[1] ?? 0;
};

export interface FramePose {
  readonly beat: Beat;
  /** Navy dimming applied while Alice strains to see in the dark. */
  readonly darkDim: number;
  readonly envelope: number;
  /** Wall tile turns scrolled-top offset count; the tile repeats every 1. */
  readonly wallTurns: number;
  readonly panX: number;
  readonly panY: number;
  readonly zoom: number;
  readonly cameraTilt: number;
  readonly aliceY: number;
  readonly leanX: number;
  readonly aliceRotation: number;
  readonly jar: {
    readonly alpha: number;
    readonly shelfAlpha: number;
    readonly x: number;
    readonly y: number;
    readonly rotation: number;
    readonly scale: number;
    readonly reach: number;
  };
}

/** Pose of the whole shot at `elapsed` seconds into the loop. Pure and testable. */
export const frameAt = (elapsed: number): FramePose => {
  const at = Math.max(0, Math.min(elapsed, CINEMATIC_DURATION));
  const beat =
    BEATS.find((candidate) => at < candidate.endsAt) ?? BEATS[BEATS.length - 1] ?? BEATS[0];
  if (!beat) throw new Error('timeline has no beats');

  const fall = beatById('fall');
  const dark = beatById('dark');
  const sides = beatById('sides');
  const jarBeat = beatById('jar');
  const empty = beatById('empty');

  const WALL_SPEED = 0.25;
  const jarEndTurns = jarBeat.endsAt * WALL_SPEED;
  // Drift to the next whole turn so the closing frame rests with the tile
  // home: framed plates sit beside Alice instead of scrolling half away.
  const END_TURNS = Math.ceil(jarEndTurns);
  const driftSpeed =
    (END_TURNS - jarEndTurns) / Math.max(0.001, CINEMATIC_DURATION - jarBeat.endsAt);
  const wallTurns =
    at <= jarBeat.endsAt ? at * WALL_SPEED : jarEndTurns + (at - jarBeat.endsAt) * driftSpeed;

  const panX = sampleKeys(at, [
    [0, 0],
    [fall.endsAt, 0],
    [dark.startsAt + 1, -18],
    [dark.endsAt, 10],
    [sides.startsAt + 0.8, -110],
    [(sides.startsAt + sides.endsAt) / 2, 40],
    [sides.endsAt, 95],
    [jarBeat.endsAt, 40],
    [empty.startsAt, 20],
    [CINEMATIC_DURATION, 6],
  ]);
  const panY = sampleKeys(at, [
    [0, 0],
    [dark.startsAt + 0.8, 16],
    [dark.endsAt - 0.5, 26],
    [sides.startsAt + 1, 6],
    [jarBeat.endsAt, 2],
    [empty.startsAt + 0.8, -30],
    [CINEMATIC_DURATION - 0.4, -46],
    [CINEMATIC_DURATION, -42],
  ]);
  const sidesMid = sides.startsAt + (sides.endsAt - sides.startsAt) * 0.55;
  const zoom = sampleKeys(at, [
    [0, 1.045],
    [dark.endsAt, 1.05],
    // Gentler push-in: at 1.32 the wall letters loom larger than Alice (panel 3).
    [sidesMid, 1.2],
    [sides.endsAt, 1.18],
    [jarBeat.endsAt, 1.16],
    [empty.startsAt + 1, 1.3],
    [CINEMATIC_DURATION - 0.3, 1.38],
    [CINEMATIC_DURATION, 1.35],
  ]);
  const cameraTilt = sampleKeys(at, [
    [0, 0],
    [dark.endsAt, 0.01],
    [sides.endsAt, -0.012],
    [jarBeat.endsAt, 0],
    [CINEMATIC_DURATION, -0.02],
  ]);
  const aliceY = sampleKeys(at, [
    [0, 254],
    [fall.endsAt, 290],
    [dark.endsAt, 306],
    [sides.endsAt, 318],
    [CINEMATIC_DURATION, 326],
  ]);

  const leanX =
    10 * segment(at, sides.startsAt, sides.endsAt) +
    26 * segment(at, jarBeat.startsAt, jarBeat.startsAt + 2) -
    18 * segment(at, jarBeat.endsAt - 1, empty.startsAt + 0.5) +
    8 * segment(at, empty.startsAt, empty.endsAt);
  const spin = 0.11 * Math.sin(at * 0.85) * (1 - segment(at, fall.endsAt - 1, dark.endsAt));
  const aliceRotation =
    -0.03 +
    spin +
    0.1 * segment(at, sides.startsAt, sides.endsAt) -
    0.04 * segment(at, jarBeat.endsAt - 1, empty.startsAt + 0.5) +
    0.14 * segment(at, empty.startsAt, empty.startsAt + 1.4);

  const envelope = shotEnvelope(at, CINEMATIC_DURATION, 0.6, 0.8);

  const jarIn = segment(at, sides.endsAt - 1.2, jarBeat.startsAt + 0.8);
  const pull = segment(at, jarBeat.startsAt + 2, jarBeat.startsAt + 3.4);
  const tilt = segment(at, empty.startsAt, empty.startsAt + 1);
  const jarOut = segment(at, empty.endsAt - 0.5, empty.endsAt);
  const reach = segment(at, jarBeat.startsAt + 0.4, jarBeat.startsAt + 1.8);

  const darkDim =
    0.28 *
    segment(at, dark.startsAt, dark.startsAt + 1) *
    (1 - segment(at, dark.endsAt - 1, dark.endsAt));

  return {
    beat,
    darkDim,
    envelope,
    wallTurns,
    panX,
    panY,
    zoom,
    cameraTilt,
    aliceY,
    leanX,
    aliceRotation,
    jar: {
      alpha: envelope * jarIn * (1 - jarOut),
      shelfAlpha:
        envelope * jarIn * (1 - 0.85 * segment(at, jarBeat.startsAt + 2.6, empty.startsAt + 0.6)),
      // Smaller and fully in frame beside her hand (panel 5): at 0.94 the blank
      // centre became a white oval that swallowed the shelf and cropped at right.
      x: 664 - 34 * pull - 18 * tilt,
      y: 272 - 24 * pull + 88 * tilt,
      rotation: -0.12 * pull + 0.4 * tilt,
      scale: 0.86 - 0.1 * tilt,
      reach,
    },
  };
};
