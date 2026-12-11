<script module lang="ts">
  import type { Picture } from '@sveltejs/enhanced-img';

  const coverModules = import.meta.glob<{ default: Picture }>(
    '../../../lib/assets/cover-flow/*.jpeg',
    {
      eager: true,
      query: { enhanced: true, w: '120;150;250', format: 'webp;jpeg' },
    },
  );

  /** LQIP placeholders: 24px WebP, generated at build time by the same sharp pipeline. */
  const tinyModules = import.meta.glob<{ default: Picture }>(
    '../../../lib/assets/cover-flow/*.jpeg',
    {
      eager: true,
      query: { enhanced: true, w: '24', format: 'webp', quality: '30' },
    },
  );

  const tinyByPath = new Map(
    Object.entries(tinyModules).map(([path, module]) => [path, module.default.img.src]),
  );

  /** Covers in numeric filename order; glob keys sort lexicographically (image_10 before image_2). */
  const covers = Object.entries(coverModules)
    .map(([path, module]) => ({
      picture: module.default,
      tiny: tinyByPath.get(path) ?? '',
      alt: `Image ${path.match(/image_(\d+)\.jpeg$/)?.[1] ?? ''}`,
      position: Number(path.match(/image_(\d+)\.jpeg$/)?.[1] ?? 0),
    }))
    .sort((a, b) => a.position - b.position);
</script>

<script lang="ts">
  // oxlint-disable-next-line no-unassigned-vars
  let carousell: HTMLUListElement;
  let progress = $state(0);
  /**
   * Hide the full image behind its LQIP until it loads, then fade it in. Inline styles only, set
   * from JS: without JS the full image simply shows, and a cached image never gets hidden.
   */
  const watchCover = (node: HTMLDivElement) => {
    const img = node.querySelector<HTMLImageElement>('img.cover-full');
    if (!img || (img.complete && img.naturalWidth > 0)) return;

    const reveal = () => {
      img.style.opacity = '1';
    };

    img.style.opacity = '0';
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      img.style.transition = 'opacity 300ms ease-out';
    }
    img.addEventListener('load', reveal);

    return {
      destroy() {
        img.removeEventListener('load', reveal);
      },
    };
  };

  const updateProgress = () => {
    const max = carousell.scrollWidth - carousell.clientWidth;
    progress = max > 0 ? Math.min(1, Math.max(0, carousell.scrollLeft / max)) : 0;
  };

  $effect(() => {
    const child = carousell.children[Math.floor(carousell.children.length / 2) - 1] as
      | HTMLElement
      | undefined;
    if (child) {
      carousell.scrollLeft =
        child.offsetLeft - carousell.offsetLeft - (carousell.clientWidth - child.offsetWidth) / 2;
    } else {
      carousell.scrollBy({ left: (carousell.scrollWidth - carousell.clientWidth) / 2 });
    }
    updateProgress();
  });
</script>

<svelte:head>
  <title>Bitter Water - Cover Flow</title>
</svelte:head>

<div class="cover-flow-page">
  <h1>Cover Flow</h1>
  <p>
    Experience the <a href="https://en.wikipedia.org/wiki/Cover_Flow">Cover Flow</a> effect by
    scrolling through the images. This effect is achieved using 100% CSS, making it fast and
    efficient.
  </p>

  <div class="cover-flow-stage">
    <ul
      class="carousell"
      aria-roledescription="carousell"
      aria-label="Cover flow of images"
      bind:this={carousell}
      onscroll={updateProgress}
      data-thumbnail-target
    >
      <li class="placeholder"></li>
      {#each covers as cover (cover.alt)}
        <li class="slide" aria-label={cover.alt}>
          <div class="card" use:watchCover>
            <span class="lqip-wrap">
              <img class="lqip" src={cover.tiny} alt="" aria-hidden="true" draggable="false" />
            </span>
            <enhanced:img
              class="cover-full"
              src={cover.picture}
              alt={cover.alt}
              draggable="false"
              sizes="(max-width: 480px) 120px, (max-width: 640px) 150px, 250px"
              loading="lazy"
            />
          </div>
        </li>
      {/each}
      <li class="placeholder"></li>
    </ul>

    <div class="readout">
      <span class="cover-count">{covers.length} covers</span>
      <div
        class="progress"
        role="progressbar"
        aria-label="Cover flow scroll position"
        aria-valuemin="0"
        aria-valuemax="100"
        aria-valuenow={Math.round(progress * 100)}
      >
        <span class="progress-fill" style:transform={`scaleX(${progress})`}></span>
      </div>
    </div>
  </div>
</div>

<style>
  .cover-flow-page {
    display: flex;
    min-height: calc(100svh - 13rem);
    flex-direction: column;
    justify-content: center;
  }

  .cover-flow-stage {
    display: flex;
    flex-direction: column;
  }

  .readout {
    display: flex;
    width: 100%;
    max-width: 44rem;
    align-items: center;
    gap: var(--space-4);
    margin: var(--space-4) auto 0;
  }

  .cover-count {
    color: var(--text-secondary);
    font-family: var(--font-mono);
    font-size: var(--text-xs);
    line-height: var(--line-height-tight);
    white-space: nowrap;
  }

  .progress {
    flex: 1;
    height: var(--stroke-bold);
    overflow: hidden;
    background: var(--surface-overlay);
    border-radius: 999px;
  }

  .progress-fill {
    display: block;
    width: 100%;
    height: 100%;
    background: var(--action-primary-bg);
    border-radius: inherit;
    transform-origin: left center;
  }

  :root {
    --cover-size: 250px;
    --cover-frame: calc(var(--cover-size) + 2 * var(--space-2) + 2 * var(--stroke));
  }

  @media (max-width: 640px) {
    :root {
      --cover-size: 150px;
    }

    .cover-flow-page {
      justify-content: flex-start;
    }
  }

  @media (max-width: 480px) {
    :root {
      --cover-size: 120px;
    }
  }

  @keyframes adjust-z-index {
    0% {
      z-index: 1;
    }
    50% {
      z-index: 100;
    }
    100% {
      z-index: 1;
    }
  }
  @keyframes rotate-cover {
    0% {
      transform: translate(-100%) rotateY(-45deg);
    }
    35% {
      transform: translate(0) rotateY(-45deg);
    }
    50% {
      transform: rotateY(0deg) scale(1.4);
    }
    65% {
      transform: translate(0) rotateY(45deg);
    }
    100% {
      transform: translate(100%) rotateY(45deg);
    }
  }
  @keyframes fade-in {
    from {
      opacity: 0;
    }
    to {
      opacity: 1;
    }
  }
  .carousell {
    /*
     * WebKit renders intersecting 3D planes literally, slicing neighbouring
     * cards through each other. Keep the scroll container flat so the slides
     * stack by z-index, while each slide tracks the shared vanishing point.
     */
    --carousel-pad-top: var(--space-16);
    --carousel-pad-bottom: calc(var(--space-16) + var(--space-10));
    /* Carousel centre in slide coordinates: asymmetric padding plus line box. */
    --perspective-y: calc(
      50% + (var(--carousel-pad-bottom) - var(--carousel-pad-top)) / 2 + 0.25rem
    );
    transform-style: flat;
    perspective: 40em;
    container-type: inline-size;
    list-style: none;
    white-space: nowrap;
    overflow-x: auto;
    overflow-y: hidden;
    scroll-snap-type: x mandatory;
    scrollbar-width: none;
    padding-block: var(--carousel-pad-top) var(--carousel-pad-bottom);
    padding-inline: 0;

    /*
     * We use a fade-in animation to gracefully introduce the carousel.
     * On load, we programmatically scroll to a starting element by setting
     * `scrollLeft`. `scrollIntoView` would also scroll the page vertically
     * and move the header out of view. The fade-in hides the jump to
     * prevent a jarring flicker.
     *
     * Note that `scrollIntoView({ behavior: 'smooth' })` is not used
     * because its smooth scrolling animation does not respect the
     * `scroll-snap-type` property, leading to misaligned elements.
     */
    animation-name: fade-in;
    animation-timing-function: ease-in;
    animation-duration: 500ms;
    animation-iteration-count: 1;
    animation-fill-mode: forwards;
  }
  @media (max-width: 480px) {
    .carousell {
      --carousel-pad-top: var(--space-8);
      --carousel-pad-bottom: var(--space-12);
    }
  }
  .placeholder {
    display: inline-block;
    width: calc((100% - var(--cover-frame)) / 2);
  }
  /*
   * The snap target is separate from the animated visual: transformed
   * boxes shift their scroll-snap area, which otherwise pulls the end
   * snap targets past the scrollable range.
   */
  .slide {
    display: inline-block;
    width: var(--cover-frame);
    aspect-ratio: 1;
    scroll-snap-align: center;
    position: relative;

    /*
     * Keep each slide flat so whole cards stack by z-index. The perspective
     * origin tracks the carousel centre, giving each card the same vanishing
     * point it had in the shared 3D context.
     */
    transform-style: flat;
    perspective: 40em;

    animation-name: adjust-z-index, adjust-perspective;
    animation-duration: auto;
    animation-timing-function: linear;
    animation-fill-mode: both;
    animation-timeline: view(inline);
  }
  .card {
    position: absolute;
    inset: 0;
    box-sizing: border-box;
    padding: var(--space-2);
    background: var(--surface-default);
    border: var(--stroke) solid var(--border-default);
    border-radius: var(--radius-sm);
    box-shadow: var(--shadow-sm);

    animation-name: rotate-cover;
    animation-duration: auto;
    animation-timing-function: linear;
    animation-fill-mode: both;
    animation-timeline: view(inline);

    will-change: transform;
  }
  @keyframes adjust-perspective {
    0% {
      perspective-origin: calc(0% - 50cqw) var(--perspective-y);
    }
    50% {
      perspective-origin: 50% var(--perspective-y);
    }
    100% {
      perspective-origin: calc(100% + 50cqw) var(--perspective-y);
    }
  }
  /* <enhanced:img> emits <picture><img>, invisible to Svelte's CSS scoping. */
  .card :global(img) {
    width: 100%;
    height: 100%;
    object-fit: cover;
    border-radius: calc(var(--radius-sm) - 2px);

    /* Fade the reflection out before the carousel's vertical overflow clip. */
    -webkit-box-reflect: below 0.5em linear-gradient(transparent 86%, rgba(0, 0, 0, 0.25));

    user-select: none;
  }

  /* Clips the blurred placeholder's bleed to the image box; the full image keeps its reflection. */
  .card .lqip-wrap {
    position: absolute;
    inset: var(--space-2);
    overflow: hidden;
    border-radius: calc(var(--radius-sm) - 2px);
  }

  .card .lqip {
    filter: blur(12px);
    transform: scale(1.15);
    -webkit-box-reflect: none;
  }

  .card :global(picture img) {
    position: relative;
  }
</style>
