<script lang="ts">
  import { roughRoundedRect } from './rough';

  interface Props {
    /** Corner radius in pixels. */
    radius?: number;
    /** Wobble seed, so neighbouring frames do not share the same shape. */
    seed?: number;
  }

  let { radius = 14, seed = 1 }: Props = $props();

  let frame = $state<SVGSVGElement>();
  let width = $state(0);
  let height = $state(0);

  $effect(() => {
    if (!frame) return;

    const observer = new ResizeObserver(([entry]) => {
      width = entry.contentRect.width;
      height = entry.contentRect.height;
    });

    observer.observe(frame);
    return () => observer.disconnect();
  });

  const passes = $derived(
    width > 0 && height > 0
      ? [
          {
            d: roughRoundedRect({ width, height, radius, seed }),
            strokeWidth: 2,
            opacity: 0.78,
            transform: '',
          },
          {
            d: roughRoundedRect({ width, height, radius, seed: seed + 97 }),
            strokeWidth: 1.1,
            opacity: 0.4,
            transform: `rotate(0.18 ${width / 2} ${height / 2})`,
          },
        ]
      : [],
  );
</script>

<svg bind:this={frame} class="ink-frame" aria-hidden="true" focusable="false">
  {#each passes as pass}
    <path
      d={pass.d}
      stroke-width={pass.strokeWidth}
      opacity={pass.opacity}
      transform={pass.transform || undefined}
    />
  {:else}
    <!-- Before measurement, and without JavaScript, a clean rounded border is the fallback. -->
    <rect width="100%" height="100%" rx={radius} ry={radius} />
  {/each}
</svg>

<style>
  .ink-frame {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    overflow: visible;
    pointer-events: none;
  }

  path,
  rect {
    fill: none;
    stroke: var(--ink-frame-color, var(--border-default));
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  rect {
    stroke-width: var(--stroke);
  }
</style>
