<svg class="stream" viewBox="0 0 120 900" preserveAspectRatio="none" aria-hidden="true">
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
  <g transform="translate(-640 -140)">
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
    <circle
      cx="700"
      cy="186"
      r="20"
      fill="var(--wash)"
      stroke="var(--action-primary-bg)"
      stroke-width="2.6"
      filter="url(#stream-wobble)"
    />
    <path
      d="M700 164v-18M688 158l-8-12M712 158l8-12"
      stroke="var(--action-primary-bg)"
      stroke-width="2.4"
      stroke-linecap="round"
    />
  </g>
</svg>

<style>
  .stream {
    position: absolute;
    top: 0;
    bottom: 0;
    left: 50%;
    width: 9rem;
    transform: translateX(-50%);
    z-index: 0;
    overflow: visible;
  }

  @media (prefers-reduced-motion: no-preference) {
    .stream {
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
  }
</style>
