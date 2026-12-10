<script module lang="ts">
  export type LoadState = "module" | "image";
</script>

<script lang="ts">
  interface Props {
    /** Active loading phase. Omit or set undefined when the page is idle. */
    loadState?: LoadState;
    /** Module preparation progress from 0 to 100. Used only by the module state. */
    progress?: number;
  }

  let { loadState, progress = 0 }: Props = $props();

  const cells = Array.from({ length: 18 }, (_, index) => ({
    column: index % 6,
    row: Math.floor(index / 6),
  }));
  const clampedProgress = $derived(Math.min(100, Math.max(0, progress)));
  const displayProgress = $derived(
    clampedProgress >= 100 ? 100 : Math.min(99, Math.round(clampedProgress)),
  );
</script>

<div
  class={["loading-overlay", loadState ? "loading" : ""]}
  role="status"
  aria-live="polite"
  aria-atomic="true"
  aria-label="Pixelation status"
  data-state={loadState ?? "idle"}
>
  {#if loadState === "module"}
    <div class="progress-track" aria-hidden="true" data-complete={clampedProgress >= 100}>
      <div class="progress-fill" style={`width: ${clampedProgress}%`}></div>
    </div>
    <p>
      Preparing engine...
      <span class="progress-value" aria-hidden="true">{displayProgress}%</span>
    </p>
  {:else if loadState === "image"}
    <div class="pixel-grid" aria-hidden="true">
      {#each cells as cell}
        <span style={`--column: ${cell.column}; --row: ${cell.row}`}></span>
      {/each}
    </div>
    <p>Pixelating image...</p>
  {/if}
</div>

<style>
  .loading-overlay {
    background: var(--surface-overlay);
    display: none;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: var(--space-4);
    padding: var(--space-16);
    border-radius: var(--radius-lg);
  }

  .loading-overlay.loading {
    display: flex;
  }

  .progress-track {
    width: min(10rem, 60vw);
    height: var(--space-2);
    margin-top: var(--space-16);
    border: var(--stroke-thin) solid var(--border-default);
    border-radius: var(--radius-full);
    background: var(--surface-raised);
    overflow: hidden;
    animation: state-in 220ms var(--ease-ink) both;
    transition: border-color var(--duration-fast) var(--ease-in-out);
  }

  .progress-track[data-complete="true"] {
    border-color: var(--brand-400);
  }

  .progress-fill {
    position: relative;
    height: 100%;
    overflow: hidden;
    background: var(--brand-400);
    transition: width 120ms linear;
  }

  /* Sheen keeps the bar reading as live while the decaying tail moves slowly. */
  .progress-fill::after {
    content: "";
    position: absolute;
    inset: 0;
    background: linear-gradient(90deg, transparent, rgb(255 255 255 / 45%), transparent);
    transform: translateX(-100%);
    animation: progress-sheen 1.6s var(--ease-in-out) infinite;
    transition: opacity 150ms var(--ease-in-out);
  }

  .progress-track[data-complete="true"] .progress-fill::after {
    animation: none;
    opacity: 0;
  }

  .progress-value {
    font-variant-numeric: tabular-nums;
  }

  .pixel-grid {
    display: grid;
    grid-template-columns: repeat(6, var(--space-2));
    gap: var(--space-1);
    margin-top: var(--space-16);
    animation: state-in 220ms var(--ease-ink) both;
  }

  .pixel-grid span {
    width: 100%;
    aspect-ratio: 1;
    border-radius: 2px;
  }

  /* Image processing: cells ignite along a diagonal wave. */
  .loading-overlay[data-state="image"] .pixel-grid span {
    background: var(--brand-400);
    animation: pixel-ignite 1.1s var(--ease-in-out) infinite;
    animation-delay: calc((var(--column) + var(--row)) * 70ms);
  }

  .loading-overlay > p {
    font-family: var(--font-mono);
    font-size: var(--text-sm);
    color: var(--text-primary);
    margin-bottom: var(--space-16);
    animation: state-in 220ms var(--ease-ink) both;
  }

  @keyframes state-in {
    from {
      opacity: 0;
      transform: translateY(4px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }

  @keyframes progress-sheen {
    to {
      transform: translateX(100%);
    }
  }

  @keyframes pixel-ignite {
    0%,
    100% {
      opacity: 0.25;
      transform: scale(0.8);
    }
    40% {
      opacity: 1;
      transform: scale(1);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .progress-fill {
      transition: none;
    }

    .progress-fill::after {
      animation: none;
      opacity: 0;
    }

    .progress-track,
    .pixel-grid,
    .loading-overlay > p {
      animation: none;
    }

    .pixel-grid span {
      animation: none;
    }

    .loading-overlay[data-state="image"] .pixel-grid span {
      opacity: 1;
      transform: none;
    }
  }
</style>
