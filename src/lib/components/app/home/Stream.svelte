<div class="stream" aria-hidden="true">
  <svg class="stream-flow" viewBox="0 0 100 1000" preserveAspectRatio="none">
    <defs>
      <linearGradient id="stream-tail" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0.88" stop-color="white" />
        <stop offset="1" stop-color="white" stop-opacity="0" />
      </linearGradient>
      <mask id="stream-tail-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="100" height="1000">
        <rect x="0" y="0" width="100" height="1000" fill="url(#stream-tail)" />
      </mask>
    </defs>
    <g class="stream-spine" mask="url(#stream-tail-mask)">
      <path
        class="stream-wash"
        d="M50 0c8 70-10 130-5 200c8 66 13 134 6 200c-8 54-13 134-6 200c8 62 13 138 6 200c-8 62-10 132-3 200"
        fill="none"
        stroke="var(--stream-wash)"
        stroke-linecap="round"
      />
      <path
        class="stream-ink"
        d="M50 0c8 70-10 130-5 200c8 66 13 134 6 200c-8 54-13 134-6 200c8 62 13 138 6 200c-8 62-10 132-3 200"
        fill="none"
        stroke="var(--stream-current)"
        stroke-linecap="round"
      />
      <!-- A second offset ink stroke keeps the edge drawn rather than filtered. -->
      <path
        class="stream-ink stream-ink-bleed"
        d="M50 0c8 70-10 130-5 200c8 66 13 134 6 200c-8 54-13 134-6 200c8 62 13 138 6 200c-8 62-10 132-3 200"
        fill="none"
        stroke="var(--stream-current)"
        stroke-linecap="round"
        transform="translate(1.1 0.4)"
      />
      <path
        class="stream-dash"
        d="M50 0c8 70-10 130-5 200c8 66 13 134 6 200c-8 54-13 134-6 200c8 62 13 138 6 200c-8 62-10 132-3 200"
        fill="none"
        stroke="var(--stream-dash)"
        pathLength="640"
        stroke-dasharray="4 10"
        stroke-linecap="round"
      />
    </g>
  </svg>

  <svg class="stream-head" viewBox="0 0 80 80">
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
    top: calc(var(--stream-head-size) / 2);
    left: 0;
    display: block;
    width: 100%;
    height: calc(100% - var(--stream-head-size) / 2);
    overflow: visible;
  }

  .stream-wash {
    stroke-width: var(--stream-wash-width);
    opacity: 0.55;
    vector-effect: non-scaling-stroke;
  }

  .stream-ink {
    stroke-width: 3px;
    vector-effect: non-scaling-stroke;
  }

  .stream-ink-bleed {
    stroke-width: 2px;
    opacity: 0.32;
  }

  .stream-dash {
    stroke-width: 1.3px;
    vector-effect: non-scaling-stroke;
  }

  .stream-head {
    position: absolute;
    top: 0;
    left: 50%;
    width: var(--stream-head-size);
    height: var(--stream-head-size);
    transform: translateX(-50%);
    overflow: visible;
  }

  .stream-head circle,
  .stream-head path {
    stroke-width: 2.6px;
    vector-effect: non-scaling-stroke;
  }

  @media (prefers-reduced-motion: no-preference) {
    .stream {
      animation: reveal-stream 1.5s var(--ease-ink) 200ms both;
    }

    @keyframes reveal-stream {
      from {
        opacity: 0;
      }
    }
  }

  @media (max-width: 900px) {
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
