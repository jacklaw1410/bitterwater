<script lang="ts">
  import { onMount } from 'svelte';

  import type { CinematicScene, PropScene, Scene, VariantId } from '../scene';

  interface Props {
    variant: VariantId;
    paused?: boolean;
    grain?: number;
  }

  let { variant, paused = false, grain = 3 }: Props = $props();

  let rebuildCinematic: ((next: number) => void) | undefined;
  $effect(() => {
    rebuildCinematic?.(grain);
  });

  const READABLE_DURATION = 4.8;
  const MAX_CANVAS_WIDTH = 960;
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
    let grainTimer = 0;
    const deltas: number[] = [];
    const drawTimes: number[] = [];
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

    const resize = (): void => {
      const cssWidth = canvas.clientWidth;
      const ratio = Math.min(2, window.devicePixelRatio || 1, MAX_CANVAS_WIDTH / cssWidth);
      const width = Math.round(cssWidth * ratio);
      const height = Math.round(((cssWidth * 560) / 900) * ratio);
      if (width === canvas.width && height === canvas.height) return;

      const first = canvas.width === 0;
      canvas.width = width;
      canvas.height = height;
      lastFrameAt = performance.now();
      if (first) startedAt = performance.now();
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
        : mod.shotEnvelope(elapsed, READABLE_DURATION, FADE_IN, FADE_OUT);
      const outP = Math.min(1, (READABLE_DURATION - elapsed) / FADE_OUT);
      const progress = elapsed / READABLE_DURATION;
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

    const clamp01 = (value: number): number => Math.max(0, Math.min(1, value));

    const ease = (value: number): number => value * value * (3 - 2 * value);

    const segment = (value: number, from: number, to: number): number =>
      ease(clamp01((value - from) / (to - from)));

    const sampleKeys = (
      value: number,
      frames: readonly (readonly [number, number])[],
    ): number => {
      const first = frames[0];
      if (!first) return 0;
      if (value <= first[0]) return first[1];

      for (let index = 1; index < frames.length; index += 1) {
        const before = frames[index - 1];
        const after = frames[index];
        if (!before || !after) continue;
        if (value <= after[0]) {
          const t = ease(clamp01((value - before[0]) / (after[0] - before[0])));
          return before[1] + (after[1] - before[1]) * t;
        }
      }

      return frames[frames.length - 1]?.[1] ?? 0;
    };

    const drawCinematic = (
      ctx: CanvasRenderingContext2D,
      mod: typeof import('../scene'),
      shot: CinematicScene,
      elapsed: number,
    ): void => {
      const duration = mod.CINEMATIC_DURATION;
      const envelope = reducedMotion ? 1 : mod.shotEnvelope(elapsed, duration, 0.6, 0.8);
      const tile = mod.TUNNEL_TILE_HEIGHT;
      const wallTurns = sampleKeys(elapsed, [
        [0, 0],
        [12, 3],
        [16, 3.18],
      ]);

      // Camera: hold the centre, search left then right, settle on the jar, then push in on Alice.
      const panX = sampleKeys(elapsed, [
        [0, 0],
        [4, 0],
        [5.4, -26],
        [7, 26],
        [8, 10],
        [9.5, 32],
        [11.5, 18],
        [12, 18],
        [13.4, 14],
        [14.6, 8],
        [16, 8],
      ]);
      const panY = sampleKeys(elapsed, [
        [0, 0],
        [7, 0],
        [9.5, 6],
        [11.5, 2],
        [12, 2],
        [13.4, -58],
        [14.4, -100],
        [15.4, -104],
        [16, -100],
      ]);
      const zoom = sampleKeys(elapsed, [
        [0, 1.045],
        [4, 1.05],
        [8, 1.06],
        [9.5, 1.08],
        [11.5, 1.12],
        [12, 1.12],
        [13.5, 1.68],
        [14.6, 1.88],
        [15.4, 1.9],
        [16, 1.88],
      ]);
      const cameraTilt = sampleKeys(elapsed, [
        [0, 0],
        [4, 0],
        [5.4, -0.012],
        [7, 0.012],
        [8, 0],
        [9, 0.012],
        [11.5, 0],
        [12, 0],
        [13.4, -0.014],
        [14.8, -0.026],
        [16, -0.024],
      ]);

      const applyCamera = (): void => {
        ctx.translate(mod.STAGE_WIDTH / 2, mod.STAGE_HEIGHT / 2);
        ctx.rotate(cameraTilt);
        ctx.scale(zoom, zoom);
        ctx.translate(-mod.STAGE_WIDTH / 2 - panX, -mod.STAGE_HEIGHT / 2 - panY);
      };

      // Alice: slow descent, a soft turn while looking around, then a lean toward the jar.
      const aliceY = sampleKeys(elapsed, [
        [0, 254],
        [4, 296],
        [8, 314],
        [12, 326],
        [16, 330],
      ]);
      const leanX =
        36 * segment(elapsed, 7.6, 8.8) -
        22 * segment(elapsed, 9.4, 11) +
        12 * segment(elapsed, 12.4, 14.4);
      const aliceRotation =
        -0.03 +
        Math.sin(elapsed * 1.05) * 0.055 +
        0.12 * segment(elapsed, 7.6, 8.8) -
        0.05 * segment(elapsed, 9.4, 11) +
        0.16 * segment(elapsed, 12.4, 14.2);
      const aliceBob = Math.sin(elapsed * 1.4) * 4;

      // Jar: waits on a passing shelf, is gripped, then turns its empty face to the viewer.
      const jarIn = segment(elapsed, 6.8, 7.6);
      const jarOut = segment(elapsed, 11.5, 12);
      const jarAlpha = envelope * jarIn * (1 - jarOut);
      const pull = segment(elapsed, 9.2, 10.4);
      const tilt = segment(elapsed, 10.4, 11.6);
      const jarX = 660 + (620 - 660) * pull + (640 - 620) * tilt;
      const jarY = 236 + (208 - 236) * pull + (292 - 208) * tilt;
      const jarRotation = -0.12 * pull + 0.46 * tilt;
      const jarScale = 0.94 + 0.4 * tilt;
      const jarBob = elapsed < 9.2 ? Math.sin(elapsed * 1.7) * 2.5 : 0;

      ctx.save();
      applyCamera();

      ctx.globalAlpha = envelope;
      for (const layer of shot.layers) {
        const offset = -((wallTurns % 1) * tile);
        ctx.drawImage(layer.canvas, 0, offset, mod.STAGE_WIDTH, tile * 2);
      }

      // Alice is drawn in thin horizontal slices so the text ripples like ink in water.
      ctx.save();
      ctx.translate(mod.STAGE_WIDTH / 2 + leanX, aliceY + aliceBob);
      ctx.rotate(aliceRotation);
      ctx.globalAlpha = envelope;
      const slices = 14;
      for (let slice = 0; slice < slices; slice += 1) {
        const sourceY = (shot.alice.height * slice) / slices;
        const sourceHeight = shot.alice.height / slices;
        const ripple = reducedMotion
          ? 0
          : Math.sin(elapsed * 2.1 + slice * 0.62) * (0.7 + (slice / slices) * 1.1);
        ctx.drawImage(
          shot.alice,
          0,
          sourceY,
          shot.alice.width,
          sourceHeight + 1.5,
          -mod.ALICE_WIDTH / 2 + ripple,
          -mod.ALICE_HEIGHT / 2 + (sourceY / shot.alice.height) * mod.ALICE_HEIGHT,
          mod.ALICE_WIDTH,
          (sourceHeight / shot.alice.height) * mod.ALICE_HEIGHT + 0.5,
        );
      }
      ctx.restore();

      ctx.restore();

      // The bottom of the well is ink; keep it screen-space so it always anchors the frame.
      ctx.globalAlpha = envelope;
      ctx.drawImage(
        shot.inkVeil,
        0,
        mod.STAGE_HEIGHT - mod.INK_VEIL_HEIGHT,
        mod.STAGE_WIDTH,
        mod.INK_VEIL_HEIGHT,
      );

      // Foreground: jar, shelf, and the reaching hand stay crisp above the ink.
      ctx.save();
      applyCamera();
      if (jarIn > 0) {
        const shelfAlpha = envelope * jarIn * (1 - segment(elapsed, 10.6, 11.4) * 0.85);
        ctx.globalAlpha = shelfAlpha;
        ctx.drawImage(
          shot.jarShelf,
          530,
          283,
          mod.JAR_SHELF_WIDTH,
          mod.JAR_SHELF_HEIGHT,
        );
      }

      ctx.globalAlpha = jarAlpha;
      ctx.save();
      ctx.translate(jarX, jarY + jarBob);
      ctx.rotate(jarRotation);
      ctx.scale(jarScale, jarScale);
      ctx.drawImage(
        shot.jar,
        -mod.JAR_SPRITE_WIDTH / 2,
        -mod.JAR_SPRITE_HEIGHT / 2,
        mod.JAR_SPRITE_WIDTH,
        mod.JAR_SPRITE_HEIGHT,
      );
      ctx.restore();

      const reach = segment(elapsed, 7.8, 8.8);
      const handFade = 1 - segment(elapsed, 10.2, 11);
      if (reach > 0 && handFade > 0) {
        const handX = 586 + (jarX - 32 - 586) * reach;
        const handY = 278 + (jarY - 92 - 278) * reach;
        ctx.globalAlpha = envelope * reach * handFade * 0.95;
        ctx.save();
        ctx.translate(handX, handY);
        ctx.rotate(-0.5 + 0.5 * reach + jarRotation * 0.5);
        ctx.drawImage(shot.hand, -mod.HAND_SIZE / 2, -mod.HAND_SIZE / 2, mod.HAND_SIZE, mod.HAND_SIZE);
        ctx.restore();
      }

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
          cinematic ??= module.buildCinematic(grain);
          scene = undefined;
        } else {
          scene = module.buildScene(variant, compact);
        }
        sceneVariant = variant;
        sceneCompact = compact;
        pausedElapsed = undefined;
        startedAt = performance.now();
        building = false;
      }

      const delta = now - lastFrameAt;
      lastFrameAt = now;
      if (delta > 0 && delta < 250) deltas.push(delta);
      if (deltas.length > 240) deltas.shift();

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const duration = variant === 'cinematic' ? module.CINEMATIC_DURATION : READABLE_DURATION;
      let elapsed: number;
      if (reducedMotion) {
        elapsed = duration * (variant === 'cinematic' ? 0.8 : 0.45);
      } else if (paused) {
        pausedElapsed ??= ((now - startedAt) / 1000) % duration;
        elapsed = pausedElapsed % duration;
      } else {
        pausedElapsed = undefined;
        elapsed = ((now - startedAt) / 1000) % duration;
      }

      const renderStart = performance.now();
      const sx = canvas.width / module.STAGE_WIDTH;
      const sy = canvas.height / module.STAGE_HEIGHT;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(sx, 0, 0, sy, 0, 0);

      const progress = elapsed / READABLE_DURATION;

      if (variant === 'cinematic' && cinematic) {
        drawCinematic(ctx, module, cinematic, elapsed);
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
        cinematic = module.buildCinematic(grain);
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
          cinematic = module?.buildCinematic(grain);
        }, 1600);
      }
    };

    rebuildCinematic = (next) => {
      clearTimeout(grainTimer);
      grainTimer = window.setTimeout(() => {
        if (disposed || !module) return;
        cinematic = module.buildCinematic(next);
      }, 90);
    };

    void boot();

    return () => {
      disposed = true;
      rebuildCinematic = undefined;
      cancelAnimationFrame(rafId);
      clearTimeout(warmupId);
      clearTimeout(grainTimer);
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
      ellipse at 50% 42%,
      rgba(38, 28, 20, 0) 30%,
      rgba(38, 28, 20, 0.14) 62%,
      rgba(30, 21, 15, 0.55) 100%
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
