import { cases } from './cases';
import { test } from './runner';

for (const visualCase of cases) {
  test(visualCase.name, async ({ runVisualCase }) => {
    await runVisualCase(visualCase);
  });
}
