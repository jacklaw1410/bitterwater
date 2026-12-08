<script lang="ts">
  import { onMount } from 'svelte';

  import type { Scene, VariantId } from '../scene';

  interface Props {
    variant: VariantId;
    paused?: boolean;
  }

  let { variant, paused = false }: Props = $props();

  const SHOT_DURATION = 5.2;
  const FADE_IN = 0.6;
  const FADE_OUT = 0.7;

  // oxlint-disable-next-line no-unassigned-vars
  let canvas: HTMLCanvasElement;
  let fps = $state(0);
  let frameMs = $state(0);
  let staticFrame = $state(false);

  onMount(() => {
    let disposed = false;
    let rafId = 0;
    let resizeObserver: ResizeObserver | undefined;
    let module: typeof import('../scene') | undefined;
    let scene: Scene | undefined;
    let sceneVariant: VariantId | undefined;
    let sceneCompact: boolean | undefined;
    let building = false;
    let ghost: HTMLCanvasElement | undefined;
    let ghostAt = 0;
    let startedAt = performance.now();
    let pausedElapsed: number | undefined;
    let lastFrameAt = performance.now();
    let lastReportAt = performance.now();
    const deltas: number[] = [];
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

    const resize = (): void => {
      const ratio = Math.min(2, window.devicePixelRatio || 1);
      const cssWidth = canvas.clientWidth;
      canvas.width = Math.round(cssWidth * ratio);
      canvas.height = Math.round(((cssWidth * 560) / 900) * ratio);
      lastFrameAt = performance.now();
      startedAt = performance.now();
    };

    const draw = (now: number): void => {
      rafId = requestAnimationFrame(draw);
      if (disposed || !module) return;

      const compact = canvas.clientWidth < 560;
      if ((sceneVariant !== variant || sceneCompact !== compact) && !building) {
        building = true;

        // Keep the outgoing text set on screen while it crossfades into the incoming one.
        if (scene && canvas.width > 0) {
          ghost = document.createElement('canvas');
          ghost.width = canvas.width;
          ghost.height = canvas.height;
          ghost.getContext('2d')?.drawImage(canvas, 0, 0);
          ghostAt = now;
        }

        const built = module.buildScene(variant, compact);
        scene = built;
        sceneVariant = variant;
        sceneCompact = compact;
        startedAt = performance.now();
        building = false;
      }
      if (!scene) return;

      const delta = now - lastFrameAt;
      lastFrameAt = now;
      if (delta > 0 && delta < 250) deltas.push(delta);
      if (deltas.length > 240) deltas.shift();

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      let elapsed: number;
      if (reducedMotion) {
        elapsed = SHOT_DURATION * 0.45;
      } else if (paused) {
        pausedElapsed ??= ((now - startedAt) / 1000) % SHOT_DURATION;
        elapsed = pausedElapsed;
      } else {
        pausedElapsed = undefined;
        elapsed = ((now - startedAt) / 1000) % SHOT_DURATION;
      }

      const { config, lines, font } = scene;
      const sx = canvas.width / module.STAGE_WIDTH;
      const sy = canvas.height / module.STAGE_HEIGHT;

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(sx, 0, 0, sy, 0, 0);
      const ink =
        getComputedStyle(canvas).getPropertyValue('--calligram-ink').trim() || '#0b1a2c';
      ctx.fillStyle = ink;
      ctx.font = font;
      ctx.textBaseline = 'middle';
      (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing =
        `${config.letterSpacing}px`;

      const envelope = reducedMotion ? 1 : module.shotEnvelope(elapsed, SHOT_DURATION, FADE_IN, FADE_OUT);
      const progress = elapsed / SHOT_DURATION;
      const zoom =
        config.id === 'readable'
          ? 1 + (config.zoom - 1) * progress
          : 1 + (config.zoom - 1) * (0.5 + 0.5 * Math.sin(progress * Math.PI * 2));
      const rotate = ((config.rotateDeg * Math.PI) / 180) * (progress - 0.5) * 2;

      ctx.save();
      ctx.translate(module.STAGE_WIDTH / 2, module.STAGE_HEIGHT / 2);
      ctx.rotate(rotate);
      ctx.scale(zoom, zoom);
      ctx.translate(-module.STAGE_WIDTH / 2, -module.STAGE_HEIGHT / 2);

      ctx.fillStyle = ink;

      const stagger = config.id === 'readable' ? 0.055 : 0.006;
      const revealSpan = config.id === 'readable' ? 0.42 : 0.3;

      for (const line of lines) {
        const reveal = reducedMotion
          ? 1
          : Math.max(0, Math.min(1, (elapsed - 0.25 - line.order * stagger) / revealSpan));
        const flicker =
          config.id === 'cinematic'
            ? 0.9 + 0.1 * Math.sin(elapsed * 2.1 + line.order * 0.6)
            : 1;
        const alpha = envelope * config.inkAlpha * reveal * flicker;

        if (alpha <= 0.01) continue;
        ctx.globalAlpha = alpha;
        ctx.fillText(line.text, line.x, line.y);
      }

      ctx.restore();
      ctx.globalAlpha = 1;

      // Composite the type into the silhouette. Filling the mask's shapes separately keeps the
      // overlap solid; clipping a single joined path can carve a hole where subpaths cross.
      ctx.setTransform(sx, 0, 0, sy, 0, 0);
      ctx.globalCompositeOperation = 'destination-in';
      ctx.drawImage(scene.mask, 0, 0);
      ctx.globalCompositeOperation = 'source-over';

      const CROSSFADE = 280;
      if (ghost && now - ghostAt < CROSSFADE) {
        const p = (now - ghostAt) / CROSSFADE;
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.globalAlpha = 1 - p;
        ctx.drawImage(ghost, 0, 0);
        ctx.globalAlpha = 1;
      } else if (ghost) {
        ghost = undefined;
      }

      if (now - lastReportAt > 400 && deltas.length > 20) {
        lastReportAt = now;
        const sorted = [...deltas].sort((a, b) => a - b);
        const median = sorted[Math.floor(sorted.length / 2)];
        const p95 = sorted[Math.floor(sorted.length * 0.95)];
        fps = Math.round(1000 / median);
        frameMs = Math.round(p95 * 10) / 10;
        (
          window as unknown as {
            __calligramFrameStats?: { medianMs: number; p95Ms: number; fps: number };
          }
        ).__calligramFrameStats = { medianMs: median, p95Ms: p95, fps };
      }
    };

    const boot = async (): Promise<void> => {
      module = await import('../scene');
      if (disposed) return;

      await Promise.all([document.fonts.load('19px Itim'), document.fonts.load('10px Itim')]);
      scene = module.buildScene(variant, canvas.clientWidth < 560);
      sceneVariant = variant;
      sceneCompact = canvas.clientWidth < 560;

      resize();
      resizeObserver = new ResizeObserver(resize);
      resizeObserver.observe(canvas);
      staticFrame = reducedMotion;
      lastFrameAt = performance.now();
      startedAt = performance.now();
      rafId = requestAnimationFrame(draw);
    };

    void boot();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      resizeObserver?.disconnect();
    };
  });
</script>

<div
  class="stage-shell"
  role="img"
  aria-label="The fall down the rabbit hole, written as text inside a keyhole silhouette."
>
  <canvas bind:this={canvas} class="calligram-canvas"></canvas>
</div>

<p class="frame-readout" aria-live="polite">
  {#if staticFrame}
    still frame, reduced motion
  {:else}
    {fps} fps · p95 frame {frameMs} ms
  {/if}
</p>

<style>
  .calligram-canvas {
    --calligram-ink: var(--ink-800);

    display: block;
    width: 100%;
    aspect-ratio: 900 / 560;
    background: var(--paper-50);
    border-radius: var(--radius-md);
  }

  .frame-readout {
    margin-top: var(--space-2);
    font-family: var(--font-mono);
    font-size: var(--text-xs);
    color: var(--text-secondary);
    text-align: right;
    font-variant-numeric: tabular-nums;
  }
</style>
