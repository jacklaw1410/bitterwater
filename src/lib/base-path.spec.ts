import { describe, expect, it } from 'vitest';

import { resolveBasePath } from './base-path';

describe('resolveBasePath', () => {
  it('normalizes a BASE_PATH override to one leading slash and no trailing slash', () => {
    expect(resolveBasePath('/pr-1/', false)).toBe('/pr-1');
    expect(resolveBasePath('pr-1//', false)).toBe('/pr-1');
    expect(resolveBasePath('  /pr-1  ', false)).toBe('/pr-1');
    expect(resolveBasePath('//pr-1', false)).toBe('/pr-1');
  });

  it('treats the root override as explicit', () => {
    expect(resolveBasePath('/', false)).toBe('');
    expect(resolveBasePath('///', true)).toBe('');
  });

  it('falls back to the selected production default or the root', () => {
    expect(resolveBasePath(undefined, true)).toBe('/bitterwater');
    expect(resolveBasePath('', true)).toBe('/bitterwater');
    expect(resolveBasePath(undefined, false)).toBe('');
    expect(resolveBasePath(undefined, true, '')).toBe('');
    expect(resolveBasePath('', true, '')).toBe('');
  });
});
