<div class="stream" aria-hidden="true">
  <svg class="stream-flow" viewBox="0 0 120 540" preserveAspectRatio="none">
    <defs>
      <filter id="stream-wobble" x="-30%" y="-5%" width="160%" height="110%">
        <feTurbulence
          type="fractalNoise"
          baseFrequency="0.013"
          numOctaves="2"
          seed="4"
          result="noise"
        />
        <feDisplacementMap in="SourceGraphic" in2="noise" scale="7" />
      </filter>
    </defs>
    <g transform="translate(-640 -196)">
      <path
        class="stream-wash"
        d="M700 196c38 40 10 74-14 98-34 34-50 58-30 96 18 34 54 38 54 84 0 46-46 56-52 98-6 44 28 62 26 104-2 40-40 50-46 92-4 32 6 56 20 76"
        fill="none"
        stroke="var(--wash)"
        stroke-width="38"
        stroke-linecap="round"
        opacity="0.55"
        filter="url(#stream-wobble)"
      />
      <path
        class="stream-ink"
        d="M700 196c38 40 10 74-14 98-34 34-50 58-30 96 18 34 54 38 54 84 0 46-46 56-52 98-6 44 28 62 26 104-2 40-40 50-46 92-4 32 6 56 20 76"
        fill="none"
        stroke="var(--action-primary-bg)"
        stroke-width="3"
        stroke-linecap="round"
        filter="url(#stream-wobble)"
      />
      <path
        d="M700 196c38 40 10 74-14 98-34 34-50 58-30 96 18 34 54 38 54 84 0 46-46 56-52 98-6 44 28 62 26 104-2 40-40 50-46 92-4 32 6 56 20 76"
        fill="none"
        stroke="var(--text-primary)"
        stroke-width="1.3"
        stroke-dasharray="2 10"
        stroke-linecap="round"
        filter="url(#stream-wobble)"
      />
    </g>
  </svg>

  <svg class="stream-head" viewBox="0 0 80 96">
    <path
      d="M40 32V10M26 38l-10-10M54 38l10-10"
      fill="none"
      stroke="var(--action-primary-bg)"
      stroke-width="2.6"
      stroke-linecap="round"
    />
    <circle
      cx="40"
      cy="44"
      r="18"
      fill="var(--wash)"
      stroke="var(--action-primary-bg)"
      stroke-width="2.6"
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
    display: block;
    width: 100%;
    height: 100%;
    overflow: visible;
  }

  .stream-head {
    position: absolute;
    top: -1rem;
    left: 50%;
    width: 3.8rem;
    height: 4.6rem;
    transform: translateX(-50%);
    overflow: visible;
  }

  @media (prefers-reduced-motion: no-preference) {
    .stream-flow {
      animation: reveal-stream 1.5s var(--ease-ink) 200ms both;
    }

    @keyframes reveal-stream {
      from {
        clip-path: inset(0 0 100% 0);
      }
      to {
        clip-path: inset(0);
      }
    }
  }

  @media (max-width: 900px) {
    .stream {
      left: 1.1rem;
      transform: none;
      width: 3.6rem;
    }

    .stream-head {
      top: -0.6rem;
      width: 2.6rem;
      height: 3.2rem;
    }
  }
</style>
