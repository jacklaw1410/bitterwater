<script lang="ts">
  type Props = {
    totalDarts: number;
    dartsInsideCircle: number;
  };

  let { totalDarts, dartsInsideCircle }: Props = $props();

  const proportionInCircle = $derived(totalDarts > 0 ? dartsInsideCircle / totalDarts : null);
  const piEstimation = $derived(proportionInCircle === null ? null : 4 * proportionInCircle);
</script>

<div class="statistics">
  <dl class="stats-list" aria-label="Live estimate">
    <div class="stat">
      <dt>Darts inside circle</dt>
      <dd class="fraction" data-testid="darts-fraction">
        <span data-testid="darts-inside">{dartsInsideCircle}</span>
        <span class="slash" aria-hidden="true">/</span>
        <span data-testid="darts-total">{totalDarts}</span>
      </dd>
      <dd class="share" data-testid="darts-share">
        {#if proportionInCircle === null}
          —
        {:else}
          {(proportionInCircle * 100).toFixed(4)}%
        {/if}
      </dd>
    </div>

    <div class="stat">
      <dt>Estimated π</dt>
      <dd class="estimate" data-testid="pi-estimate">
        {piEstimation === null ? '—' : piEstimation.toFixed(6)}
      </dd>
    </div>
  </dl>

  {#if proportionInCircle === null}
    <p class="note">No darts thrown yet.</p>
  {/if}
</div>

<style>
  .statistics {
    display: grid;
    gap: var(--space-6);
    align-content: center;
    justify-self: center;
    width: min(26rem, 100%);
    min-width: 0;
  }

  .stats-list {
    display: grid;
    gap: var(--space-6);
    min-width: 0;
    margin: 0;
  }

  .stat {
    display: grid;
    gap: var(--space-1);
    min-width: 0;
  }

  .stat + .stat {
    padding-top: var(--space-5);
    border-top: var(--border-width-thin) dashed var(--border-default);
  }

  dt {
    font-size: var(--text-sm);
    color: var(--text-secondary);
  }

  dd {
    margin: 0;
  }

  .fraction,
  .estimate {
    font-family: var(--font-mono);
    font-variant-numeric: tabular-nums;
    font-weight: var(--font-medium);
    color: var(--text-primary);
    line-height: var(--line-height-tight);
    overflow-wrap: anywhere;
  }

  .fraction {
    font-size: clamp(var(--text-xl), 2.5vw, var(--text-4xl));
  }

  .slash {
    padding-inline: 0.12em;
    color: var(--text-secondary);
  }

  .share {
    font-family: var(--font-mono);
    font-variant-numeric: tabular-nums;
    font-size: var(--text-base);
    color: var(--text-secondary);
  }

  .estimate {
    font-size: clamp(var(--text-4xl), 3.4vw, 3.5rem);
  }

  .note {
    margin: 0;
    font-size: var(--text-sm);
    color: var(--text-secondary);
  }

  @media (min-width: 880px) {
    .statistics {
      justify-self: stretch;
      width: 100%;
      padding-left: var(--space-8);
      border-left: var(--border-width-thin) dashed var(--border-default);
    }
  }
</style>
