<script lang="ts">
  import Button from '#lib/components/ui/button/Button.svelte';
  import Tape from '#lib/components/app/paper/Tape.svelte';
  import {
    ARCH_EAVE,
    ARCH_LIFT,
    baselineLeftAt,
    layoutHandwriting,
    PAGE_HEIGHT,
    PAGE_WIDTH,
    rulePath,
  } from './glyphs';

  const LINES = ['the quick brown fox', 'jumps over the lazy dog', 'ink remembers the fold.'];
  const RULE_TOPS = Array.from({ length: 7 }, (_, index) => 226 + index * 74);

  const PAGE_TOP = 118;
  const PAGE_BOTTOM = 714;
  const PAGE_FORE = 578;
  const STACK = { fore: 590, bottom: 726 };
  const COVER = { fore: PAGE_WIDTH, bottom: 738 };

  const writing = layoutHandwriting(LINES, {
    originX: 92,
    firstBaseline: 300,
    lineHeight: 74,
    seed: 7,
  });

  const rules = RULE_TOPS.map((top) => rulePath(top));
  const leftRules = RULE_TOPS.map((top) => rulePath(top, { bend: (x) => baselineLeftAt(0, x) }));

  const buildShape = (top: number, bottom: number, fore: number, mirror: boolean) => {
    const rise = (4 * ARCH_LIFT + ARCH_EAVE) / 3;
    const fall = (4 * ARCH_LIFT + 2 * ARCH_EAVE) / 3;
    const x = (value: number) => (mirror ? PAGE_WIDTH - value : value);
    return `M ${x(0)} ${top}
      C ${x(fore / 3)} ${top - rise} ${x((fore * 2) / 3)} ${top - fall} ${x(fore)} ${top - ARCH_EAVE}
      L ${x(fore)} ${bottom - ARCH_EAVE}
      C ${x((fore * 2) / 3)} ${bottom - fall} ${x(fore / 3)} ${bottom - rise} ${x(0)} ${bottom}
      Z`;
  };

  const rightShape = buildShape(PAGE_TOP, PAGE_BOTTOM, PAGE_FORE, false);
  const leftShape = buildShape(PAGE_TOP, PAGE_BOTTOM, PAGE_FORE, true);
  const rightStack = buildShape(PAGE_TOP, STACK.bottom, STACK.fore, false);
  const leftStack = buildShape(PAGE_TOP, STACK.bottom, STACK.fore, true);
  const rightCover = buildShape(PAGE_TOP, COVER.bottom, COVER.fore, false);
  const leftCover = buildShape(PAGE_TOP, COVER.bottom, COVER.fore, true);

  const strokeCount = writing.reduce(
    (total, line) => total + line.glyphs.reduce((sum, glyph) => sum + glyph.strokes.length, 0),
    0,
  );

  const plainText = LINES.join(' ');

  let run = $state(0);
  let pitch = $state(18);
</script>

<svelte:head>
  <title>Bitter Water - Ink Hand</title>
</svelte:head>

<h1>Ink Hand</h1>
<p>
  Every letter is a rough stroke path laid out in flat page coordinates. Each page rises from the
  spine, crests, and meets a straight foredge; one tilt carries the whole spread into perspective.
</p>

<div class="experiment-sheet">
  <Tape side="left" />
  <Tape side="right" rotate={2.5} />

  <div class="stage">
    <div class="book">
      <div class="tent" style="--pitch: {pitch}deg">
        <div class="page page--left" aria-hidden="true">
          <svg class="sheet" viewBox="0 0 {PAGE_WIDTH} {PAGE_HEIGHT}" focusable="false">
            <defs>
              <clipPath id="clip-left">
                <path d={leftShape} />
              </clipPath>
              <linearGradient id="gutter-left" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0.72" stop-color="#000" stop-opacity="0" />
                <stop offset="1" stop-color="#000" stop-opacity="0.2" />
              </linearGradient>
            </defs>

            <path class="cover-shape" d={leftCover} />
            <path class="stack-shape" d={leftStack} />
            <path class="page-shape" d={leftShape} />
            <path d={leftShape} fill="url(#gutter-left)" />

            <g clip-path="url(#clip-left)">
              <g class="rules">
                {#each leftRules as d}
                  <path {d} />
                {/each}
              </g>
              <path class="margin" d="M {PAGE_WIDTH - 64} 196 L {PAGE_WIDTH - 64} 704" />
            </g>
            <ellipse class="spine-hub" cx={PAGE_WIDTH} cy={PAGE_BOTTOM} rx="18" ry="13" />
          </svg>

          <div class="note">
            <p>the ink is drawn flat;<br />the page carries it.</p>
          </div>
        </div>

        <div class="page page--right">
          <svg
            class="sheet"
            viewBox="0 0 {PAGE_WIDTH} {PAGE_HEIGHT}"
            role="img"
            aria-label="Handwritten sentence: {plainText}"
          >
            <defs>
              <clipPath id="clip-right">
                <path d={rightShape} />
              </clipPath>
              <linearGradient id="gutter-right" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0" stop-color="#000" stop-opacity="0.22" />
                <stop offset="0.28" stop-color="#000" stop-opacity="0" />
              </linearGradient>
            </defs>

            <path class="cover-shape" d={rightCover} />
            <path class="stack-shape" d={rightStack} />
            <path class="page-shape" d={rightShape} />
            <path d={rightShape} fill="url(#gutter-right)" />

            <g clip-path="url(#clip-right)">
              <g class="rules">
                {#each rules as d}
                  <path {d} />
                {/each}
              </g>
              <path class="margin" d="M 64 196 L 64 704" />

              {#key run}
                <g class="ink">
                  {#each writing as line, lineIndex (lineIndex)}
                    {#each line.glyphs as glyph, glyphIndex (glyphIndex)}
                      {#each glyph.strokes as stroke, strokeIndex (strokeIndex)}
                        <path
                          d={stroke.d}
                          stroke-width={stroke.width}
                          style="--len: {stroke.length * 1.06}px; --delay: {stroke.delay}s; --duration: {stroke.duration}s"
                        />
                      {/each}
                    {/each}
                  {/each}
                </g>
              {/key}
            </g>
            <ellipse class="spine-hub" cx="0" cy={PAGE_BOTTOM} rx="18" ry="13" />
          </svg>
        </div>
      </div>
    </div>
  </div>

  <div class="controls">
    <Button variant="secondary" size="sm" onclick={() => (run += 1)}>Replay the writing</Button>
    <label class="perspective">
      <span>Screen</span>
      <input
        type="range"
        min="0"
        max="52"
        step="1"
        bind:value={pitch}
        aria-label="Notebook perspective, from facing the screen to facing the ceiling"
      />
      <span>Ceiling</span>
    </label>
    <span class="stroke-count" data-stroke-count={strokeCount}>{strokeCount} strokes</span>
  </div>
</div>

<style>
  .stage {
    display: grid;
    place-items: center;
    perspective: 1800px;
    perspective-origin: 50% 45%;
    padding: clamp(var(--space-4), 5vw, var(--space-8)) var(--space-4);
  }

  .book {
    position: relative;
    width: min(100%, 900px);
    transform-style: preserve-3d;
  }

  .tent {
    display: flex;
    transform-style: preserve-3d;
    transform: rotateX(var(--pitch, 18deg));
  }

  .page {
    position: relative;
    width: 50%;
    aspect-ratio: 600 / 780;
  }

  .sheet {
    display: block;
    width: 100%;
    height: 100%;
    overflow: visible;
  }

  .cover-shape {
    fill: color-mix(in srgb, var(--ink-500) 26%, var(--surface-raised));
    stroke: color-mix(in srgb, var(--border-default) 55%, transparent);
    stroke-width: 1;
  }

  .stack-shape {
    fill: var(--surface-raised);
    stroke: color-mix(in srgb, var(--border-default) 40%, transparent);
    stroke-width: 1;
  }

  .page-shape {
    fill: var(--surface-default);
    stroke: color-mix(in srgb, var(--border-default) 45%, transparent);
    stroke-width: 1;
  }

  .spine-hub {
    fill: color-mix(in srgb, var(--ink-500) 52%, var(--surface-raised));
    stroke: color-mix(in srgb, var(--border-default) 45%, transparent);
    stroke-width: 1;
  }

  .rules path {
    fill: none;
    stroke: color-mix(in srgb, var(--text-secondary) 30%, transparent);
    stroke-width: 1;
  }

  .margin {
    fill: none;
    stroke: color-mix(in srgb, var(--status-error) 55%, transparent);
    stroke-width: 1.2;
  }

  .ink path {
    fill: none;
    stroke: var(--text-primary);
    stroke-linecap: round;
    stroke-linejoin: round;
    stroke-dasharray: var(--len);
    stroke-dashoffset: var(--len);
    animation: write var(--duration) linear var(--delay) forwards;
  }

  @keyframes write {
    to {
      stroke-dashoffset: 0;
    }
  }

  .note {
    position: absolute;
    top: 31%;
    left: 17%;
    right: 13%;
    transform: rotate(-1.8deg);
    padding: var(--space-4) var(--space-3);
    background: var(--surface-raised);
    border-radius: 2px;
    box-shadow: var(--shadow-sm);
    color: var(--text-secondary);
    font-size: var(--text-sm);
    line-height: var(--line-height-snug);
  }

  .note p {
    margin: 0;
  }

  .controls {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: center;
    gap: var(--space-4);
    padding: 0 var(--space-4) var(--space-6);
    border-top: 1px solid color-mix(in srgb, var(--border-default) 24%, transparent);
    padding-top: var(--space-4);
  }

  .perspective {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    font-family: var(--font-mono);
    font-size: var(--text-xs);
    color: var(--text-secondary);
  }

  .perspective input {
    width: clamp(96px, 18vw, 160px);
    accent-color: var(--text-primary);
  }

  .stroke-count {
    font-family: var(--font-mono);
    font-size: var(--text-xs);
    color: var(--text-secondary);
  }

  @media (prefers-reduced-motion: reduce) {
    .ink path {
      animation: none;
      stroke-dashoffset: 0;
    }
  }

  @media (max-width: 720px) {
    .stage {
      perspective: 1200px;
      padding-inline: var(--space-2);
    }

    .book {
      width: min(100%, 460px);
    }

    .page--left {
      display: none;
    }

    .page--right {
      width: 100%;
    }
  }
</style>
