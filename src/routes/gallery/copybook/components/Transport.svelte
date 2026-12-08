<script lang="ts">
  import Button from '#lib/components/ui/button/Button.svelte';

  let {
    time,
    duration,
    playing,
    ended,
    ontoggle,
    onseek,
    oncommit,
  }: {
    time: number;
    duration: number;
    playing: boolean;
    ended: boolean;
    ontoggle: () => void;
    onseek: (value: number) => void;
    oncommit: (value: number) => void;
  } = $props();

  const label = $derived(
    ended ? 'Replay the writing' : playing ? 'Pause the writing' : 'Play the writing',
  );
  const state = $derived(ended ? 'ended' : playing ? 'playing' : 'idle');
</script>

<div class="transport" role="group" aria-label="Writing playback" data-playback data-state={state}>
  <Button
    variant="ghost"
    size="sm"
    onclick={ontoggle}
    aria-label={label}
    data-thumbnail-play
  >
    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      {#if ended}
        <path d="M12 5V2L7 6l5 4V7a5 5 0 1 1-5 5H5a7 7 0 1 0 7-7z" />
      {:else if playing}
        <path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z" />
      {:else}
        <path d="M8 5v14l11-7z" />
      {/if}
    </svg>
  </Button>

  <input
    class="scrub"
    type="range"
    min="0"
    max={duration}
    step="0.01"
    value={time}
    oninput={(event) => onseek(Number(event.currentTarget.value))}
    onchange={(event) => oncommit(Number(event.currentTarget.value))}
    aria-label="Seek through the writing"
    aria-valuetext="{time.toFixed(1)} seconds of {duration}"
    style="--progress: {duration > 0 ? time / duration : 0}"
  />

  <span class="status" aria-live="polite">{ended ? 'Writing complete' : ''}</span>
</div>

<style>
  .transport {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    min-width: 0;
  }

  .scrub {
    width: clamp(120px, 22vw, 260px);
    accent-color: var(--text-primary);
    cursor: pointer;
  }

  .status {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
</style>
