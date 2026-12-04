<script lang="ts">
  import { onMount } from "svelte";

  interface Stage {
    id: string;
    label: string;
  }

  const ACTIVATION_OFFSET = 16;
  const BOTTOM_TOLERANCE = 2;

  let { stages }: { stages: Stage[] } = $props();

  let active = $state<string>();
  let rail: HTMLElement | undefined = $state();

  onMount(() => {
    if (!rail) return;
    const railElement = rail;
    let railHeight = 0;

    const update = () => {
      const box = railElement.getBoundingClientRect();
      if (box.height !== railHeight) {
        railHeight = box.height;
        document.documentElement.style.setProperty("--stage-rail-height", `${box.height}px`);
      }

      const line = box.bottom + ACTIVATION_OFFSET;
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
    };

    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);

    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
      document.documentElement.style.removeProperty("--stage-rail-height");
    };
  });
</script>

<nav class="stage-rail" aria-label="Pixelation stages" bind:this={rail}>
  {#each stages as stage (stage.id)}
    <a
      href={`#${stage.id}`}
      class:active={active === stage.id}
      aria-current={active === stage.id ? "location" : undefined}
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

  .stage-rail a:focus-visible {
    outline: var(--stroke) solid var(--text-primary);
    outline-offset: 2px;
  }
</style>
