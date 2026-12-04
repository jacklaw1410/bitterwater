<script lang="ts">
  interface Stage {
    id: string;
    label: string;
  }

  const ACTIVATION_OFFSET = 32;
  const BOTTOM_TOLERANCE = 2;

  let { stages }: { stages: Stage[] } = $props();

  let active = $state<string>();
  let currentStage = $derived(active ?? stages[0].id);
  let rail = $state<HTMLElement>();

  function update() {
    if (!rail) return;

    const line = rail.getBoundingClientRect().bottom + ACTIVATION_OFFSET;
    let current = stages[0].id;

    for (const stage of stages) {
      const element = document.getElementById(stage.id);
      if (element && element.getBoundingClientRect().top <= line) {
        current = stage.id;
      }
    }

    const scrollable =
      document.documentElement.scrollHeight > window.innerHeight + BOTTOM_TOLERANCE;
    const atBottom =
      window.scrollY + window.innerHeight >=
      document.documentElement.scrollHeight - BOTTOM_TOLERANCE;
    active = scrollable && atBottom ? stages[stages.length - 1].id : current;
  }
</script>

<svelte:window onscroll={update} onresize={update} />

<nav class="stage-rail" aria-label="Pixelation stages" bind:this={rail}>
  {#each stages as stage (stage.id)}
    <a
      href={`#${stage.id}`}
      class:active={currentStage === stage.id}
      aria-current={currentStage === stage.id ? "location" : undefined}
    >
      {stage.label}
    </a>
  {/each}
</nav>

<style>
  .stage-rail {
    position: sticky;
    top: 0;
    z-index: var(--z-dropdown);
    display: flex;
    gap: var(--space-2);
    width: 100%;
    min-height: var(--space-12);
    box-sizing: border-box;
    margin-top: var(--space-4);
    padding: var(--space-1) var(--space-2);
    overflow-x: auto;
    background: var(--surface-default);
    border-block: var(--stroke-thin) solid var(--border-default);
  }

  .stage-rail a {
    position: relative;
    display: inline-flex;
    flex: none;
    align-items: center;
    box-sizing: border-box;
    min-height: 2.5rem;
    padding-inline: var(--space-2);
    border: var(--stroke-thin) solid transparent;
    border-radius: var(--radius-sm);
    color: var(--text-secondary);
    font-family: var(--font-mono);
    font-size: var(--text-sm);
    text-decoration: none;
    white-space: nowrap;
    transition:
      background-color 160ms ease,
      border-color 160ms ease,
      color 160ms ease;
  }

  .stage-rail a.active {
    background: var(--brand-100);
    border-color: var(--border-default);
    color: var(--text-primary);
  }

  /* Keep a 44px touch target around the smaller visual button. */
  .stage-rail a::before {
    content: "";
    position: absolute;
    inset-block: -2px;
    inset-inline: 0;
  }

  .stage-rail a:focus-visible {
    outline: var(--stroke) solid var(--text-primary);
    outline-offset: 2px;
  }

  @media (max-width: 640px) {
    .stage-rail {
      gap: var(--space-1);
      padding: var(--space-0) var(--space-2);
      min-height: calc(var(--space-10) + var(--space-1));
    }

    .stage-rail a {
      padding-inline: var(--space-1);
      font-size: var(--text-xs);
    }
  }
</style>
