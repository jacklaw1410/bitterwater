<script lang="ts">
  import type { StreamConfig } from './stream-config.ts';

  interface Props {
    config: StreamConfig;
  }

  let { config }: Props = $props();

  const uid = $props.id();
  const path =
    'M50 0C50 80 65 170 65 250C65 330 35 420 35 500C35 580 65 670 65 750C65 830 50 920 50 1000';
</script>

<div
  class="stream"
  data-variant={config.variant}
  data-head-entry={config.headEntry}
  aria-hidden="true"
>
  <svg class="stream-flow stream-flow--wash" viewBox="0 0 100 1000" preserveAspectRatio="none">
    <defs>
      <linearGradient id={`stream-tail-wash-${uid}`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0.88" stop-color="white" />
        <stop offset="1" stop-color="white" stop-opacity="0" />
      </linearGradient>
      <mask
        id={`stream-tail-mask-wash-${uid}`}
        maskUnits="userSpaceOnUse"
        x="0"
        y="0"
        width="100"
        height="1000"
      >
        <rect
          x="0"
          y="0"
          width="100"
          height="1000"
          fill={`url(#stream-tail-wash-${uid})`}
        />
      </mask>
      <clipPath id={`stream-reveal-wash-${uid}`} clipPathUnits="userSpaceOnUse">
        <path class="stream-reveal" d="M0 0H100V950Q100 1000 50 1000Q0 1000 0 950Z" />
      </clipPath>
    </defs>
    <g
      mask={`url(#stream-tail-mask-wash-${uid})`}
      clip-path={`url(#stream-reveal-wash-${uid})`}
    >
      <path
        class="stream-wash"
        d={path}
        fill="none"
        stroke="var(--stream-wash)"
        stroke-linecap="round"
      />
    </g>
  </svg>

  <svg class="stream-flow stream-flow--ink" viewBox="0 0 100 1000" preserveAspectRatio="none">
    <defs>
      <linearGradient id={`stream-tail-ink-${uid}`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0.88" stop-color="white" />
        <stop offset="1" stop-color="white" stop-opacity="0" />
      </linearGradient>
      <mask
        id={`stream-tail-mask-ink-${uid}`}
        maskUnits="userSpaceOnUse"
        x="0"
        y="0"
        width="100"
        height="1000"
      >
        <rect
          x="0"
          y="0"
          width="100"
          height="1000"
          fill={`url(#stream-tail-ink-${uid})`}
        />
      </mask>
      <clipPath id={`stream-reveal-ink-${uid}`} clipPathUnits="userSpaceOnUse">
        <path class="stream-reveal" d="M0 0H100V950Q100 1000 50 1000Q0 1000 0 950Z" />
      </clipPath>
    </defs>
    <g
      mask={`url(#stream-tail-mask-ink-${uid})`}
      clip-path={`url(#stream-reveal-ink-${uid})`}
    >
      <path
        class="stream-ink"
        d={path}
        fill="none"
        stroke="var(--stream-current)"
        stroke-linecap="round"
      />
      <!-- A second offset ink stroke keeps the edge drawn rather than filtered. -->
      <path
        class="stream-ink stream-ink-bleed"
        d={path}
        fill="none"
        stroke="var(--stream-current)"
        stroke-linecap="round"
        transform="translate(1.1 0.4)"
      />
      <path
        class="stream-dash"
        d={path}
        fill="none"
        stroke="var(--stream-dash)"
        pathLength="640"
        stroke-dasharray="4 10"
        stroke-linecap="round"
      />
    </g>
  </svg>

  {#if config.bead}
    <div class="stream-crest-track">
      {#if config.variant === 'thread'}
        <svg class="stream-crest stream-crest--thread" viewBox="0 0 60 92">
          <circle class="crest-aura" cx="30" cy="46" r="22" />
          <circle class="crest-thread" cx="30" cy="46" r="15" />
          <circle class="crest-thread-core" cx="30" cy="46" r="3.2" />
        </svg>
      {:else}
        <svg class="stream-crest" viewBox="0 0 60 92">
          <path
            class="crest-aura"
            d="M30 4C19 20 8 33 8 51a22 22 0 0 0 44 0C52 33 41 20 30 4Z"
          />
          <path
            class="crest-body"
            d="M30 13C22 26 13 37 13 52a17 17 0 0 0 34 0C47 37 38 26 30 13Z"
          />
          <path class="crest-glint" d="M22 46c0-7 4-12 9-17" />
        </svg>
      {/if}
    </div>
  {/if}

  <svg class="stream-source" viewBox="0 0 80 80">
    <circle cx="40" cy="40" r="19" fill="var(--stream-wash)" stroke="var(--stream-ink)" />
    <path
      d="M40 18V1M28.6 13.4 21 2M51.4 13.4 59 2"
      fill="none"
      stroke="var(--stream-ink)"
      stroke-linecap="round"
    />
  </svg>
</div>

<style>
  .stream {
    --head-size: calc(var(--stream-head-size) * var(--stream-head-scale, 1));
    --crest-width: calc(var(--stream-wash-width) * var(--stream-wash-scale, 1) * 1.35);
    --crest-height: calc(var(--crest-width) * 1.53);
    --crest-enter-opacity: 0;
    --crest-enter-scale: 1;
    --crest-peak-scale: 1;
    position: absolute;
    top: 0;
    bottom: 0;
    left: 50%;
    width: 9rem;
    height: 100%;
    transform: translateX(-50%);
    z-index: 0;
    overflow: visible;
  }

  .stream-flow {
    position: absolute;
    top: calc(var(--head-size) / 2);
    left: 0;
    display: block;
    width: 100%;
    height: calc(100% - var(--head-size) / 2);
    overflow: visible;
  }

  .stream-wash {
    stroke-width: calc(var(--stream-wash-width) * var(--stream-wash-scale, 1));
    opacity: 0.55;
    vector-effect: non-scaling-stroke;
  }

  .stream-ink {
    stroke-width: var(--stream-ink-width, 3px);
    vector-effect: non-scaling-stroke;
  }

  .stream-reveal {
    transform-box: fill-box;
    transform-origin: 50% 0;
  }

  .stream-ink-bleed {
    stroke-width: calc(var(--stream-ink-width, 3px) * 0.66);
    opacity: 0.32;
  }

  .stream-dash {
    stroke-width: 1.3px;
    opacity: var(--stream-dash-opacity, 1);
    vector-effect: non-scaling-stroke;
  }

  .stream-crest-track {
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    height: 100%;
    z-index: 2;
    pointer-events: none;
  }

  .stream-crest {
    position: absolute;
    top: 0;
    left: 50%;
    width: var(--crest-width);
    height: var(--crest-height);
    overflow: visible;
    transform: translateX(-50%);
    transform-origin: 50% 56.5%;
  }

  .crest-aura {
    fill: var(--stream-wash);
    opacity: 0.8;
  }

  .crest-body {
    fill: var(--stream-wash);
    stroke: var(--stream-ink);
    stroke-width: 2.4px;
    vector-effect: non-scaling-stroke;
    filter: drop-shadow(0 3px 5px rgb(16 35 61 / 0.18));
  }

  .crest-glint {
    fill: none;
    stroke: var(--paper-50);
    stroke-width: 2.2px;
    stroke-linecap: round;
    opacity: 0.9;
  }

  .crest-thread {
    fill: none;
    stroke: var(--stream-ink);
    stroke-width: 2.4px;
    vector-effect: non-scaling-stroke;
  }

  .crest-thread-core {
    fill: var(--stream-ink);
  }

  .stream-source {
    position: absolute;
    top: 0;
    left: 50%;
    width: var(--head-size);
    height: var(--head-size);
    overflow: visible;
    transform: translateX(-50%);
    transform-origin: 50% 50%;
    z-index: 3;
  }

  .stream-source circle,
  .stream-source path {
    stroke-width: 2.6px;
    vector-effect: non-scaling-stroke;
  }

  .stream[data-variant='flood'] {
    --crest-width: calc(var(--stream-wash-width) * var(--stream-wash-scale, 1) * 1.55);
  }

  .stream[data-variant='thread'] {
    --crest-width: calc(var(--stream-wash-width) * var(--stream-wash-scale, 1) * 0.9);
  }

  .stream[data-head-entry='instant'] {
    --crest-enter-opacity: 1;
  }

  .stream[data-head-entry='fade'] {
    --crest-enter-opacity: 0;
  }

  .stream[data-head-entry='bloom'] {
    --crest-enter-opacity: 0;
    --crest-enter-scale: 0.55;
    --crest-peak-scale: 1.12;
  }

  @media (prefers-reduced-motion: no-preference) {
    .stream-reveal {
      transform: scaleY(0);
    }

    .stream-flow--wash .stream-reveal {
      animation: stream-reveal var(--intro-duration) var(--intro-ease) var(--intro-delay) both;
    }

    /* The ink chases the wash, so the ribbon reads as layered water rather than one wipe. */
    .stream-flow--ink .stream-reveal {
      animation: stream-reveal calc(var(--intro-duration) * 0.94) var(--intro-ease)
        calc(var(--intro-delay) + 60ms) both;
    }

    .stream-flow--ink .stream-dash {
      animation: stream-dash-settle 360ms var(--ease-in-out)
        calc(var(--intro-delay) + var(--intro-duration) * 0.86) both;
    }

    .stream-crest-track {
      animation: stream-crest-fall var(--intro-duration) var(--intro-ease) var(--intro-delay)
        both;
    }

    .stream-crest {
      animation: stream-crest-sway var(--intro-duration) var(--intro-ease) var(--intro-delay)
        both;
    }

    .stream-crest--thread {
      animation-timing-function: var(--ease-out-bounce);
    }

    .crest-aura {
      animation: crest-aura-pulse 780ms var(--ease-in-out) calc(var(--intro-delay) + 180ms)
        infinite;
    }

    .stream[data-head-entry='bloom'] .stream-source {
      animation: stream-source-in 540ms var(--ease-out-bounce) both;
    }

    .stream[data-head-entry='fade'] .stream-source {
      animation: stream-source-fade 320ms var(--ease-in-out) both;
    }

    @keyframes stream-reveal {
      to {
        transform: scaleY(1);
      }
    }

    @keyframes stream-dash-settle {
      from {
        opacity: 0;
      }

      to {
        opacity: var(--stream-dash-opacity, 1);
      }
    }

    @keyframes stream-crest-fall {
      from {
        top: calc(var(--head-size) / 2 - var(--crest-height) * 0.565);
      }

      to {
        top: calc(100% - var(--crest-height) * 0.565);
      }
    }

    @keyframes stream-crest-sway {
      0% {
        opacity: var(--crest-enter-opacity);
        scale: var(--crest-enter-scale);
        translate: 0 0;
      }

      10% {
        opacity: 1;
        scale: var(--crest-peak-scale);
      }

      16% {
        scale: 1;
      }

      32% {
        translate: 2.4px 0;
      }

      56% {
        translate: -2.2px 0;
      }

      78% {
        translate: 2px 0;
      }

      88% {
        opacity: 1;
      }

      100% {
        opacity: 0;
        scale: 0.82;
        translate: -0.8px 0;
      }
    }

    @keyframes stream-source-fade {
      from {
        opacity: 0;
      }

      to {
        opacity: 1;
      }
    }

    @keyframes crest-aura-pulse {
      0%,
      100% {
        opacity: 0.45;
        scale: 0.86;
      }

      50% {
        opacity: 0.9;
        scale: 1.18;
      }
    }

    @keyframes stream-source-in {
      0% {
        opacity: 0;
        scale: 0.55;
      }

      22% {
        opacity: 1;
        scale: 1.08;
      }

      42% {
        scale: 1;
      }
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .stream-crest-track {
      display: none;
    }
  }

  @container (max-width: 900px) {
    .stream {
      --stream-wash-width: 1.9rem;
      --stream-head-size: var(--stream-mobile-width);

      left: auto;
      right: var(--stream-mobile-inset);
      transform: none;
      width: var(--stream-mobile-width);
    }
  }
</style>
