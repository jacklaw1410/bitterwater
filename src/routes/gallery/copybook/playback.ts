/** Letters per second at the first stroke, matching a hand settling onto the page. */
const START_RATE = 1.5;
/** Share of the passage over which the hand accelerates to full speed. */
const WARM_UP = 0.3;

/** Where playback sits in its cycle. */
export type PlaybackPhase = 'idle' | 'playing' | 'ended';

/** Transport state for one fixed-length passage. Transitions are pure: each returns a new state. */
export interface PlaybackState {
  duration: number;
  /** Drawn letters per second when the hand reaches full speed. */
  rate: number;
  time: number;
  phase: PlaybackPhase;
  scrubbing: boolean;
  reduced: boolean;
}

/** Start a passage at the beginning, or at the end when motion is reduced. */
export const createPlayback = (
  duration: number,
  rate: number,
  { reduced = false }: { reduced?: boolean } = {},
): PlaybackState => ({
  duration,
  rate,
  time: reduced ? duration : 0,
  phase: reduced ? 'ended' : 'playing',
  scrubbing: false,
  reduced,
});

/** Accessible name for the toggle in each phase. */
export const playbackLabel = (phase: PlaybackPhase): string =>
  phase === 'ended'
    ? 'Replay the writing'
    : phase === 'playing'
      ? 'Pause the writing'
      : 'Play the writing';

const clampTime = (state: PlaybackState, value: number) =>
  Math.min(state.duration, Math.max(0, value));

/** Seconds of passage time per real second: slow at the first stroke, full speed after warm-up. */
const paceAt = (state: PlaybackState) => {
  const progress = state.duration > 0 ? state.time / state.duration : 1;
  const warm = Math.min(1, Math.max(0, progress / WARM_UP));
  const eased = warm * warm * (3 - 2 * warm);
  const floor = state.rate > 0 ? START_RATE / state.rate : 1;
  return floor + (1 - floor) * eased;
};

/** Advance a playing passage by a real-time delta; paused and scrubbing states stay put. */
export const tickPlayback = (state: PlaybackState, deltaSeconds: number): PlaybackState => {
  if (state.phase !== 'playing' || state.scrubbing) return state;
  const time = Math.min(state.duration, state.time + deltaSeconds * paceAt(state));
  return { ...state, time, phase: time >= state.duration ? 'ended' : 'playing' };
};

/** Press the toggle: start, pause, replay from the end, or hold the finished frame when reduced. */
export const togglePlayback = (state: PlaybackState): PlaybackState => {
  if (state.reduced) return { ...state, time: state.duration, phase: 'ended', scrubbing: false };
  if (state.phase === 'ended') return { ...state, time: 0, phase: 'playing' };
  return { ...state, phase: state.phase === 'playing' ? 'idle' : 'playing' };
};

/** Drag the scrubber: preview the frame without advancing, ending playback at the final frame. */
export const seekPlayback = (state: PlaybackState, value: number): PlaybackState => {
  const time = clampTime(state, value);
  return {
    ...state,
    time,
    scrubbing: true,
    phase: time >= state.duration ? 'ended' : state.phase,
  };
};

/** Release the scrubber: resume advancing from the previewed frame unless the passage ended. */
export const commitSeek = (state: PlaybackState, value: number): PlaybackState => {
  const time = clampTime(state, value);
  return {
    ...state,
    time,
    scrubbing: false,
    phase: time >= state.duration ? 'ended' : state.phase,
  };
};

/** Apply a reduced-motion preference: show the finished frame; restoring motion keeps the frame. */
export const setReducedMotion = (state: PlaybackState, reduced: boolean): PlaybackState =>
  reduced
    ? { ...state, reduced: true, time: state.duration, phase: 'ended', scrubbing: false }
    : { ...state, reduced: false };
