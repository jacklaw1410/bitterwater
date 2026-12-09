<script lang="ts">
  import Tape from '#lib/components/app/paper/Tape.svelte';

  import CalligramStage from './components/CalligramStage.svelte';
  import type { VariantId } from './scene';

  const options: { id: VariantId; label: string; hint: string }[] = [
    { id: 'readable', label: 'Readable', hint: 'One passage, large type, keyhole' },
    { id: 'cinematic', label: 'Cinematic', hint: 'Sixteen-second fall down a brick-text well to a close final shot' },
  ];

  let variant = $state<VariantId>('readable');
  let paused = $state(false);
  let grain = $state(3);
</script>

<svelte:head>
  <title>Calligram: Down the Rabbit-Hole | Bitter Water</title>
  <meta
    name="description"
    content="Alice's fall drawn in text: a keyhole calligram and an endless well of words, laid out with Pretext."
  />
</svelte:head>

<h1>Down the Rabbit-Hole</h1>
<p>
  A calligram holds a passage inside the shape its words describe. Pretext measures every line, then
  sets it into the keyhole or bends it along Alice's contours and the walls of the well. The
  cinematic wall is one seamless tile, so it can fall forever without a cut. Its sixteen seconds
  move through four beats: the slow fall, the turn toward the shelves and framed plates, the empty
  marmalade jar, and a close push-in. Drag contour grain to rebuild the cinematic at a different
  text size and density. The readable keyhole loops every 4.8 seconds.
</p>

<div class="experiment-sheet calligram-sheet">
  <Tape side="right" rotate={2.5} />

  <div class="variant-switch" role="group" aria-label="Text density">
    {#each options as option (option.id)}
      <button
        type="button"
        class="variant"
        class:active={variant === option.id}
        aria-pressed={variant === option.id}
        title={option.hint}
        onclick={() => (variant = option.id)}
      >
        {option.label}
      </button>
    {/each}

    <button
      type="button"
      class="variant"
      aria-pressed={paused}
      onclick={() => (paused = !paused)}
    >
      {paused ? 'Play' : 'Pause'}
    </button>
  </div>

  <div class="grain-row">
    <label class="grain-control">
      <span>Contour grain</span>
      <input
        type="range"
        min="1"
        max="4"
        step="0.1"
        bind:value={grain}
        title="Rebuild the cinematic contour text at a different size and density"
      />
      <output>{grain.toFixed(1)}</output>
    </label>
  </div>

  <CalligramStage {variant} {paused} {grain} />

  <p class="source">
    Lewis Carroll, <cite>Alice’s Adventures in Wonderland</cite>, 1865. Public domain.
  </p>
</div>

<style>
  .calligram-sheet {
    position: relative;
    padding: var(--space-6);
  }

  .variant-switch {
    display: flex;
    justify-content: flex-end;
    gap: var(--space-2);
    margin-bottom: var(--space-4);
  }

  .grain-row {
    display: flex;
    justify-content: flex-end;
    margin: calc(-1 * var(--space-2)) 0 var(--space-4);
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

  .variant {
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

  .variant:hover {
    background: var(--paper-100);
  }

  .variant:active {
    transform: scale(0.97);
  }

  .variant:focus-visible {
    outline: 2px solid var(--focus-ring, var(--ink-800));
    outline-offset: 3px;
  }

  .variant.active {
    background: var(--ink-800);
    color: var(--paper-50);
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

    .variant-switch {
      justify-content: flex-start;
      margin-bottom: var(--space-3);
    }

    .grain-row {
      justify-content: flex-start;
      margin-top: calc(-1 * var(--space-1));
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .variant {
      transition: none;
    }

    .variant:active {
      transform: none;
    }
  }
</style>
