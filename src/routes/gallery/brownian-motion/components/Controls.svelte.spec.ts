import { cleanup, render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import Controls from './Controls.svelte';

afterEach(() => cleanup());
describe('Controls.svelte', () => {
  it('renders controls with default values', () => {
    render(Controls, {
      particleCount: 100,
      speed: 2,
      playing: true,
      width: 800,
      height: 600,
      onreset: () => {},
    });
    expect(screen.getByRole('button', { name: 'Pause' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Reset' })).toBeInTheDocument();
    expect(screen.getByLabelText(/Number of particles/)).toHaveValue('100');
    expect(screen.getByLabelText(/Particle speed/)).toHaveValue('2');
    expect(screen.getByLabelText(/Canvas width/)).toHaveValue('800');
    expect(screen.getByLabelText(/Canvas height/)).toHaveValue('600');
  });

  it('fires the reset event when the reset button is clicked', async () => {
    const onResetMock = vi.fn();
    render(Controls, {
      particleCount: 100,
      speed: 2,
      playing: true,
      width: 800,
      height: 600,
      onreset: onResetMock,
    });
    await userEvent.click(screen.getByRole('button', { name: 'Reset' }));
    expect(onResetMock).toHaveBeenCalled();
  });
});
