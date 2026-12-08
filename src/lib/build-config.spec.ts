import { describe, expect, it } from 'vitest';

import {
  isProductionBuild,
  resolveBuildConfig,
  resolveIndexable,
  resolveOrigin,
} from './build-config';

describe('resolveOrigin', () => {
  it('trims and removes trailing slashes', () => {
    expect(resolveOrigin(' https://example.com/ ')).toBe('https://example.com');
    expect(resolveOrigin('https://example.com///')).toBe('https://example.com');
  });

  it('treats empty and unset origins as absent', () => {
    expect(resolveOrigin(undefined)).toBeUndefined();
    expect(resolveOrigin('')).toBeUndefined();
    expect(resolveOrigin('  /  ')).toBeUndefined();
  });
});

describe('resolveIndexable', () => {
  it('enables indexing only for an explicit true flag', () => {
    expect(resolveIndexable('true')).toBe(true);
    expect(resolveIndexable(' true ')).toBe(true);
    expect(resolveIndexable('false')).toBe(false);
    expect(resolveIndexable(undefined)).toBe(false);
  });
});

describe('isProductionBuild', () => {
  it('accepts the Node environment or a bare CI run', () => {
    expect(isProductionBuild({ NODE_ENV: 'production' })).toBe(true);
    expect(isProductionBuild({ CI: '1' })).toBe(true);
    expect(isProductionBuild({})).toBe(false);
    expect(isProductionBuild({ CI: '1', NODE_ENV: 'test' })).toBe(false);
  });
});

describe('resolveBuildConfig', () => {
  it('defaults to the Pages target', () => {
    expect(resolveBuildConfig({}, true)).toEqual({
      base: '/bitterwater',
      origin: undefined,
      indexable: false,
    });
  });

  it('resolves the root self-hosted target', () => {
    expect(
      resolveBuildConfig(
        {
          BASE_PATH: '/',
          SITE_ORIGIN: 'https://example.com/',
          SITE_INDEXABLE: 'true',
        },
        true,
      ),
    ).toEqual({
      base: '',
      origin: 'https://example.com',
      indexable: true,
    });
  });
});
