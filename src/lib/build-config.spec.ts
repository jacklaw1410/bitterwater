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
      version: 'unknown',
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
      version: 'unknown',
    });
  });

  it('prefers BUILD_SHA over GITHUB_SHA and git HEAD for version', () => {
    expect(
      resolveBuildConfig(
        { BUILD_SHA: 'build-sha', GITHUB_SHA: 'github-sha' },
        BuildMode.Production,
        { sha: 'git-sha', dirty: false },
      ).version,
    ).toBe('build-sha');
  });

  it('falls back to GITHUB_SHA, then git HEAD, for version', () => {
    expect(
      resolveBuildConfig({ GITHUB_SHA: 'github-sha' }, BuildMode.Production, { sha: 'git-sha' })
        .version,
    ).toBe('github-sha');
    expect(resolveBuildConfig({}, BuildMode.Production, { sha: 'git-sha' }).version).toBe(
      'git-sha',
    );
  });

  it('trims version values and treats empty overrides as absent', () => {
    expect(
      resolveBuildConfig({ BUILD_SHA: '  ', GITHUB_SHA: ' github-sha ' }, BuildMode.Production)
        .version,
    ).toBe('github-sha');
    expect(resolveBuildConfig({ BUILD_SHA: ' build-sha ' }, BuildMode.Production).version).toBe(
      'build-sha',
    );
  });

  it('appends -dirty to version when the build tree is uncommitted', () => {
    expect(
      resolveBuildConfig({}, BuildMode.Production, { sha: 'git-sha', dirty: true }).version,
    ).toBe('git-sha-dirty');
    expect(
      resolveBuildConfig({ BUILD_SHA: 'build-sha' }, BuildMode.Production, { dirty: true }).version,
    ).toBe('build-sha-dirty');
    expect(
      resolveBuildConfig({ BUILD_SHA: 'build-sha' }, BuildMode.Production, { dirty: false })
        .version,
    ).toBe('build-sha');
  });

  it('falls back to unknown version when no SHA source is available', () => {
    expect(resolveBuildConfig({}, BuildMode.Production).version).toBe('unknown');
    expect(resolveBuildConfig({}, BuildMode.Production, {}).version).toBe('unknown');
    expect(resolveBuildConfig({}, BuildMode.Production, { sha: '  ' }).version).toBe('unknown');
  });
});
