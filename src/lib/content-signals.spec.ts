import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

const root = join(import.meta.dirname, '../..');
const robotsTxt = readFileSync(join(root, 'static/robots.txt'), 'utf8');
const robotsLines = robotsTxt.split('\n');
const headers = readFileSync(join(root, 'static/_headers'), 'utf8');
const headerLines = headers.split('\n');

/** Decided operator preference (#211): search and AI input allowed, training disallowed. */
const expectedSignal = 'ai-train=no, search=yes, ai-input=yes';

const signalIn = (lines: readonly string[]): string | undefined =>
  lines
    .map((line) => line.trim())
    .find((line) => line.startsWith('Content-Signal:'))
    ?.replace(/^Content-Signal:\s*/, '');

describe('Content Signals declaration', () => {
  it('robots.txt declares the decided signals inside the wildcard group', () => {
    expect(signalIn(robotsLines)).toBe(expectedSignal);

    const wildcard = robotsLines.indexOf('User-agent: *');
    const directive = robotsLines.findIndex((line) => line.startsWith('Content-Signal:'));
    expect(wildcard).toBeGreaterThanOrEqual(0);
    expect(directive).toBeGreaterThan(wildcard);
  });

  it('robots.txt carries the human-readable policy definitions', () => {
    expect(robotsTxt).toContain('# search: building a search index');
    expect(robotsTxt).toContain('# ai-input: inputting content into one or more AI models');
    expect(robotsTxt).toContain('# ai-train: training or fine-tuning AI models');
    expect(robotsTxt).toContain(
      '# ANY RESTRICTIONS EXPRESSED VIA CONTENT SIGNALS ARE EXPRESS RESERVATIONS OF RIGHTS UNDER ARTICLE 4',
    );
  });

  it('the global header rule declares the same signals as robots.txt', () => {
    expect(signalIn(headerLines)).toBe(expectedSignal);

    const globalRule = headerLines.indexOf('/*');
    const directive = headerLines.findIndex((line) => line.trim().startsWith('Content-Signal:'));
    const fontsRule = headerLines.indexOf('/fonts/*');
    expect(directive).toBeGreaterThan(globalRule);
    expect(directive).toBeLessThan(fontsRule);
  });
});
