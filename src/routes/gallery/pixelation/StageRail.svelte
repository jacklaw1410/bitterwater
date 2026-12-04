<script lang="ts">
  interface Stage {
    id: string;
    label: string;
  }

  let { stages }: { stages: Stage[] } = $props();

  let active = $state<string>();
  let rail: HTMLElement | undefined = $state();

  $effect(() => {
    const update = () => {
      if (!rail) return;
      const line = rail.getBoundingClientRect().bottom + 16;
      let current = stages[0].id;

      for (const stage of stages) {
        const element = document.getElementById(stage.id);
        if (element && element.getBoundingClientRect().top <= line) {
          current = stage.id;
        }
      }

      const atBottom =
        window.scrollY + window.innerHeight >=
        document.documentElement.scrollHeight - 2;
      active = atBottom ? stages[stages.length - 1].id : current;
    };

    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);

    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  });
</script>

<nav class="stage-rail" aria-label="Pixelation stages" bind:this={rail}>
  {#each stages as stage (stage.id)}
    <a
      href={`#${stage.id}`}
      class:active={active === stage.id}
      aria-current={active === stage.id ? "location" : undefined}
      onclick={() => (active = stage.id)}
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
    box-sizing: border-box;
    margin-top: var(--space-4);
    padding: var(--space-2);
    overflow-x: auto;
    background: var(--surface-default);
    border-block: var(--stroke-thin) solid var(--border-default);
  }

  .stage-rail a {
    display: inline-flex;
    flex: none;
    align-items: center;
    min-height: 44px;
    padding-inline: var(--space-3);
    border: var(--stroke-thin) solid transparent;
    border-radius: var(--radius-sm);
    color: var(--text-secondary);
    font-family: var(--font-mono);
    font-size: var(--text-sm);
    text-decoration: none;
    white-space: nowrap;
  }

  .stage-rail a.active {
    background: var(--brand-100);
    border-color: var(--border-default);
    color: var(--text-primary);
    font-weight: var(--font-medium);
  }

  .stage-rail a:focus-visible {
    outline: var(--stroke) solid var(--text-primary);
    outline-offset: 2px;
  }
</style>
