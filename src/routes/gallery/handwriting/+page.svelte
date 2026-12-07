<script lang="ts">
  import Button from '#lib/components/ui/button/Button.svelte';
  import Tape from '#lib/components/app/paper/Tape.svelte';
  import {
    baselineAt,
    baselineLeftAt,
    layoutHandwriting,
    PAGE_HEIGHT,
    PAGE_WIDTH,
    rulePath,
  } from './glyphs';

  const LINES = ['the quick brown fox', 'jumps over the lazy dog', 'ink remembers the fold.'];
  const RULE_TOPS = Array.from({ length: 7 }, (_, index) => 226 + index * 74);
  const CORNER = 18;

  const writing = layoutHandwriting(LINES, {
    originX: 92,
    firstBaseline: 300,
    lineHeight: 74,
    seed: 7,
  });

  const rules = RULE_TOPS.map((top) => rulePath(top));
  const leftRules = RULE_TOPS.map((top) => rulePath(top, { bend: (x) => baselineLeftAt(0, x) }));

  const lift = baselineAt(0, 0);
  const rightShape = `M 0 ${lift}
    Q ${PAGE_WIDTH * 0.34} ${lift * 0.52} ${PAGE_WIDTH - CORNER} 0
    Q ${PAGE_WIDTH} 0 ${PAGE_WIDTH} ${CORNER}
    L ${PAGE_WIDTH} ${PAGE_HEIGHT - CORNER}
    Q ${PAGE_WIDTH} ${PAGE_HEIGHT} ${PAGE_WIDTH - CORNER} ${PAGE_HEIGHT}
    Q ${PAGE_WIDTH * 0.34} ${PAGE_HEIGHT - lift * 0.52} 0 ${PAGE_HEIGHT - lift}
    Z`;
  const leftShape = `M ${PAGE_WIDTH} ${lift}
    Q ${PAGE_WIDTH * 0.66} ${lift * 0.52} ${CORNER} 0
    Q 0 0 0 ${CORNER}
    L 0 ${PAGE_HEIGHT - CORNER}
    Q 0 ${PAGE_HEIGHT} ${CORNER} ${PAGE_HEIGHT}
    Q ${PAGE_WIDTH * 0.66} ${PAGE_HEIGHT - lift * 0.52} ${PAGE_WIDTH} ${PAGE_HEIGHT - lift}
    Z`;

  const strokeCount = writing.reduce(
    (total, line) => total + line.glyphs.reduce((sum, glyph) => sum + glyph.strokes.length, 0),
    0,
  );

  const plainText = LINES.join(' ');

  let run = $state(0);
</script>

<svelte:head>
  <title>Bitter Water - Ink Hand</title>
</svelte:head>

<h1>Ink Hand</h1>
<p>
  Every letter is a rough stroke path laid out in flat page coordinates. The pages bend into the
  gutter first, then one transform carries the whole spread into perspective.
</p>

<div class="experiment-sheet">
  <Tape side="left" />
  <Tape side="right" rotate={2.5} />

  <div class="stage">
    <div class="book">
      <div class="tent">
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

            <path class="cover-shape" d={leftShape} transform="translate(-16 10)" />
            <path class="stack-shape" d={leftShape} transform="translate(-7 4)" />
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
          </svg>

          <div class="note">
            <p>the ink is drawn flat;<br />the fold carries it.</p>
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

            <path class="cover-shape" d={rightShape} transform="translate(16 10)" />
            <path class="stack-shape" d={rightShape} transform="translate(7 4)" />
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
          </svg>
        </div>
      </div>
    </div>
  </div>

  <div class="controls">
    <Button variant="secondary" size="sm" onclick={() => (run += 1)}>Replay the writing</Button>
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
    transform: rotateX(12deg);
  }

  .page {
    position: relative;
    width: 50%;
    aspect-ratio: 600 / 780;
  }

  .page--left {
    transform-origin: right center;
    transform: rotateY(9deg);
  }

  .page--right {
    transform-origin: left center;
    transform: rotateY(-9deg);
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
    align-items: center;
    justify-content: center;
    gap: var(--space-4);
    padding: 0 var(--space-4) var(--space-6);
    border-top: 1px solid color-mix(in srgb, var(--border-default) 24%, transparent);
    padding-top: var(--space-4);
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

    .tent {
      transform: rotateX(6deg);
    }

    .page--left {
      display: none;
    }

    .page--right {
      width: 100%;
      transform: rotateY(-4deg);
      transform-origin: left center;
    }
  }
</style>
