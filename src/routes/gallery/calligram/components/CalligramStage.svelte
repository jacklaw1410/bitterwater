<script lang="ts">
  import { onMount } from 'svelte';

  import type { CinematicScene } from '../scene';
  import { BEAT_LABELS, CINEMATIC_DURATION, beatById, frameAt, segment } from '../timeline';

  interface Props {
    paused?: boolean;
    /** Rebuild the contour engraving at this grain (1 finest, 4 coarsest). */
    grain?: number;
    /**
     * Freeze on one frame at this many seconds into the loop. Storybook
     * storyboard frames and visual tests use it; leaving it unset plays.
     */
    seekTime?: number;
  }

  let { paused = false, grain = 2, seekTime }: Props = $props();

  let markDirty: (() => void) | undefined;
  let rebuildCinematic: ((next: number) => void) | undefined;
  $effect(() => {
    void paused;
    void seekTime;
    markDirty?.();
  });
  $effect(() => {
    // Read grain before the optional call: ?.() skips its arguments while
    // rebuildCinematic is unset (first run, before onMount), which would
    // leave this effect unsubscribed from grain forever.
    const next = grain;
    rebuildCinematic?.(next);
  });

  const MAX_CANVAS_WIDTH = 960;

  // oxlint-disable-next-line no-unassigned-vars
  let canvas: HTMLCanvasElement;
  let beatCaption = $state('');
  let beatProgress = $state(0);

  onMount(() => {
    let disposed = false;
    let rafId = 0;
    let resizeObserver: ResizeObserver | undefined;
    let module: typeof import('../scene') | undefined;
    let cinematic: CinematicScene | undefined;
    let elapsed = 0;
    let lastFrameAt = 0;
    let needsDraw = true;
    let grainTimer = 0;
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const fallBeat = beatById('fall');
    const heroTime = (fallBeat.startsAt + fallBeat.endsAt) / 2;

    markDirty = () => {
      needsDraw = true;
    };

    const resize = (): void => {
      const cssWidth = canvas.clientWidth;
      if (cssWidth === 0) return;
      const ratio = Math.min(2, window.devicePixelRatio || 1, MAX_CANVAS_WIDTH / cssWidth);
      const width = Math.round(cssWidth * ratio);
      const height = Math.round(((cssWidth * module!.STAGE_HEIGHT) / module!.STAGE_WIDTH) * ratio);
      if (width === canvas.width && height === canvas.height) return;
      canvas.width = width;
      canvas.height = height;
      needsDraw = true;
    };

    const drawFrame = (ctx: CanvasRenderingContext2D, shot: CinematicScene, at: number): void => {
      if (!module) return;
      const pose = frameAt(at);
      const caption = BEAT_LABELS[pose.beat.id];
      if (caption !== beatCaption) beatCaption = caption;
      const progress = Math.min(1, Math.max(0, at / CINEMATIC_DURATION));
      if (Math.abs(progress - beatProgress) > 0.002) beatProgress = progress;
      const tile = module.TUNNEL_TILE_HEIGHT;
      const still = reducedMotion || seekTime !== undefined;

      const applyCamera = (): void => {
        ctx.translate(module!.STAGE_WIDTH / 2, module!.STAGE_HEIGHT / 2);
        ctx.rotate(pose.cameraTilt);
        ctx.scale(pose.zoom, pose.zoom);
        ctx.translate(-module!.STAGE_WIDTH / 2 - pose.panX, -module!.STAGE_HEIGHT / 2 - pose.panY);
      };

      ctx.save();
      applyCamera();

      ctx.globalAlpha = pose.envelope;
      for (const layer of shot.layers) {
        const offset = -((pose.wallTurns % 1) * tile);
        ctx.drawImage(layer.canvas, 0, offset, module.STAGE_WIDTH, tile * 2);
      }

      // Warm glow behind Alice (the panels ring her with light from the well mouth):
      // a screen-light wash, drawn before her, that lifts her off the wall text.
      const glowX = module.STAGE_WIDTH / 2 + pose.leanX;
      const glowY = pose.aliceY - module.ALICE_HEIGHT * 0.18;
      const glow = ctx.createRadialGradient(glowX, glowY, 40, glowX, glowY, 340);
      glow.addColorStop(0, 'rgba(255, 240, 205, 0.34)');
      glow.addColorStop(0.6, 'rgba(255, 240, 205, 0.12)');
      glow.addColorStop(1, 'rgba(255, 240, 205, 0)');
      ctx.globalAlpha = pose.envelope;
      ctx.fillStyle = glow;
      ctx.fillRect(glowX - 340, glowY - 340, 680, 680);

      // Alice is an articulated rig: head, arms and legs swing around their pivots
      // (slow-motion tumble), instead of one frozen sprite rippling in slices.
      // Slightly oversized against her sprite: she must dominate the frame (panel 1).
      const aliceScale = 1.07;
      const aliceBob = still ? 0 : Math.sin(at * 1.4) * 4;
      const aliceWobble = still ? pose.aliceRotation : pose.aliceRotation + Math.sin(at * 1.05) * 0.05;
      const darkBeat = beatById('dark');
      const headNod =
        0.14 *
        segment(at, darkBeat.startsAt, darkBeat.startsAt + 1) *
        (1 - segment(at, darkBeat.endsAt - 1, darkBeat.endsAt));
      const swing = still ? 0 : Math.sin(at * 1.5);
      const armSwing = still ? 0 : Math.sin(at * 1.1);
      const drawPart = (
        part: (typeof shot.alice)[keyof typeof shot.alice],
        rotation: number,
      ): void => {
        ctx.save();
        ctx.translate(
          part.pivotX - module!.ALICE_WIDTH / 2,
          part.pivotY - module!.ALICE_HEIGHT / 2,
        );
        ctx.rotate(rotation);
        ctx.drawImage(
          part.canvas,
          part.offsetX - part.pivotX,
          part.offsetY - part.pivotY,
          part.width,
          part.height,
        );
        ctx.restore();
      };
      ctx.save();
      ctx.translate(module.STAGE_WIDTH / 2 + pose.leanX, pose.aliceY + aliceBob);
      ctx.rotate(aliceWobble);
      ctx.scale(aliceScale, aliceScale);
      ctx.globalAlpha = pose.envelope;
      drawPart(shot.alice.legL, 0.1 * swing);
      drawPart(shot.alice.legR, -0.1 * swing);
      drawPart(shot.alice.armL, 0.1 * armSwing);
      drawPart(shot.alice.armR, -0.1 * armSwing - 0.38 * pose.jar.reach);
      drawPart(shot.alice.base, 0);
      drawPart(shot.alice.head, headNod + (still ? 0 : 0.05 * Math.sin(at * 0.7)));
      ctx.restore();

      ctx.restore();

      // Warm light shaft from the well mouth above (storyboard panels), screen-space.
      const shaft = ctx.createLinearGradient(0, 0, 0, module.STAGE_HEIGHT * 0.5);
      shaft.addColorStop(0, 'rgba(255, 244, 214, 0.24)');
      shaft.addColorStop(1, 'rgba(255, 244, 214, 0)');
      ctx.globalAlpha = pose.envelope;
      ctx.fillStyle = shaft;
      ctx.fillRect(0, 0, module.STAGE_WIDTH, module.STAGE_HEIGHT * 0.5);
      ctx.globalAlpha = 1;

      if (pose.darkDim > 0.001) {
        ctx.globalAlpha = pose.darkDim * pose.envelope;
        ctx.fillStyle = '#10233d';
        ctx.fillRect(0, 0, module.STAGE_WIDTH, module.STAGE_HEIGHT);
        ctx.globalAlpha = 1;
      }

      // The bottom of the well is ink; keep it screen-space so it always anchors the frame.
      ctx.globalAlpha = pose.envelope;
      ctx.drawImage(
        shot.inkVeil,
        0,
        module.STAGE_HEIGHT - module.INK_VEIL_HEIGHT,
        module.STAGE_WIDTH,
        module.INK_VEIL_HEIGHT,
      );

      // Foreground: jar, shelf, and the reaching hand stay crisp above the ink.
      ctx.save();
      applyCamera();
      if (pose.jar.shelfAlpha > 0.01) {
        ctx.globalAlpha = pose.jar.shelfAlpha;
        ctx.drawImage(shot.jarShelf, 530, 266, module.JAR_SHELF_WIDTH, module.JAR_SHELF_HEIGHT);
      }

      if (pose.jar.alpha > 0.01) {
        const jarBob = still ? 0 : Math.sin(at * 1.7) * 2.5 * (1 - pose.jar.reach);
        ctx.globalAlpha = pose.jar.alpha;
        ctx.save();
        ctx.translate(pose.jar.x, pose.jar.y + jarBob);
        ctx.rotate(pose.jar.rotation);
        ctx.scale(pose.jar.scale, pose.jar.scale);
        ctx.drawImage(
          shot.jar,
          -module.JAR_SPRITE_WIDTH / 2,
          -module.JAR_SPRITE_HEIGHT / 2,
          module.JAR_SPRITE_WIDTH,
          module.JAR_SPRITE_HEIGHT,
        );
        ctx.restore();
      }

      ctx.restore();
      ctx.globalAlpha = 1;
    };

    const draw = (now: number): void => {
      rafId = requestAnimationFrame(draw);
      if (disposed || !module || !cinematic) return;

      const delta = lastFrameAt === 0 ? 0 : Math.min(now - lastFrameAt, 100);
      lastFrameAt = now;

      const animating = seekTime === undefined && !paused && !reducedMotion;
      if (seekTime !== undefined) {
        elapsed = seekTime;
      } else if (reducedMotion) {
        elapsed = heroTime;
      } else if (!paused) {
        elapsed = (elapsed + delta / 1000) % CINEMATIC_DURATION;
      }

      if (!animating && !needsDraw) return;
      needsDraw = false;

      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      const sx = canvas.width / module.STAGE_WIDTH;
      const sy = canvas.height / module.STAGE_HEIGHT;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(sx, 0, 0, sy, 0, 0);
      drawFrame(ctx, cinematic, elapsed);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
    };

    const boot = async (): Promise<void> => {
      module = await import('../scene');
      if (disposed) return;

      await document.fonts.load('16px Itim');
      await document.fonts.ready;
      if (disposed) return;

      cinematic = module.buildCinematic(grain);
      resize();
      resizeObserver = new ResizeObserver(resize);
      resizeObserver.observe(canvas);
      lastFrameAt = performance.now();
      needsDraw = true;
      rafId = requestAnimationFrame(draw);
    };

    rebuildCinematic = (next) => {
      clearTimeout(grainTimer);
      grainTimer = window.setTimeout(() => {
        if (disposed || !module) return;
        cinematic = module.buildCinematic(next);
        needsDraw = true;
        lastFrameAt = performance.now();
      }, 90);
    };

    void boot();

    return () => {
      disposed = true;
      markDirty = undefined;
      rebuildCinematic = undefined;
      cancelAnimationFrame(rafId);
      clearTimeout(grainTimer);
      resizeObserver?.disconnect();
    };
  });
</script>

<div
  class="stage-shell"
  role="img"
  aria-label="Animation of Alice falling down the rabbit hole, drawn entirely in words from the passage: text walls stream past as she falls, turns to shelves of books, maps and pictures, takes down an empty marmalade jar, and drifts into a close view."
>
  <canvas bind:this={canvas} class="calligram-canvas"></canvas>
  <span class="vignette" aria-hidden="true"></span>
  <span class="beat-caption" aria-hidden="true">
    <span class="beat-words">{beatCaption}</span>
    <span class="beat-track"><span class="beat-fill" style="transform: scaleX({beatProgress})"></span></span>
  </span>
</div>

<style>
  .calligram-canvas {
    display: block;
    width: 100%;
    aspect-ratio: 900 / 560;
    background: var(--paper-50);
  }

  .stage-shell {
    position: relative;
    border: 1.5px solid var(--border-strong);
    border-radius: var(--radius-md);
    overflow: hidden;
  }

  .beat-caption {
    position: absolute;
    left: var(--space-3);
    bottom: var(--space-3);
    display: flex;
    flex-direction: column;
    gap: var(--space-1);
    padding: var(--space-1) var(--space-2);
    color: var(--paper-50);
    text-shadow: 0 1px 10px rgba(16, 35, 61, 0.8);
    font-family: var(--font-mono);
    font-size: var(--text-xs);
    font-style: italic;
    pointer-events: none;
  }

  .beat-track {
    display: block;
    width: 132px;
    height: 2px;
    background: color-mix(in srgb, var(--paper-50) 35%, transparent);
  }

  .beat-fill {
    display: block;
    width: 100%;
    height: 100%;
    background: var(--paper-50);
    transform-origin: left center;
  }

  .vignette {
    position: absolute;
    inset: 0;
    pointer-events: none;
    background: radial-gradient(
      ellipse at 50% 42%,
      rgba(38, 28, 20, 0) 30%,
      rgba(38, 28, 20, 0.14) 62%,
      rgba(30, 21, 15, 0.55) 100%
    );
  }
</style>
