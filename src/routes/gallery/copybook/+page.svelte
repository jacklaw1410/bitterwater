<script lang="ts">
  import { onDestroy, onMount } from 'svelte';

  import Tape from '#lib/components/app/paper/Tape.svelte';

  import Notebook from './components/Notebook.svelte';
  import TiltControl from './components/TiltControl.svelte';
  import Transport from './components/Transport.svelte';
  import { DURATION, layoutPassage } from './writing';
  import { PASSAGE } from './passage';
  import { InkPlayer } from './player';

  const spread = layoutPassage(PASSAGE, { seed: 7 });
  const player = new InkPlayer();

  let time = $state(0);
  let playing = $state(false);
  let scrubbing = $state(false);
  let tilt = $state(18);
  let frame = 0;
  let last = 0;

  const ended = $derived(time >= DURATION);

  const tick = (now: number) => {
    if (!playing) return;
    const delta = (now - last) / 1000;
    last = now;

    if (!scrubbing) {
      const next = Math.min(DURATION, time + delta);
      time = next;
      if (next >= DURATION) {
        playing = false;
        return;
      }
    }

    frame = requestAnimationFrame(tick);
  };

  const play = () => {
    if (ended) time = 0;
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
    time = Math.min(DURATION, Math.max(0, value));
    if (ended) playing = false;
  };

  const commit = (value: number) => {
    time = Math.min(DURATION, Math.max(0, value));
    scrubbing = false;
    last = performance.now();
    if (ended) playing = false;
  };

  onMount(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      time = DURATION;
      playing = false;
    }
  });

  onDestroy(() => {
    if (frame) cancelAnimationFrame(frame);
  });
</script>

<svelte:head>
  <title>Bitter Water - Copybook</title>
</svelte:head>

<h1>Copybook</h1>

<p>
  A short passage written across one and a half pages. Every stroke is projected onto the curved
  paper, so the hand follows the page instead of floating above it.
</p>

<div class="experiment-sheet">
  <Tape side="left" />
  <Tape side="right" rotate={2.5} />

  <Notebook pages={spread.pages} {player} {time} {tilt} />

  <div class="controls">
    <Transport
      {time}
      duration={DURATION}
      {playing}
      {ended}
      ontoggle={toggle}
      onseek={seek}
      oncommit={commit}
    />
    <TiltControl bind:value={tilt} />
  </div>
</div>

<p class="sr-only">{PASSAGE.join(' ')}</p>

<style>
  .controls {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: center;
    gap: var(--space-3) var(--space-4);
    padding: 0 var(--space-4) var(--space-6);
    padding-top: var(--space-4);
    border-top: 1px solid color-mix(in srgb, var(--border-default) 24%, transparent);
  }

  .sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
</style>
