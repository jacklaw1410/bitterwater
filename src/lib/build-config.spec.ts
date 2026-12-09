import { describe, expect, it } from 'vitest';

import {
  BuildMode,
  resolveBuildConfig,
  resolveBuildMode,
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
    expect(resolveIndexable('0')).toBe(false);
    expect(resolveIndexable(undefined)).toBe(false);
  });
});

describe('resolveBuildMode', () => {
  it('maps deploy signals to production', () => {
    expect(resolveBuildMode({ NODE_ENV: 'production' })).toBe(BuildMode.Production);
    expect(resolveBuildMode({ CI: '1' })).toBe(BuildMode.Production);
  });

  it('keeps local and test runs local', () => {
    expect(resolveBuildMode({})).toBe(BuildMode.Local);
    expect(resolveBuildMode({ CI: '1', NODE_ENV: 'test' })).toBe(BuildMode.Local);
  });
});

describe('resolveBuildConfig', () => {
  it('defaults to the Pages target', () => {
    expect(resolveBuildConfig({}, BuildMode.Production)).toEqual({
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
        BuildMode.Production,
      ),
    ).toEqual({
      base: '',
      origin: 'https://example.com',
      indexable: true,
    });
  });
});
