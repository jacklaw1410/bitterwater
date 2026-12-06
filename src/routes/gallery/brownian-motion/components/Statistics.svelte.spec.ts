import { cleanup, render, screen, within } from '@testing-library/svelte';
import { afterEach, describe, expect, it } from 'vitest';

import type { Particle } from '../utils';
import Statistics from './Statistics.svelte';

afterEach(() => cleanup());
describe('Statistics.svelte', () => {
  it('renders Statistics', () => {
    const particles: Particle[] = [
      { x: 10, y: 10, vx: 1, vy: 1, size: 2, color: '#000' },
      { x: 20, y: 20, vx: 2, vy: 2, size: 4, color: '#fff' },
      { x: 30, y: 30, vx: 3, vy: 3, size: 6, color: '#ccc' },
    ];
    render(Statistics, { particles });

    const statsTable = screen.getByRole('table', {
      name: 'Particle statistics',
    });
    expect(statsTable).toBeInTheDocument();
    expect(statsTable).toBeVisible();

    const headers = within(statsTable)
      .getAllByRole('columnheader')
      .map((cell) => cell.textContent);
    expect(headers).toEqual(['Position', 'Velocity', 'x̄', 'ȳ', 'v̄x', 'v̄y', 'v̄']);

    const cells = within(statsTable).getAllByRole('cell');
    expect(cells).toHaveLength(5);
    const values = cells.map((cell) => cell.textContent);
    expect(values).toEqual(['20.0000', '20.0000', '2.0000', '2.0000', '2.8284']);
  });
});
