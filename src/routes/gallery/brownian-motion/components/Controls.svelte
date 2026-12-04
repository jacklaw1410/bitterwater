<script lang="ts">
  import PlayPauseToggle from '#lib/components/app/PlayPauseToggle.svelte';
  import Button from '#lib/components/ui/button/Button.svelte';

  type Props = {
    particleCount: number;
    speed: number;
    particleSize: number;
    particleColor: string;
    showTrails: boolean;
    playing: boolean;
    width: number;
    height: number;
    onreset: () => void;
  };

  let {
    particleCount = $bindable(100),
    speed = $bindable(2),
    particleSize = $bindable(2),
    particleColor = $bindable('#000000'),
    showTrails = $bindable(true),
    playing = $bindable(true),
    width = $bindable(800),
    height = $bindable(600),
    onreset,
  }: Props = $props();
</script>

<div class="controls" role="group" aria-label="Controls">
  <div class="layer playback" role="group" aria-label="Playback and canvas size">
    <PlayPauseToggle bind:playing />
    <Button variant="secondary" size="sm" onclick={onreset}>Reset</Button>
    <label>
      Width:
      <input type="number" bind:value={width} min={100} max={2000} aria-label="Canvas width" />
    </label>
    <label>
      Height:
      <input type="number" bind:value={height} min={100} max={2000} aria-label="Canvas height" />
    </label>
  </div>

  <div class="tuning">
    <div class="layer sliders" role="group" aria-label="Motion sliders">
      <label>
        Particles: {particleCount}
        <input
          type="range"
          bind:value={particleCount}
          min={10}
          max={500}
          aria-label="Number of particles"
        />
      </label>

      <label>
        Speed: {speed.toFixed(1)}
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

    <div class="layer details" role="group" aria-label="Appearance">
      <label>
        Size: {particleSize}
        <input type="range" bind:value={particleSize} min={1} max={6} aria-label="Particle size" />
      </label>

      <label>
        Color:
        <input type="color" bind:value={particleColor} aria-label="Particle color" />
      </label>

      <label>
        Trails:
        <input type="checkbox" bind:checked={showTrails} aria-label="Show trails" />
      </label>
    </div>
  </div>
</div>

<style>
  .controls {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-4);
    margin-bottom: 1rem;
  }

  .tuning {
    display: flex;
    flex: 1 1 auto;
    flex-wrap: nowrap;
    align-items: center;
    gap: var(--space-4);
    min-width: 0;
  }

  .layer {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    min-width: 0;
  }

  .layer label {
    display: flex;
    align-items: center;
    gap: var(--space-1);
    min-width: 0;
    white-space: nowrap;
  }

  .layer label:has(input[type='range']) {
    flex: 1 1 9rem;
  }

  .layer input[type='range'] {
    flex: 1;
    min-width: 0;
  }

  .layer input,
  .layer :global(.ui-button) {
    box-sizing: border-box;
  }

  @media (max-width: 600px) {
    .controls {
      display: grid;
      gap: var(--space-1);
    }

    .tuning {
      display: contents;
    }

    .layer {
      width: 100%;
      gap: var(--space-1);
      font-size: var(--text-sm);
    }

    .layer label {
      min-height: 44px;
    }

    .layer label:has(input[type='range']) {
      flex: 1 1 0;
    }

    .layer :global(.ui-button),
    .layer input {
      min-height: 44px;
      margin: 0;
    }

    .layer :global(.ui-button) {
      min-width: 44px;
    }

    .layer input[type='number'] {
      width: 5rem;
    }

    .layer input[type='color'] {
      width: 44px;
      padding: 0;
    }

    .layer input[type='checkbox'] {
      flex: 0 0 auto;
      width: 44px;
      height: 44px;
    }

    .layer.playback label {
      flex-direction: column;
      align-items: flex-start;
      justify-content: center;
      gap: 0;
      line-height: var(--line-height-tight);
    }
  }

  @media (max-width: 360px) {
    .layer.playback {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }

    .layer.playback input[type='number'] {
      width: 100%;
      min-width: 0;
    }

    .layer label:has(input[type='range']) {
      flex-direction: column;
      align-items: stretch;
      justify-content: center;
      gap: 0;
      line-height: var(--line-height-tight);
    }
  }
</style>
