<script lang="ts">
  interface Props {
    /** Corner radius in pixels. */
    radius?: number;
    /** Filter seed, so neighbouring frames do not share the same wobble. */
    seed?: number;
  }

  let { radius = 14, seed = 1 }: Props = $props();

  const filterId = $props.id();
</script>

<svg class="ink-frame" aria-hidden="true" focusable="false">
  <defs>
    <filter id={filterId} x="-8%" y="-8%" width="116%" height="116%">
      <feTurbulence
        type="fractalNoise"
        baseFrequency="0.02"
        numOctaves="2"
        seed={seed}
        result="noise"
      />
      <feDisplacementMap
        in="SourceGraphic"
        in2="noise"
        scale="3"
        xChannelSelector="R"
        yChannelSelector="G"
      />
    </filter>
  </defs>
  <!-- Without SVG filter support the rect degrades to a clean rounded border. -->
  <rect width="100%" height="100%" rx={radius} ry={radius} filter="url(#{filterId})" />
</svg>

<style>
  .ink-frame {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    overflow: visible;
    pointer-events: none;
  }

  rect {
    fill: none;
    stroke: var(--ink-frame-color, var(--border-default));
    stroke-width: var(--stroke);
  }
</style>
