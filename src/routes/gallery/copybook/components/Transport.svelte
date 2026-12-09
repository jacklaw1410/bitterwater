<script lang="ts">
  import { onDestroy, onMount } from 'svelte';

  import Button from '#lib/components/ui/button/Button.svelte';

  let {
    time = $bindable(0),
    duration,
    rate,
  }: {
    time?: number;
    duration: number;
    /** Drawn letters per second when the hand reaches full speed. */
    rate: number;
  } = $props();

  /** Letters per second at the first stroke, matching a hand settling onto the page. */
  const START_RATE = 1.5;
  /** Share of the passage over which the hand accelerates to full speed. */
  const WARM_UP = 0.3;

  let playing = $state(false);
  let scrubbing = $state(false);
  let reduced = $state(false);
  let frame = 0;
  let last = 0;

  const ended = $derived(time >= duration);
  const label = $derived(
    ended ? 'Replay the writing' : playing ? 'Pause the writing' : 'Play the writing',
  );
  const phase = $derived(ended ? 'ended' : playing ? 'playing' : 'idle');

  const tick = (now: number) => {
    if (!playing) return;
    const delta = (now - last) / 1000;
    last = now;

    if (!scrubbing) {
      // A hand settles, accelerates, then holds full speed for the rest of the passage.
      const progress = duration > 0 ? time / duration : 1;
      const warm = Math.min(1, Math.max(0, progress / WARM_UP));
      const eased = warm * warm * (3 - 2 * warm);
      const floor = rate > 0 ? START_RATE / rate : 1;
      const pace = floor + (1 - floor) * eased;
      const next = Math.min(duration, time + delta * pace);
      time = next;
      if (next >= duration) {
        playing = false;
        return;
      }
    }

    frame = requestAnimationFrame(tick);
  };

  const play = () => {
    playing = true;
    last = performance.now();
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(tick);
  };

  const pause = () => {
    playing = false;
    cancelAnimationFrame(frame);
  };

  const toggle = () => {
    if (reduced) {
      time = duration;
      playing = false;
      return;
    }

    if (ended) {
      time = 0;
      play();
    } else if (playing) {
      pause();
    } else {
      play();
    }
  };

  const seek = (value: number) => {
    scrubbing = true;
    time = Math.min(duration, Math.max(0, value));
    if (ended) playing = false;
  };

  const commit = (value: number) => {
    time = Math.min(duration, Math.max(0, value));
    scrubbing = false;
    last = performance.now();
    if (ended) playing = false;
  };

  onMount(() => {
    reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) time = duration;
  });

  onDestroy(() => {
    if (frame) cancelAnimationFrame(frame);
  });
</script>

<div class="transport" role="group" aria-label="Writing playback" data-playback data-state={phase}>
  <Button variant="ghost" size="sm" onclick={toggle} aria-label={label} data-thumbnail-play>
    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      {#if ended}
        <path d="M12 5V2L7 6l5 4V7a5 5 0 1 1-5 5H5a7 7 0 1 0 7-7z" />
      {:else if playing}
        <path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z" />
      {:else}
        <path d="M8 5v14l11-7z" />
      {/if}
    </svg>
  </Button>

  <input
    class="scrub"
    type="range"
    min="0"
    max={duration}
    step="0.01"
    value={time}
    oninput={(event) => seek(Number(event.currentTarget.value))}
    onchange={(event) => commit(Number(event.currentTarget.value))}
    aria-label="Seek through the writing"
    aria-valuetext="{time.toFixed(1)} seconds of {duration}"
    style="--progress: {duration > 0 ? time / duration : 0}"
  />

  <span class="visually-hidden" aria-live="polite">{ended ? 'Writing complete' : ''}</span>
</div>

<style>
  .transport {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    min-width: 0;
  }

  .scrub {
    width: clamp(120px, 22vw, 260px);
    accent-color: var(--text-primary);
    cursor: pointer;
  }
</style>
