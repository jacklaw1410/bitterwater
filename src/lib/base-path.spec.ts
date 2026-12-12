import { describe, expect, it } from 'vitest';

import { resolveBasePath } from './base-path';

describe('resolveBasePath', () => {
  it('normalizes a BASE_PATH override to one leading slash and no trailing slash', () => {
    expect(resolveBasePath('/pr-1/')).toBe('/pr-1');
    expect(resolveBasePath('pr-1//')).toBe('/pr-1');
    expect(resolveBasePath('  /pr-1  ')).toBe('/pr-1');
    expect(resolveBasePath('//pr-1')).toBe('/pr-1');
  });

  it('treats the root override as explicit', () => {
    expect(resolveBasePath('/')).toBe('');
    expect(resolveBasePath('///')).toBe('');
  });

  it('defaults unset or empty BASE_PATH to the root', () => {
    expect(resolveBasePath(undefined)).toBe('');
    expect(resolveBasePath('')).toBe('');
    expect(resolveBasePath('   ')).toBe('');
  });
});
