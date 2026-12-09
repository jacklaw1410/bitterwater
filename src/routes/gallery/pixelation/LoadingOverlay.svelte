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
    <div class="progress-track" aria-hidden="true">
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
  }

  .progress-fill {
    height: 100%;
    background: var(--brand-400);
    transition: width 120ms linear;
  }

  .progress-value {
    font-variant-numeric: tabular-nums;
  }

  .pixel-grid {
    display: grid;
    grid-template-columns: repeat(6, var(--space-2));
    gap: var(--space-1);
    margin-top: var(--space-16);
  }

  .pixel-grid span {
    width: 100%;
    aspect-ratio: 1;
    border-radius: 2px;
  }

  /* Image processing: filled cells ripple left to right. */
  .loading-overlay[data-state="image"] .pixel-grid span {
    background: var(--brand-400);
    animation: pixel-scan 1.1s linear infinite;
    animation-delay: calc(var(--column) * 80ms);
  }

  .loading-overlay > p {
    font-family: var(--font-mono);
    font-size: var(--text-sm);
    color: var(--text-primary);
    margin-bottom: var(--space-16);
  }

  @keyframes pixel-scan {
    0%,
    100% {
      opacity: 0.3;
      transform: scaleY(0.55);
    }
    35% {
      opacity: 1;
      transform: scaleY(1);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .progress-fill {
      transition: none;
    }

    .pixel-grid span {
      animation: none;
    }

    .loading-overlay[data-state="image"] .pixel-grid span {
      opacity: 1;
    }
  }
</style>
