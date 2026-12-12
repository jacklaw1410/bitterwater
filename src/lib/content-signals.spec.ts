import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

const root = join(import.meta.dirname, '../..');
const robotsTxt = readFileSync(join(root, 'static/robots.txt'), 'utf8');
const headers = readFileSync(join(root, 'static/_headers'), 'utf8');

/** Decided operator preference (#211): search and AI input allowed, training disallowed. */
const expectedSignal = 'ai-train=no, search=yes, ai-input=yes';

const signalIn = (text: string): string | undefined =>
  text
    .split('\n')
    .map((line) => line.trim())
    .find((line) => line.startsWith('Content-Signal:'))
    ?.replace(/^Content-Signal:\s*/, '');

describe('Content Signals declaration', () => {
  it('robots.txt declares the decided signals inside the wildcard group', () => {
    expect(signalIn(robotsTxt)).toBe(expectedSignal);

    const lines = robotsTxt.split('\n');
    const wildcard = lines.indexOf('User-agent: *');
    const directive = lines.findIndex((line) => line.startsWith('Content-Signal:'));
    expect(wildcard).toBeGreaterThanOrEqual(0);
    expect(directive).toBeGreaterThan(wildcard);
  });

  it('robots.txt carries the human-readable policy definitions', () => {
    expect(robotsTxt).toContain('# search: building a search index');
    expect(robotsTxt).toContain('# ai-input: inputting content into one or more AI models');
    expect(robotsTxt).toContain('# ai-train: training or fine-tuning AI models');
  });

  it('the global header rule declares the same signals as robots.txt', () => {
    expect(signalIn(headers)).toBe(expectedSignal);

    const lines = headers.split('\n');
    const globalRule = lines.indexOf('/*');
    const directive = lines.findIndex((line) => line.trim().startsWith('Content-Signal:'));
    const fontsRule = lines.indexOf('/fonts/*');
    expect(directive).toBeGreaterThan(globalRule);
    expect(directive).toBeLessThan(fontsRule);
  });
});
