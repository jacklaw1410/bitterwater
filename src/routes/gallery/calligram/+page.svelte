<script lang="ts">
  import Tape from '#lib/components/app/paper/Tape.svelte';

  import CalligramStage from './components/CalligramStage.svelte';
  import type { VariantId } from './scene';

  const options: { id: VariantId; label: string; hint: string }[] = [
    { id: 'readable', label: 'Readable', hint: 'One sentence, large type' },
    { id: 'cinematic', label: 'Cinematic', hint: 'Dense texture, unreadable' },
  ];

  let variant = $state<VariantId>('readable');
  let paused = $state(false);
</script>

<svelte:head>
  <title>Calligram: Down the Rabbit-Hole | Bitter Water</title>
  <meta
    name="description"
    content="Alice's fall set as a calligram, laid out line by line with Pretext."
  />
</svelte:head>

<h1>Down the Rabbit-Hole</h1>
<p>
  A calligram holds a passage inside the shape its words describe. Pretext measures every line, then
  drops it into a slot carved from the keyhole silhouette. The shot loops every five seconds.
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

  <CalligramStage {variant} {paused} />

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
