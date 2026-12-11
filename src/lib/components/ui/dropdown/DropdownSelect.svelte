<script lang="ts">
  import { DropdownMenu } from 'bits-ui';

  import './DropdownSelect.css';

  /** One selectable option in a `DropdownSelect`. */
  export interface DropdownOption {
    value: string;
    label: string;
  }

  export interface DropdownSelectProps {
    options: readonly DropdownOption[];
    /** Value of the currently selected option. */
    value: string;
    ariaLabel?: string;
    onchange?: (value: string) => void;
  }

  let { options, value, ariaLabel = 'Select', onchange }: DropdownSelectProps = $props();

  let open = $state(false);
  const selected = $derived(options.find((option) => option.value === value) ?? options[0]);
</script>

{#if selected}
  <DropdownMenu.Root bind:open>
    <DropdownMenu.Trigger class="ui-dropdown-select__trigger" aria-label={ariaLabel}>
      <span>{selected.label}</span>
      <svg
        class="ui-dropdown-select__chevron"
        class:ui-dropdown-select__chevron--open={open}
        viewBox="0 0 24 24"
        width="14"
        height="14"
        aria-hidden="true"
      >
        <path
          d="M5 9l7 7 7-7"
          fill="none"
          stroke="currentColor"
          stroke-width="2.4"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>
    </DropdownMenu.Trigger>
    <DropdownMenu.Portal>
      <DropdownMenu.Content
        class="ui-dropdown-select__content"
        side="bottom"
        align="end"
        sideOffset={8}
      >
        {#each options as option (option.value)}
          <DropdownMenu.Item
            class="ui-dropdown-select__item"
            onSelect={() => onchange?.(option.value)}
          >
            <span>{option.label}</span>
            {#if option.value === selected.value}
              <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">
                <path
                  d="M4 12.5l5 5L20 6.5"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2.4"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                />
              </svg>
            {/if}
          </DropdownMenu.Item>
        {/each}
      </DropdownMenu.Content>
    </DropdownMenu.Portal>
  </DropdownMenu.Root>
{/if}
