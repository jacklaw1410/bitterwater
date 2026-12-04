<script lang="ts">
  import { theme } from '#lib/theme.ts';
  import { readCanvasPalette } from '#lib/components/app/canvas/palette.ts';

  import type { Dart } from '../state.svelte';

  type Props = {
    darts: Dart[];
  };
  let { darts }: Props = $props();

  // oxlint-disable-next-line no-unassigned-vars
  let canvas: HTMLCanvasElement;
  const size = 500;
  const radius = size / 2;

  $effect(() => {
    // oxlint-disable-next-line no-undef -- Svelte store auto-subscription
    void $theme;

    const ctx = canvas?.getContext('2d');
    if (!ctx) return;

    const palette = readCanvasPalette();

    // Paper background
    ctx.fillStyle = palette.paper;
    ctx.fillRect(0, 0, size, size);

    // Faint grid
    ctx.strokeStyle = palette.rule;
    ctx.lineWidth = 0.5;
    const step = 25;
    for (let i = step; i < size; i += step) {
      // vertical
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, size);
      ctx.stroke();
      // horizontal
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(size, i);
      ctx.stroke();
    }

    // Hand-drawn double-arc target; drawn even before the first dart lands.
    ctx.strokeStyle = palette.ink;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(radius, radius, radius - 2, 0, 2 * Math.PI);
    ctx.stroke();

    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.arc(radius + 1.5, radius - 1, radius - 7, 0.08, 2 * Math.PI - 0.16);
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Draw darts: blue inside, red outside.
    for (const dart of darts) {
      ctx.fillStyle = dart.inCircle ? palette.dotInside : palette.dotOutside;
      ctx.beginPath();
      ctx.arc(dart.x * size, dart.y * size, 2.5, 0, 2 * Math.PI);
      ctx.fill();
    }
  });
</script>

<canvas bind:this={canvas} width={size} height={size} data-thumbnail-target>
  Monte Carlo simulation plotting random darts to estimate the value of pi.
</canvas>

<style>
  canvas {
    border: 0;
    border-radius: 0;
    background: transparent;
    box-shadow: none;
  }
</style>
