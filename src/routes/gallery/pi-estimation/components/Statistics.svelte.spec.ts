import { render, within } from '@testing-library/svelte';
import { describe, expect, it } from 'vitest';

import Statistics from './Statistics.svelte';

describe('Statistics.svelte', () => {
  it('renders placeholders before the first dart', () => {
    const { container } = render(Statistics, {
      props: {
        totalDarts: 0,
        dartsInsideCircle: 0,
      },
    });
    const view = within(container);

    expect(view.getByTestId('darts-fraction')).toHaveTextContent('0 / 0');
    expect(view.getByTestId('darts-share')).toHaveTextContent('—');
    expect(view.getByTestId('pi-estimate')).toHaveTextContent('—');
    expect(view.getByText('No darts thrown yet.')).toBeInTheDocument();
  });

  it('calculates and displays pi estimation', () => {
    const { container } = render(Statistics, {
      props: {
        totalDarts: 1000,
        dartsInsideCircle: 785,
      },
    });
    const view = within(container);

    expect(view.getByTestId('darts-fraction')).toHaveTextContent('785 / 1000');
    expect(view.getByTestId('darts-share')).toHaveTextContent('78.5000%');
    expect(view.getByTestId('pi-estimate')).toHaveTextContent('3.140000');
    expect(view.queryByText('No darts thrown yet.')).not.toBeInTheDocument();
  });
});
