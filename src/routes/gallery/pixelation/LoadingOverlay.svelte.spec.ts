import { cleanup, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it } from 'vitest';

import LoadingOverlay from './LoadingOverlay.svelte';

afterEach(() => cleanup());

const status = () => screen.getByRole('status', { hidden: true });

describe('LoadingOverlay.svelte', () => {
  it('shows the module preparation state and progress', () => {
    render(LoadingOverlay, { loadState: 'module', progress: 42 });

    expect(status()).toHaveAttribute('data-state', 'module');
    expect(status()).toHaveTextContent('Preparing engine... 42%');
    expect(status().querySelector('.progress-track')).toHaveAttribute('data-complete', 'false');
  });

  it('clamps progress above 100%', () => {
    render(LoadingOverlay, { loadState: 'module', progress: 120 });

    expect(status()).toHaveAttribute('data-state', 'module');
    expect(status()).toHaveTextContent('Preparing engine... 100%');
    expect(status().querySelector('.progress-track')).toHaveAttribute('data-complete', 'true');
  });

  it('shows the image processing state', () => {
    render(LoadingOverlay, { loadState: 'image' });

    expect(status()).toHaveAttribute('data-state', 'image');
    expect(status()).toHaveTextContent('Pixelating image...');
  });

  it('stays idle and empty without a state', () => {
    render(LoadingOverlay);

    expect(status()).toHaveAttribute('data-state', 'idle');
    expect(status()).toBeEmptyDOMElement();
  });
});
