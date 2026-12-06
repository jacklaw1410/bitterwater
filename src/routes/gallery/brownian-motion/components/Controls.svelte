<script lang="ts">
  import PlayPauseToggle from '#lib/components/app/PlayPauseToggle.svelte';
  import Button from '#lib/components/ui/button/Button.svelte';

  const SIZE_OPTIONS = [400, 500, 600, 800, 1000, 1200] as const;

  type Props = {
    particleCount: number;
    speed: number;
    playing: boolean;
    width: number;
    height: number;
    onreset: () => void;
  };

  let {
    particleCount = $bindable(100),
    speed = $bindable(2),
    playing = $bindable(true),
    width = $bindable(800),
    height = $bindable(500),
    onreset,
  }: Props = $props();
</script>

<div class="controls" role="group" aria-label="Controls">
  <div class="toolbar" role="group" aria-label="Playback and canvas size">
    <PlayPauseToggle bind:playing />
    <Button variant="secondary" size="sm" onclick={onreset}>Reset</Button>

    <div class="size-fields">
      <label class="size-field">
        <span class="field-label">Width</span>
        <select class="size-select" bind:value={width} aria-label="Canvas width">
          {#each SIZE_OPTIONS as option (option)}
            <option value={option}>{option}</option>
          {/each}
        </select>
      </label>
      <label class="size-field">
        <span class="field-label">Height</span>
        <select class="size-select" bind:value={height} aria-label="Canvas height">
          {#each SIZE_OPTIONS as option (option)}
            <option value={option}>{option}</option>
          {/each}
        </select>
      </label>
    </div>
  </div>

  <div class="layer" role="group" aria-label="Motion sliders">
    <label class="slider-field">
      <span class="field-head">
        <span class="field-label">Particles</span>
        <output>{particleCount}</output>
      </span>
      <input
        type="range"
        bind:value={particleCount}
        min={10}
        max={500}
        aria-label="Number of particles"
      />
    </label>

    <label class="slider-field">
      <span class="field-head">
        <span class="field-label">Speed</span>
        <output>{speed.toFixed(1)}</output>
      </span>
      <input
        type="range"
        bind:value={speed}
        min={0.5}
        max={10}
        step={0.1}
        aria-label="Particle speed"
      />
    </label>
  </div>
</div>

<style>
  .controls {
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
    margin-bottom: 1rem;
  }

  .toolbar {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: var(--space-3);
  }

  .size-fields {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: var(--space-3);
  }

  .size-field {
    display: flex;
    align-items: center;
    gap: var(--space-2);
  }

  .field-label {
    font-family: var(--font-mono);
    font-size: var(--text-xs);
    letter-spacing: 0.04em;
    text-transform: uppercase;
    color: var(--text-secondary);
  }

  .size-select {
    min-height: 2.25rem;
    padding-block: 0;
    padding-inline: var(--space-2) var(--space-3);
    border-radius: var(--sketch-radius);
    font-family: var(--font-mono);
    font-size: var(--text-sm);
  }

  .layer {
    display: grid;
    gap: var(--space-3);
    align-items: start;
  }

  .slider-field {
    display: flex;
    flex-direction: column;
    gap: var(--space-1);
    min-width: 0;
  }

  .field-head {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: var(--space-2);
  }

  .field-head output {
    font-family: var(--font-mono);
    font-size: var(--text-sm);
    font-variant-numeric: tabular-nums;
  }

  input[type='range'] {
    width: 100%;
    min-width: 0;
  }

  @media (min-width: 768px) {
    .toolbar {
      flex-wrap: nowrap;
    }

    .size-fields {
      margin-inline-start: auto;
      flex-wrap: nowrap;
    }

    .layer {
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: var(--space-4);
    }
  }

  @media (max-width: 600px) {
    .toolbar,
    .size-fields {
      gap: var(--space-2);
    }

    .toolbar :global(.ui-button),
    .size-select {
      min-height: 44px;
    }

    .layer {
      gap: var(--space-2);
    }
  }
</style>
