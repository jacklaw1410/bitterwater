<script lang="ts">
  import Tape from '#lib/components/app/paper/Tape.svelte';

  import CalligramStage from './components/CalligramStage.svelte';
  import { BEATS, CINEMATIC_DURATION } from './timeline';

  const beatNames = BEATS.map((beat) => beat.id).join(', ');

  let paused = $state(false);
  let grain = $state(2);
</script>

<svelte:head>
  <title>Calligram: Down the Rabbit-Hole | Bitter Water</title>
  <meta
    name="description"
    content="Alice's fall down the rabbit hole, drawn entirely in the words of the passage: a text well of cupboards, book-shelves, maps and pictures, laid out with Pretext."
  />
</svelte:head>

<h1>Down the Rabbit-Hole</h1>

<div class="experiment-sheet calligram-sheet">
  <Tape side="right" rotate={1.2} />

  <div class="controls">
    <button
      type="button"
      class="control-button"
      aria-pressed={paused}
      onclick={() => (paused = !paused)}
    >
      {paused ? 'Play' : 'Pause'}
    </button>

    <label class="grain-control">
      <span>Contour grain</span>
      <span class="grain-end" aria-hidden="true">fine</span>
      <input
        type="range"
        min="1"
        max="4"
        step="0.1"
        bind:value={grain}
        aria-label="Contour grain"
        title="Rebuild the contour text at a different size and density"
      />
      <span class="grain-end" aria-hidden="true">coarse</span>
      <output>{grain.toFixed(1)}</output>
    </label>
  </div>

  <CalligramStage {paused} {grain} />

  <p class="intro">
    A calligram holds a passage inside the shape its words describe. Pretext measures every line,
    then bends it along Alice's contours and the walls of the well. The film runs {CINEMATIC_DURATION}
    seconds — one slow reading of the paragraph, in five beats ({beatNames}) — from the first fall
    to the empty marmalade jar and a close push-in. Every word the picture is made of comes from
    the passage itself. Drag contour grain to rebuild the engraving at a different text size and
    density.
  </p>

  <p class="source">
    Lewis Carroll, <cite>Alice’s Adventures in Wonderland</cite>, 1865. Public domain.
  </p>
</div>

<style>
  .calligram-sheet {
    position: relative;
    padding: var(--space-6);
  }

  .controls {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: var(--space-4);
    margin-bottom: var(--space-4);
  }

  .grain-control {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    color: var(--text-secondary);
    font-family: var(--font-mono);
    font-size: var(--text-xs);
  }

  .grain-control input {
    width: 148px;
    accent-color: var(--ink-800);
    cursor: pointer;
  }

  .grain-control output {
    min-width: 2.5ch;
    color: var(--text-primary);
    font-variant-numeric: tabular-nums;
  }

  .control-button {
    padding: var(--space-1) var(--space-4);
    border: 1.5px solid var(--border-strong);
    border-radius: var(--radius-md);
    background: transparent;
    color: var(--text-primary);
    font-family: var(--font-sans);
    font-size: var(--text-sm);
    line-height: 1.6;
    cursor: pointer;
    transition:
      transform 160ms ease,
      background-color 160ms ease,
      color 160ms ease;
  }

  .control-button:hover {
    background: var(--paper-100);
  }

  .control-button:active {
    transform: scale(0.97);
  }

  .control-button:focus-visible {
    outline: 2px solid var(--focus-ring, var(--ink-800));
    outline-offset: 3px;
  }

  .grain-end {
    color: var(--text-muted);
  }

  .intro {
    margin-top: var(--space-4);
  }

  .source {
    margin-top: var(--space-3);
    font-family: var(--font-mono);
    font-size: var(--text-xs);
    color: var(--text-secondary);
  }

  @media (max-width: 640px) {
    .calligram-sheet {
      padding: var(--space-4);
    }

    .controls {
      flex-wrap: wrap;
      justify-content: flex-start;
      margin-bottom: var(--space-3);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .control-button {
      transition: none;
    }

    .control-button:active {
      transform: none;
    }
  }
</style>
