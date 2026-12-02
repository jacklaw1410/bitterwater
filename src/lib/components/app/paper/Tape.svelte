<script lang="ts">
  interface Props {
    /** Which edge of the parent the tape sits on. */
    side?: 'left' | 'right' | 'center';
    /** Distance from the chosen edge. Ignored when `side` is `center`. */
    inset?: string;
    /** CSS width of the strip. */
    width?: string;
    /** Rotation in degrees. */
    rotate?: number;
    /** Distance above the parent edge. */
    top?: string;
    /** Paper tape for sheets, marker tape for index cards. */
    tone?: 'paper' | 'marker';
  }

  let {
    side = 'left',
    inset = '8%',
    width = 'clamp(3.5rem, 18%, 6.5rem)',
    rotate = -3.5,
    top = '-0.7rem',
    tone = 'paper',
  }: Props = $props();
</script>

<span
  class="tape tape--{side} tape--{tone}"
  aria-hidden="true"
  style:top
  style:width
  style:--tape-inset={inset}
  style:--tape-rotate={`${rotate}deg`}
></span>

<style>
  .tape {
    position: absolute;
    height: 1.4rem;
    background: color-mix(in srgb, var(--paper-200) 74%, transparent);
    border: 1px solid color-mix(in srgb, var(--ink-800) 14%, transparent);
    opacity: 0.85;
    pointer-events: none;
    z-index: 1;
  }

  .tape--left {
    left: var(--tape-inset);
    transform: rotate(var(--tape-rotate));
  }

  .tape--right {
    right: var(--tape-inset);
    transform: rotate(var(--tape-rotate));
  }

  .tape--center {
    left: 50%;
    transform: translateX(-50%) rotate(var(--tape-rotate));
  }

  .tape--marker {
    background: color-mix(in srgb, var(--marker-soft) 70%, transparent);
    border: 0;
    border-left: 1px dashed color-mix(in srgb, var(--text-primary) 25%, transparent);
    border-right: 1px dashed color-mix(in srgb, var(--text-primary) 25%, transparent);
    border-radius: 1px;
  }
</style>
