<script lang="ts">
  import { onMount } from 'svelte';

  import type { CinematicScene, PropScene, Scene, VariantId } from '../scene';

  interface Props {
    variant: VariantId;
    paused?: boolean;
  }

  let { variant, paused = false }: Props = $props();

  const SHOT_DURATION = 4.8;
  const FADE_IN = 0.5;
  const FADE_OUT = 0.6;
  const CROSSFADE = 280;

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
    let cinematic: CinematicScene | undefined;
    let sceneVariant: VariantId | undefined;
    let sceneCompact: boolean | undefined;
    let building = false;
    let ghost: HTMLCanvasElement | undefined;
    let ghostAt = 0;
    let jarScene: PropScene | undefined;
    let jarCanvas: HTMLCanvasElement | undefined;
    let fragments: import('../scene').Fragment[] | undefined;
    let startedAt = performance.now();
    let pausedElapsed: number | undefined;
    let lastFrameAt = performance.now();
    let lastReportAt = performance.now();
    let warmupId = 0;
    const deltas: number[] = [];
    const drawTimes: number[] = [];
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

    const resize = (): void => {
      const ratio = Math.min(2, window.devicePixelRatio || 1);
      const cssWidth = canvas.clientWidth;
      canvas.width = Math.round(cssWidth * ratio);
      canvas.height = Math.round(((cssWidth * 560) / 900) * ratio);
      lastFrameAt = performance.now();
      startedAt = performance.now();
    };

    const drawReadable = (
      ctx: CanvasRenderingContext2D,
      mod: typeof import('../scene'),
      readable: Scene,
      sx: number,
      sy: number,
      elapsed: number,
    ): void => {
      const { config, lines, font } = readable;
      const ink =
        getComputedStyle(canvas).getPropertyValue('--calligram-ink').trim() || '#0b1a2c';
      ctx.fillStyle = ink;
      ctx.font = font;
      ctx.textBaseline = 'middle';
      (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing =
        `${config.letterSpacing}px`;

      const envelope = reducedMotion
        ? 1
        : mod.shotEnvelope(elapsed, SHOT_DURATION, FADE_IN, FADE_OUT);
      const outP = Math.min(1, (SHOT_DURATION - elapsed) / FADE_OUT);
      const progress = elapsed / SHOT_DURATION;
      const zoom = 1 + (config.zoom - 1) * progress;
      const exit = 1 - outP;

      ctx.save();
      ctx.translate(mod.STAGE_WIDTH / 2, mod.STAGE_HEIGHT / 2);
      ctx.scale(zoom, zoom);
      ctx.translate(-mod.STAGE_WIDTH / 2, -mod.STAGE_HEIGHT / 2);
      ctx.fillStyle = ink;

      for (const line of lines) {
        const entry = reducedMotion
          ? 1
          : Math.max(0, Math.min(1, (elapsed - 0.2 - line.order * 0.055) / 0.42));
        const eased = entry * entry * (3 - 2 * entry);
        const dropIn = reducedMotion ? 0 : (1 - eased) * -120;
        const dropOut = reducedMotion ? 0 : exit * exit * 70;
        const alpha = envelope * config.inkAlpha * eased;

        if (alpha <= 0.01) continue;
        ctx.globalAlpha = alpha;
        ctx.fillText(line.text, line.x, line.y + dropIn + dropOut);
      }

      ctx.restore();
      ctx.globalAlpha = 1;

      // Composite the type into the silhouette. Filling the mask's shapes separately keeps the
      // overlap solid; clipping a single joined path can carve a hole where subpaths cross.
      ctx.setTransform(sx, 0, 0, sy, 0, 0);
      ctx.globalCompositeOperation = 'destination-in';
      ctx.drawImage(readable.mask, 0, 0);
      ctx.globalCompositeOperation = 'source-over';

      const drawJar = (
        prop: PropScene,
        target: HTMLCanvasElement,
        x: number,
        y: number,
        rotation: number,
        alpha: number,
      ): void => {
        if (alpha <= 0.01) return;
        const propCtx = target.getContext('2d');
        if (!propCtx) return;

        propCtx.setTransform(1, 0, 0, 1, 0, 0);
        propCtx.clearRect(0, 0, target.width, target.height);
        propCtx.fillStyle = ink;
        propCtx.font = prop.font;
        propCtx.textBaseline = 'middle';
        for (const line of prop.lines) {
          propCtx.globalAlpha = 1;
          propCtx.fillText(line.text, line.x, line.y);
        }
        propCtx.setTransform(1, 0, 0, 1, 0, 0);
        propCtx.globalCompositeOperation = 'destination-in';
        propCtx.drawImage(prop.mask, 0, 0);
        propCtx.globalCompositeOperation = 'source-over';

        ctx.setTransform(sx, 0, 0, sy, 0, 0);
        ctx.globalAlpha = alpha;
        ctx.translate(x, y);
        ctx.rotate(rotation);
        ctx.drawImage(target, -target.width / 2, -target.height / 2);
        ctx.setTransform(sx, 0, 0, sy, 0, 0);
        ctx.globalAlpha = 1;
      };

      if (jarScene && jarCanvas && !reducedMotion) {
        const jarAlpha =
          envelope * 0.5 * Math.min(1, progress * 8) * Math.min(1, (1 - progress) * 8);
        drawJar(jarScene, jarCanvas, 690 + 80, 660 - 520 * progress + 95, -0.08 + progress * 0.16, jarAlpha);
      }

      if (fragments && !reducedMotion) {
        ctx.setTransform(sx, 0, 0, sy, 0, 0);
        ctx.globalAlpha = envelope * 0.18;
        const span = mod.STAGE_HEIGHT + 100;

        for (const fragment of fragments) {
          const travelled =
            (fragment.y - fragment.speed * elapsed * (1 + 0.45 * progress)) % span;
          const y = travelled < 0 ? travelled + span : travelled;

          ctx.save();
          ctx.translate(fragment.x, y);
          ctx.rotate(fragment.rotation);
          ctx.font = `${fragment.size}px Itim, cursive`;
          ctx.fillText(fragment.text, 0, 0);
          ctx.restore();
        }
        ctx.globalAlpha = 1;
      }
    };

    const drawCinematic = (
      ctx: CanvasRenderingContext2D,
      mod: typeof import('../scene'),
      shot: CinematicScene,
      progress: number,
    ): void => {
      const tile = mod.TUNNEL_TILE_HEIGHT;
      ctx.save();
      ctx.translate(mod.STAGE_WIDTH / 2, mod.STAGE_HEIGHT / 2);
      ctx.rotate(Math.sin(progress * Math.PI * 2) * 0.006);
      const zoom = 1.025 + progress * 0.02;
      ctx.scale(zoom, zoom);
      ctx.translate(-mod.STAGE_WIDTH / 2, -mod.STAGE_HEIGHT / 2);

      for (const layer of shot.layers) {
        const offset = -((progress * layer.speed) % 1) * tile;
        ctx.drawImage(layer.canvas, 0, offset, mod.STAGE_WIDTH, tile * 2);
      }

      const bob = Math.sin(progress * Math.PI * 2) * 4;
      ctx.save();
      ctx.translate(mod.STAGE_WIDTH / 2, 296 + bob);
      ctx.rotate(Math.sin(progress * Math.PI * 2 + 0.4) * 0.03);
      ctx.drawImage(shot.alice, -mod.ALICE_WIDTH / 2, -mod.ALICE_HEIGHT / 2, mod.ALICE_WIDTH, mod.ALICE_HEIGHT);
      ctx.restore();

      ctx.restore();
      ctx.globalAlpha = 1;
    };

    const draw = (now: number): void => {
      rafId = requestAnimationFrame(draw);
      if (disposed || !module) return;

      const compact = canvas.clientWidth < 560;
      if ((sceneVariant !== variant || sceneCompact !== compact) && !building) {
        building = true;

        // Keep the outgoing text set on screen while it crossfades into the incoming one.
        if (canvas.width > 0) {
          ghost = document.createElement('canvas');
          ghost.width = canvas.width;
          ghost.height = canvas.height;
          ghost.getContext('2d')?.drawImage(canvas, 0, 0);
          ghostAt = now;
        }

        if (variant === 'cinematic') {
          cinematic ??= module.buildCinematic();
          scene = undefined;
        } else {
          scene = module.buildScene(variant, compact);
        }
        sceneVariant = variant;
        sceneCompact = compact;
        startedAt = performance.now();
        building = false;
      }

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

      const renderStart = performance.now();
      const sx = canvas.width / module.STAGE_WIDTH;
      const sy = canvas.height / module.STAGE_HEIGHT;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(sx, 0, 0, sy, 0, 0);

      const progress = elapsed / SHOT_DURATION;

      if (variant === 'cinematic' && cinematic) {
        drawCinematic(ctx, module, cinematic, progress);
      } else if (scene) {
        drawReadable(ctx, module, scene, sx, sy, elapsed);
      }

      if (ghost && now - ghostAt < CROSSFADE) {
        const p = (now - ghostAt) / CROSSFADE;
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.globalAlpha = 1 - p;
        ctx.drawImage(ghost, 0, 0);
        ctx.globalAlpha = 1;
      } else if (ghost) {
        ghost = undefined;
      }

      drawTimes.push(performance.now() - renderStart);
      if (drawTimes.length > 240) drawTimes.shift();

      if (now - lastReportAt > 400 && deltas.length > 20) {
        lastReportAt = now;
        const sorted = [...deltas].sort((a, b) => a - b);
        const median = sorted[Math.floor(sorted.length / 2)];
        const p95 = sorted[Math.floor(sorted.length * 0.95)];
        const drawSorted = [...drawTimes].sort((a, b) => a - b);
        const drawMedian = drawSorted[Math.floor(drawSorted.length / 2)];
        const drawP95 = drawSorted[Math.floor(drawSorted.length * 0.95)];
        fps = Math.round(1000 / median);
        frameMs = Math.round(p95 * 10) / 10;
        (
          window as unknown as {
            __calligramFrameStats?: {
              medianMs: number;
              p95Ms: number;
              fps: number;
              drawMedianMs?: number;
              drawP95Ms?: number;
            };
          }
        ).__calligramFrameStats = {
          medianMs: median,
          p95Ms: p95,
          fps,
          drawMedianMs: Math.round(drawMedian * 10) / 10,
          drawP95Ms: Math.round(drawP95 * 10) / 10,
        };
      }
    };

    const boot = async (): Promise<void> => {
      module = await import('../scene');
      if (disposed) return;

      await Promise.all([document.fonts.load('19px Itim'), document.fonts.load('10px Itim')]);
      await document.fonts.ready;
      if (variant === 'cinematic') {
        cinematic = module.buildCinematic();
      } else {
        scene = module.buildScene(variant, canvas.clientWidth < 560);
      }
      sceneVariant = variant;
      sceneCompact = canvas.clientWidth < 560;

      jarScene = module.buildJarScene();
      jarCanvas = document.createElement('canvas');
      jarCanvas.width = module.JAR_WIDTH;
      jarCanvas.height = module.JAR_HEIGHT;
      fragments = module.buildFragments();

      resize();
      resizeObserver = new ResizeObserver(resize);
      resizeObserver.observe(canvas);
      staticFrame = reducedMotion;
      lastFrameAt = performance.now();
      startedAt = performance.now();
      rafId = requestAnimationFrame(draw);

      // Pre-render the cinematic well once the readable frame has settled, so the switch is instant.
      if (variant === 'readable') {
        warmupId = window.setTimeout(() => {
          if (disposed || cinematic) return;
          cinematic = module?.buildCinematic();
        }, 1600);
      }
    };

    void boot();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      clearTimeout(warmupId);
      resizeObserver?.disconnect();
    };
  });
</script>

<div
  class="stage-shell"
  role="img"
  aria-label="The fall down the rabbit hole, drawn in words: text walls stream past Alice as she falls."
>
  <canvas bind:this={canvas} class="calligram-canvas"></canvas>
  <span class:on={variant === 'cinematic'} class="vignette" aria-hidden="true"></span>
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
  }

  .stage-shell {
    position: relative;
  }

  .vignette {
    position: absolute;
    inset: 0;
    pointer-events: none;
    opacity: 0;
    transition: opacity 280ms ease;
    background: radial-gradient(
      ellipse at 50% 45%,
      rgba(11, 26, 44, 0) 34%,
      rgba(11, 26, 44, 0.07) 62%,
      rgba(11, 26, 44, 0.34) 100%
    );
  }

  .vignette.on {
    opacity: 1;
  }

  .frame-readout {
    margin-top: var(--space-2);
    color: var(--text-muted);
    font-family: var(--font-mono);
    font-size: var(--text-xs);
    text-align: right;
  }
</style>
