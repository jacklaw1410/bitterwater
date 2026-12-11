<script lang="ts">
  import { untrack } from 'svelte';

  import Button from '#lib/components/ui/button/Button.svelte';

  import {
    commitSeek,
    createPlayback,
    playbackLabel,
    seekPlayback,
    setReducedMotion,
    tickPlayback,
    togglePlayback,
  } from '../playback';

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

  // Duration and rate are fixed for the life of the page, so capture them once.
  let playback = $state(untrack(() => createPlayback(duration, rate)));

  const label = $derived(playbackLabel(playback.phase));

  // The bound time is the machine's output; the machine never reads it back.
  $effect(() => {
    time = playback.time;
  });

  // Reduced motion shows the finished spread, and toggling it later still applies.
  $effect(() => {
    const query = matchMedia('(prefers-reduced-motion: reduce)');
    const apply = () => untrack(() => (playback = setReducedMotion(playback, query.matches)));
    apply();
    query.addEventListener('change', apply);
    return () => query.removeEventListener('change', apply);
  });

  // One animation loop drives the machine while it plays; settling or scrubbing keeps it mounted.
  $effect(() => {
    if (playback.phase !== 'playing') return;

    let frame = 0;
    let last = performance.now();
    const step = (now: number) => {
      const delta = (now - last) / 1000;
      last = now;
      playback = tickPlayback(playback, delta);
      if (playback.phase === 'playing') frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  });
</script>

<div class="transport" role="group" aria-label="Writing playback" data-playback data-state={playback.phase}>
  <Button variant="ghost" size="sm" onclick={() => (playback = togglePlayback(playback))} aria-label={label}>
    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      {#if playback.phase === 'ended'}
        <path d="M12 5V2L7 6l5 4V7a5 5 0 1 1-5 5H5a7 7 0 1 0 7-7z" />
      {:else if playback.phase === 'playing'}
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
    value={playback.time}
    oninput={(event) => (playback = seekPlayback(playback, Number(event.currentTarget.value)))}
    onchange={(event) => (playback = commitSeek(playback, Number(event.currentTarget.value)))}
    aria-label="Seek through the writing"
    aria-valuetext="{playback.time.toFixed(1)} seconds of {duration}"
    style="--progress: {duration > 0 ? playback.time / duration : 0}"
  />

  <span class="visually-hidden" aria-live="polite">{playback.phase === 'ended' ? 'Writing complete' : ''}</span>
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
