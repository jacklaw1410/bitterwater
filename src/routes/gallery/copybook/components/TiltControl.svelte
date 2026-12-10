<script lang="ts">
  let { value = $bindable(18) }: { value?: number } = $props();
</script>

<label class="tilt">
  <span>Upright</span>
  <input
    type="range"
    min="0"
    max="90"
    step="1"
    bind:value
    aria-label="Notebook tilt, from upright to flat"
  />
  <span>Flat</span>
</label>

<style>
  .tilt {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    font-family: var(--font-mono);
    font-size: var(--text-xs);
    color: var(--text-secondary);
  }

  .tilt input {
    width: clamp(96px, 18vw, 160px);
    accent-color: var(--text-primary);
    cursor: pointer;
  }
</style>
