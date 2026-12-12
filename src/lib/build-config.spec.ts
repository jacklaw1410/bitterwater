import { describe, expect, it } from 'vitest';

import { resolveBuildConfig, resolveOrigin } from './build-config';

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

describe('resolveBuildConfig', () => {
  it('defaults to the root with no origin', () => {
    expect(resolveBuildConfig({})).toEqual({
      base: '',
      origin: undefined,
      version: 'unknown',
    });
  });

  it('resolves an explicit root base and origin', () => {
    expect(
      resolveBuildConfig({
        BASE_PATH: '/',
        SITE_ORIGIN: 'https://example.com/',
      }),
    ).toEqual({
      base: '',
      origin: 'https://example.com',
      version: 'unknown',
    });
  });

  it('normalizes a BASE_PATH override', () => {
    expect(resolveBuildConfig({ BASE_PATH: '/pr-999/' }).base).toBe('/pr-999');
  });

  it('prefers BUILD_SHA over GITHUB_SHA and git HEAD for version', () => {
    expect(
      resolveBuildConfig(
        { BUILD_SHA: 'build-sha', GITHUB_SHA: 'github-sha' },
        { sha: 'git-sha', dirty: false },
      ).version,
    ).toBe('build-sha');
  });

  it('falls back to GITHUB_SHA, then git HEAD, for version', () => {
    expect(resolveBuildConfig({ GITHUB_SHA: 'github-sha' }, { sha: 'git-sha' }).version).toBe(
      'github-sha',
    );
    expect(resolveBuildConfig({}, { sha: 'git-sha' }).version).toBe('git-sha');
  });

  it('trims version values and treats empty overrides as absent', () => {
    expect(resolveBuildConfig({ BUILD_SHA: '  ', GITHUB_SHA: ' github-sha ' }).version).toBe(
      'github-sha',
    );
    expect(resolveBuildConfig({ BUILD_SHA: ' build-sha ' }).version).toBe('build-sha');
  });

  it('appends -dirty to version when the build tree is uncommitted', () => {
    expect(resolveBuildConfig({}, { sha: 'git-sha', dirty: true }).version).toBe('git-sha-dirty');
    expect(resolveBuildConfig({ BUILD_SHA: 'build-sha' }, { dirty: true }).version).toBe(
      'build-sha-dirty',
    );
    expect(resolveBuildConfig({ BUILD_SHA: 'build-sha' }, { dirty: false }).version).toBe(
      'build-sha',
    );
  });

  it('falls back to unknown version when no SHA source is available', () => {
    expect(resolveBuildConfig({}).version).toBe('unknown');
    expect(resolveBuildConfig({}, {}).version).toBe('unknown');
    expect(resolveBuildConfig({}, { sha: '  ' }).version).toBe('unknown');
  });
});
