<script lang="ts">
  import { onDestroy } from 'svelte';

  import Button from '#lib/components/ui/button/Button.svelte';

  import {
    defaultStreamConfig,
    easeCurves,
    streamVariants,
    streamWaters,
    type EaseCurve,
    type StreamConfig,
    type StreamEase,
    type StreamHeadEntry,
    type StreamReveal,
    type StreamVariant,
    type StreamWater,
  } from './stream-config.ts';

  interface Props {
    config: StreamConfig;
    autoReplay?: boolean;
    onreplay: () => void;
  }

  let { config, autoReplay = $bindable(true), onreplay }: Props = $props();

  const variants: Array<{ id: StreamVariant; label: string; note: string }> = [
    { id: 'spill', label: 'Spill', note: 'A bead leads the pour; content lifts in its wake.' },
    { id: 'flood', label: 'Flood', note: 'A wide wash arrives first; content surfaces through it.' },
    { id: 'thread', label: 'Thread', note: 'A fast hairline drops; content is cut into place.' },
    { id: 'cascade', label: 'Cascade', note: 'A steady sheet rolls down; content surfaces in layers.' },
    { id: 'mist', label: 'Mist', note: 'A soft veil drifts without a bead; content fades through haze.' },
    { id: 'spring', label: 'Spring', note: 'A quick surge snaps forward; content springs into place.' },
  ];

  const eases: Array<{ id: StreamEase; label: string }> = [
    { id: 'pour', label: 'Pour' },
    { id: 'glide', label: 'Glide' },
    { id: 'settle', label: 'Settle' },
    { id: 'surge', label: 'Surge' },
    { id: 'snap', label: 'Snap' },
    { id: 'swell', label: 'Swell' },
    { id: 'custom', label: 'Custom' },
  ];

  const easeControls: Array<{ key: keyof EaseCurve; label: string; max: number }> = [
    { key: 'x1', label: 'X1', max: 1 },
    { key: 'y1', label: 'Y1', max: 1.4 },
    { key: 'x2', label: 'X2', max: 1 },
    { key: 'y2', label: 'Y2', max: 1.4 },
  ];

  const headEntries: Array<{ id: StreamHeadEntry; label: string }> = [
    { id: 'instant', label: 'Instant' },
    { id: 'fade', label: 'Fade' },
    { id: 'bloom', label: 'Bloom' },
  ];

  const waters: Array<{ id: StreamWater; label: string }> = [
    { id: 'bead', label: 'Bead' },
    { id: 'veil', label: 'Veil' },
    { id: 'needle', label: 'Needle' },
    { id: 'surge', label: 'Surge' },
  ];

  const reveals: Array<{ id: StreamReveal; label: string }> = [
    { id: 'lift', label: 'Lift' },
    { id: 'wash', label: 'Wash' },
    { id: 'cut', label: 'Cut' },
    { id: 'fade', label: 'Fade' },
    { id: 'blur', label: 'Blur' },
    { id: 'wipe', label: 'Wipe' },
  ];

  const activeVariant = $derived(variants.find((variant) => variant.id === config.variant));
  const spineMin = $derived(50 - config.curveAmplitude);
  const spineMax = $derived(50 + config.curveAmplitude);
  const activeWater = $derived(
    waters.find(({ id }) => {
      const preset = streamWaters[id];

      return (
        config.headScale === preset.headScale &&
        config.washScale === preset.washScale &&
        config.inkWidth === preset.inkWidth &&
        config.headEntry === preset.headEntry &&
        config.dashed === preset.dashed
      );
    })?.id,
  );

  const applyVariant = (variant: StreamVariant) => {
    const preset = streamVariants[variant];

    Object.assign(config, preset, { easeCurve: { ...preset.easeCurve } });
  };

  const applyEase = (ease: StreamEase) => {
    config.ease = ease;

    if (ease !== 'custom') config.easeCurve = { ...easeCurves[ease] };
  };

  const applyWater = (water: StreamWater) => {
    Object.assign(config, streamWaters[water]);
  };

  const setEasePoint = (key: keyof EaseCurve, value: number) => {
    config.easeCurve = { ...config.easeCurve, [key]: value };
    config.ease = 'custom';
  };

  let exportStatus = $state('');
  let exportTimer: ReturnType<typeof setTimeout> | undefined;

  onDestroy(() => clearTimeout(exportTimer));

  const exportConfig = async () => {
    const json = JSON.stringify(config, null, 2);

    try {
      await navigator.clipboard.writeText(json);
      exportStatus = 'Copied';
    } catch {
      const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
      const link = document.createElement('a');

      link.href = url;
      link.download = 'stream-config.json';
      document.body.append(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      exportStatus = 'Downloaded';
    }

    clearTimeout(exportTimer);
    exportTimer = setTimeout(() => (exportStatus = ''), 1800);
  };
</script>

<aside class="lab-panel" aria-labelledby="motion-title">
  <header class="panel-head">
    <div>
      <h2 id="motion-title">Stream entry</h2>
      <p>Tune the pour, then replay it.</p>
    </div>
    <div class="panel-actions">
      <Button variant="secondary" size="sm" onclick={onreplay}>Replay</Button>
      <Button variant="ghost" size="sm" onclick={exportConfig}>
        {exportStatus || 'Export'}
      </Button>
    </div>
  </header>

  <div class="presets" role="group" aria-label="Variation">
    {#each variants as variant (variant.id)}
      <button
        type="button"
        class="preset"
        aria-pressed={config.variant === variant.id}
        onclick={() => applyVariant(variant.id)}
      >
        {variant.label}
      </button>
    {/each}
  </div>
  <p class="preset-note">{activeVariant?.note}</p>

  <fieldset>
    <legend>Timing</legend>

    <label class="control">
      <span class="control-head">
        <span>Duration</span>
        <output>{config.duration} ms</output>
      </span>
      <input
        type="range"
        min="700"
        max="2400"
        step="50"
        bind:value={config.duration}
        aria-label="Duration"
      />
    </label>

    <label class="control">
      <span class="control-head">
        <span>Hold before pour</span>
        <output>{config.delay} ms</output>
      </span>
      <input
        type="range"
        min="0"
        max="600"
        step="10"
        bind:value={config.delay}
        aria-label="Hold before pour"
      />
    </label>

    <div class="segmented-control">
      <span class="control-head"><span>Ease</span></span>
      <div class="segments" role="group" aria-label="Ease">
        {#each eases as ease (ease.id)}
          <button
            type="button"
            aria-pressed={config.ease === ease.id}
            onclick={() => applyEase(ease.id)}
          >
            {ease.label}
          </button>
        {/each}
      </div>
    </div>

    <div class="curve-controls">
      {#each easeControls as control (control.key)}
        <label class="control curve-control">
          <span class="control-head">
            <span>{control.label}</span>
            <output>{config.easeCurve[control.key].toFixed(2)}</output>
          </span>
          <input
            type="range"
            min={control.key === 'x1' || control.key === 'x2' ? '0' : '-0.2'}
            max={control.max}
            step="0.01"
            value={config.easeCurve[control.key]}
            oninput={(event) => setEasePoint(control.key, event.currentTarget.valueAsNumber)}
            aria-label={`Ease ${control.label}`}
          />
        </label>
      {/each}
    </div>
  </fieldset>

  <fieldset>
    <legend>Spine</legend>

    <label class="control">
      <span class="control-head">
        <span>Spine swing</span>
        <output>{spineMin}–{spineMax}</output>
      </span>
      <input
        type="range"
        min="0"
        max="35"
        step="1"
        bind:value={config.curveAmplitude}
        aria-label="Spine swing"
      />
    </label>

    <label class="control">
      <span class="control-head">
        <span>Turns</span>
        <output>{config.curveTurns}</output>
      </span>
      <input
        type="range"
        min="1"
        max="6"
        step="1"
        bind:value={config.curveTurns}
        aria-label="Spine turns"
      />
    </label>
  </fieldset>

  <fieldset>
    <legend>Water</legend>

    <div class="segmented-control">
      <span class="control-head"><span>Water preset</span></span>
      <div class="segments" role="group" aria-label="Water preset">
        {#each waters as water (water.id)}
          <button
            type="button"
            aria-pressed={activeWater === water.id}
            onclick={() => applyWater(water.id)}
          >
            {water.label}
          </button>
        {/each}
      </div>
    </div>

    <div class="segmented-control">
      <span class="control-head"><span>Head entry</span></span>
      <div class="segments" role="group" aria-label="Head entry">
        {#each headEntries as entry (entry.id)}
          <button
            type="button"
            aria-pressed={config.headEntry === entry.id}
            onclick={() => (config.headEntry = entry.id)}
          >
            {entry.label}
          </button>
        {/each}
      </div>
    </div>

    <label class="control">
      <span class="control-head">
        <span>Head size</span>
        <output>{config.headScale.toFixed(2)}×</output>
      </span>
      <input
        type="range"
        min="0.6"
        max="1.8"
        step="0.05"
        bind:value={config.headScale}
        aria-label="Head size"
      />
    </label>

    <label class="control">
      <span class="control-head">
        <span>Wash width</span>
        <output>{config.washScale.toFixed(2)}×</output>
      </span>
      <input
        type="range"
        min="0.4"
        max="1.8"
        step="0.05"
        bind:value={config.washScale}
        aria-label="Wash width"
      />
    </label>

    <label class="control">
      <span class="control-head">
        <span>Ink weight</span>
        <output>{config.inkWidth.toFixed(2)} px</output>
      </span>
      <input
        type="range"
        min="1.5"
        max="5"
        step="0.25"
        bind:value={config.inkWidth}
        aria-label="Ink weight"
      />
    </label>

    <label class="check">
      <input type="checkbox" bind:checked={config.dashed} />
      <span>Show the dashed current</span>
    </label>

    <label class="check">
      <input type="checkbox" bind:checked={config.bead} />
      <span>Show the leading bead</span>
    </label>
  </fieldset>

  <fieldset>
    <legend>Reveal</legend>

    <div class="segmented-control">
      <span class="control-head"><span>Style</span></span>
      <div class="segments" role="group" aria-label="Reveal style">
        {#each reveals as reveal (reveal.id)}
          <button
            type="button"
            aria-pressed={config.reveal === reveal.id}
            onclick={() => (config.reveal = reveal.id)}
          >
            {reveal.label}
          </button>
        {/each}
      </div>
    </div>

    <label class="control">
      <span class="control-head">
        <span>Stagger</span>
        <output>{config.stagger} ms</output>
      </span>
      <input
        type="range"
        min="0"
        max="200"
        step="10"
        bind:value={config.stagger}
        aria-label="Stagger"
      />
    </label>

    <label class="control">
      <span class="control-head">
        <span>Rise</span>
        <output>{config.travel} px</output>
      </span>
      <input
        type="range"
        min="0"
        max="32"
        step="2"
        bind:value={config.travel}
        aria-label="Rise"
        disabled={config.reveal === 'cut'}
      />
    </label>

    <label class="control">
      <span class="control-head">
        <span>Softness</span>
        <output>{config.blur} px</output>
      </span>
      <input
        type="range"
        min="0"
        max="10"
        step="1"
        bind:value={config.blur}
        aria-label="Softness"
        disabled={config.reveal === 'cut'}
      />
    </label>
  </fieldset>

  <div class="panel-foot">
    <label class="check">
      <input type="checkbox" bind:checked={autoReplay} />
      <span>Replay after every change</span>
    </label>
    <Button
      variant="ghost"
      size="sm"
      onclick={() => {
        Object.assign(config, defaultStreamConfig, {
          easeCurve: { ...defaultStreamConfig.easeCurve },
        });
      }}
    >
      Reset
    </Button>
  </div>
</aside>

<style>
  .lab-panel {
    position: sticky;
    top: var(--space-4);
    align-self: start;
    box-sizing: border-box;
    max-height: calc(100dvh - 9rem);
    overflow-y: auto;
    padding: var(--space-5);
    border: var(--stroke-thin) solid var(--border-default);
    border-radius: var(--radius-lg);
    background: var(--surface-default);
    box-shadow: var(--shadow-md);
    scrollbar-width: thin;
  }

  .panel-head {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: var(--space-4);
  }

  .panel-head h2 {
    margin: 0;
    font-size: var(--text-xl);
    line-height: var(--line-height-tight);
  }

  .panel-head p {
    margin: var(--space-1) 0 0;
    color: var(--text-secondary);
    font-size: var(--text-sm);
    line-height: var(--line-height-snug);
  }

  .panel-actions {
    display: flex;
    flex: none;
    flex-direction: column;
    align-items: stretch;
    gap: var(--space-1);
  }

  .presets {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: var(--space-2);
    margin-top: var(--space-4);
  }

  .preset {
    min-height: 2.5rem;
    padding: var(--space-1) var(--space-2);
    border: var(--stroke-thin) solid var(--border-strong);
    border-radius: var(--radius-sm);
    background: transparent;
    color: var(--text-primary);
    font-family: var(--font-sans);
    font-size: var(--text-sm);
    cursor: pointer;
    transition:
      background-color var(--duration-fast) var(--ease-in-out),
      color var(--duration-fast) var(--ease-in-out),
      transform var(--duration-fast) var(--ease-out-bounce);
  }

  .preset:hover {
    background: var(--action-secondary-hover);
    transform: translateY(-1px);
  }

  .preset[aria-pressed='true'] {
    background: var(--action-primary-bg);
    border-color: var(--action-primary-bg);
    color: var(--text-inverse);
  }

  .preset-note {
    min-height: 2.6em;
    margin: var(--space-2) 0 0;
    color: var(--text-secondary);
    font-size: var(--text-sm);
    line-height: var(--line-height-snug);
  }

  fieldset {
    margin: var(--space-5) 0 0;
    padding: var(--space-4) 0 0;
    border: 0;
    border-top: var(--stroke-thin) solid var(--border-default);
  }

  legend {
    float: left;
    width: 100%;
    margin: 0;
    padding: 0;
    font-size: var(--text-base);
    color: var(--text-primary);
  }

  legend + * {
    clear: both;
  }

  .control {
    display: grid;
    gap: var(--space-1);
    margin-top: var(--space-3);
  }

  .control-head {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: var(--space-3);
    color: var(--text-secondary);
    font-size: var(--text-sm);
    line-height: var(--line-height-snug);
  }

  output {
    flex: none;
    padding: 0 var(--space-2);
    border-radius: var(--radius-sm);
    background: var(--surface-raised);
    color: var(--text-primary);
    font-family: var(--font-mono);
    font-size: var(--text-xs);
    font-variant-numeric: tabular-nums;
  }

  input[type='range'] {
    width: 100%;
    height: 1.5rem;
    margin: 0;
    accent-color: var(--action-primary-bg);
    cursor: pointer;
  }

  input[type='range']:disabled {
    opacity: var(--opacity-disabled);
    cursor: not-allowed;
  }

  .segmented-control {
    margin-top: var(--space-3);
  }

  .curve-controls {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--space-1) var(--space-3);
    margin-top: var(--space-2);
  }

  .curve-control {
    margin-top: 0;
  }

  .segments {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(4rem, 1fr));
    gap: var(--space-1);
    margin-top: var(--space-1);
  }

  .segments button {
    min-height: 2.25rem;
    padding: 0 var(--space-2);
    border: var(--stroke-thin) solid var(--border-default);
    border-radius: var(--radius-sm);
    background: transparent;
    color: var(--text-secondary);
    font-family: var(--font-sans);
    font-size: var(--text-sm);
    cursor: pointer;
  }

  .segments button:hover {
    background: var(--action-secondary-hover);
    color: var(--text-primary);
  }

  .segments button[aria-pressed='true'] {
    border-color: var(--border-strong);
    background: var(--surface-raised);
    color: var(--text-primary);
    box-shadow: inset 0 0 0 1px var(--border-strong);
  }

  .check {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    margin-top: var(--space-3);
    color: var(--text-secondary);
    font-size: var(--text-sm);
    line-height: var(--line-height-snug);
    cursor: pointer;
  }

  .check input {
    flex: none;
    width: 1.15rem;
    height: 1.15rem;
    margin: 0;
    accent-color: var(--action-primary-bg);
    cursor: pointer;
  }

  .panel-foot {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-3);
    margin-top: var(--space-5);
    padding-top: var(--space-3);
    border-top: var(--stroke-thin) solid var(--border-default);
  }

  .panel-foot .check {
    margin-top: 0;
  }

  @media (max-width: 1100px) {
    .lab-panel {
      position: static;
      max-height: none;
    }
  }
</style>
