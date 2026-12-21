<script lang="ts">
  import { readCanvasPalette } from '#lib/components/app/canvas/palette.ts';
  import { theme } from '#lib/theme.ts';

  import type { Particle } from '../utils';

  // oxlint-disable-next-line no-unassigned-vars
  let canvasElement: HTMLCanvasElement;
  let {
    particles,
    width,
    height,
    showTrails,
    particleSize,
    particleColor,
  }: {
    particles: Particle[];
    width: number;
    height: number;
    showTrails: boolean;
    particleSize: number;
    particleColor: string;
  } = $props();

  let paintedTheme: string | undefined;

  $effect(() => {
    // oxlint-disable-next-line no-undef -- Svelte store auto-subscription
    const currentTheme = $theme;

    const ctx = canvasElement.getContext('2d');
    if (!ctx) return;
    const { width, height } = canvasElement;

    const palette = readCanvasPalette();

    if (currentTheme !== paintedTheme) {
      ctx.fillStyle = palette.paper;
      ctx.fillRect(0, 0, width, height);
      paintedTheme = currentTheme;
    } else if (showTrails) {
      ctx.globalAlpha = 0.12;
      ctx.fillStyle = palette.paper;
      ctx.fillRect(0, 0, width, height);
      ctx.globalAlpha = 1;
    } else {
      ctx.fillStyle = palette.paper;
      ctx.fillRect(0, 0, width, height);
    }

    for (const p of particles) {
      const gradient = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, particleSize * 2);
      gradient.addColorStop(0, `${particleColor}ff`);
      gradient.addColorStop(0.2, `${particleColor}99`);
      gradient.addColorStop(1, `${particleColor}00`);

      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(p.x, p.y, particleSize * 2, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = particleColor;
      ctx.beginPath();
      ctx.arc(p.x, p.y, Math.max(1, particleSize * 0.55), 0, Math.PI * 2);
      ctx.fill();
    }
  });
</script>

<div role="img" aria-label="Brownian motion canvas">
  <canvas bind:this={canvasElement} {width} {height} data-thumbnail-target>
    Particle simulation showing Brownian motion.
  </canvas>
</div>

<style>
  canvas {
    display: block;
    max-width: 100%;
    height: auto;
    border: 0;
    border-radius: 0;
    background: transparent;
    box-shadow: none;
  }
</style>
