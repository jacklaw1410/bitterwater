<script lang="ts">
  import Typography from '#lib/components/ui/typography/Typography.svelte';
  import Tape from '#lib/components/app/paper/Tape.svelte';
  import { browser } from '$app/env';
  import workletUrl from './painter.js?url';

  import type { PageProps } from './$types';

  let { data }: PageProps = $props();

  const canonical = $derived(data.canonical);
  const description = $derived(data.description);
  const ogImage = $derived(data.ogImage);

  const supported = browser && 'paintWorklet' in window.CSS;

  $effect(() => {
    if (supported) {
      window.CSS.paintWorklet.addModule(workletUrl);
    }
  });
</script>

<svelte:head>
  <title>Bitter Water - CSS Paint</title>
  {#if description}
    <meta name="description" content={description} />
  {/if}
  {#if canonical}
    <link rel="canonical" href={canonical} />
    <meta property="og:url" content={canonical} />
  {/if}
  <meta property="og:type" content="website" />
  <meta property="og:title" content="Bitter Water - CSS Paint" />
  {#if description}
    <meta property="og:description" content={description} />
    <meta name="twitter:description" content={description} />
  {/if}
  {#if ogImage}
    <meta property="og:image" content={ogImage} />
    <meta name="twitter:image" content={ogImage} />
  {/if}
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="Bitter Water - CSS Paint" />
</svelte:head>

<div>
  <Typography variant="h1">CSS Paint API</Typography>

  <Typography variant="body">
    The <a href="https://developer.mozilla.org/en-US/docs/Web/API/CSS_Painting_API" target="_blank"
      >CSS Painting API</a
    > allows developers to write JavaScript functions that draw directly into an element's background,
    border, or content. Paint worklets are resolution-independent, run off the main thread, and can
    be parameterized using CSS Custom Properties.
  </Typography>

  {#if supported}
    <div class="gallery experiment-sheet">
      <Tape side="left" />
      <Tape side="right" rotate={2.5} />
      <section class="example" aria-labelledby="checkerboard">
        <div>
          <Typography id="checkerboard" variant="h2">Checkerboard</Typography>
          <Typography variant="small">
            <code>background: paint(checkerboard)</code> — draws a checkerboard pattern with size and colours controlled by properties.
          </Typography>
        </div>
        <!-- tabindex lets keyboard users focus each snap row and arrow through it; Svelte's a11y rule does not model scroll containers. -->
        <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
        <div class="showcase" role="group" aria-labelledby="checkerboard" tabindex="0">
          <div class="paint-box checkerboard"></div>
          <div class="paint-box checkerboard"></div>
          <div class="paint-box checkerboard" data-thumbnail-target></div>
        </div>
      </section>

      <section class="example" aria-labelledby="punch-hole">
        <div>
          <Typography id="punch-hole" variant="h2">Punch hole</Typography>
          <Typography variant="small">
            <code>background: paint(punch-hole)</code> — uses geometry to draw an aspect-ratio-aware circle.
          </Typography>
        </div>
        <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
        <div class="showcase" role="group" aria-labelledby="punch-hole" tabindex="0">
          <div class="paint-box punch-hole"></div>
          <div class="paint-box punch-hole"></div>
          <div class="paint-box punch-hole"></div>
        </div>
      </section>

      <section class="example" aria-labelledby="circle">
        <div>
          <Typography id="circle" variant="h2">Circle</Typography>
          <Typography variant="small">
            <code>background: paint(circle)</code> — uses geometry to draw an aspect-ratio-aware circle.
          </Typography>
        </div>
        <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
        <div class="showcase" role="group" aria-labelledby="circle" tabindex="0">
          <figure class="tile">
            <div class="paint-box circle"></div>
            <figcaption class="ratio-badge">
              <Typography variant="small" class="ratio-label">1:1</Typography>
            </figcaption>
          </figure>
          <figure class="tile">
            <div class="paint-box circle"></div>
            <figcaption class="ratio-badge">
              <Typography variant="small" class="ratio-label">16:9</Typography>
            </figcaption>
          </figure>
          <figure class="tile">
            <div class="paint-box circle"></div>
            <figcaption class="ratio-badge">
              <Typography variant="small" class="ratio-label">2:3</Typography>
            </figcaption>
          </figure>
        </div>
      </section>
    </div>
  {:else}
    <div class="unsupported">
      <Typography variant="h3">Not Supported</Typography>
      <Typography variant="body">
        Your browser does not support the CSS Paint API. Try Chrome, Edge, or Opera.
      </Typography>
    </div>
  {/if}
</div>

<style>
  .gallery {
    display: grid;
    gap: var(--space-4);
    min-width: 0;
  }

  .example {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: var(--space-4);
    padding-block: var(--space-4);
  }

  .example + .example {
    border-top: 1px dashed var(--border-default);
  }

  .showcase {
    display: grid;
    grid-template-columns: repeat(3, 33.33%);
    max-width: 100%;
    align-items: start;
  }

  .tile {
    position: relative;
    margin: 0;
  }

  .ratio-badge {
    position: absolute;
    inset-block-end: var(--space-2);
    inset-inline-start: var(--space-2);
    border: var(--border-width-thin) solid var(--border-default);
    border-radius: 999px;
    background: var(--surface-default);
    padding: var(--space-1) var(--space-2);
  }

  .ratio-badge :global(.ratio-label) {
    font-family: var(--font-mono);
  }

  .paint-box {
    aspect-ratio: 1;
    border-radius: var(--radius-sm);
    border: var(--border-width-thin) solid var(--border-default);

    &.checkerboard {
      background: paint(checkerboard);

      &:nth-child(1) {
        --checker-color-1: #e5e7eb;
        --checker-color-2: #ffffff;
        --checker-size: 8;
      }
      
      &:nth-child(2) {
        --checker-color-1: #fee2e2;
        --checker-color-2: #fecaca;
        --checker-size: 20;
      }
      
      &:nth-child(3) {
        --checker-color-1: #dbeafe;
        --checker-color-2: #bfdbfe;
        --checker-size: 40;
      }
    }

    &.punch-hole {
      background: paint(punch-hole);

      &:nth-child(1) {
        background-color: unset;
        --punch-hole-bg: #06b6d4;
        --punch-hole-size: 16px;
      }

      &:nth-child(2) {
        background-color: #fdf2f8;
        --punch-hole-bg: #ec4899;
        --punch-hole-size: 32px;
      }

      &:nth-child(3) {
        background-color: #fff1f2;
        --punch-hole-bg: #f43f5e;
        --punch-hole-size: 48px;
      }
    }

    &.circle {
      background: paint(circle);
    }
  }

  .tile:nth-child(1) .paint-box {
    --circle-color: #3b82f6;
    aspect-ratio: 1;
  }

  .tile:nth-child(2) .paint-box {
    --circle-color: #8b5cf6;
    aspect-ratio: 16/9;
  }

  .tile:nth-child(3) .paint-box {
    --circle-color: #10b981;
    aspect-ratio: 2/3;
  }

  @media (max-width: 640px) {
    .showcase {
      grid-template-columns: none;
      grid-auto-flow: column;
      grid-auto-columns: 72%;
      gap: var(--space-3);
      overflow-x: auto;
      overscroll-behavior-x: contain;
      scroll-snap-type: x mandatory;
      padding-bottom: var(--space-2);
    }

    .showcase > * {
      scroll-snap-align: start;
      scroll-snap-stop: always;
    }
  }

  .unsupported {
    padding: var(--space-6);
    background: var(--surface-default);
    border: var(--stroke) dashed var(--status-warning);
    border-radius: var(--sketch-radius);
    text-align: left;
  }
</style>
