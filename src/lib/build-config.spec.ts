import { describe, expect, it } from 'vitest';

import {
  BuildMode,
  resolveBuildConfig,
  resolveBuildMode,
  resolveBuildVersion,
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

describe('resolveBuildVersion', () => {
  it('prefers BUILD_SHA over GITHUB_SHA and git HEAD', () => {
    expect(
      resolveBuildVersion(
        { BUILD_SHA: 'build-sha', GITHUB_SHA: 'github-sha' },
        { sha: 'git-sha', dirty: false },
      ),
    ).toBe('build-sha');
  });

  it('falls back to GITHUB_SHA, then git HEAD', () => {
    expect(resolveBuildVersion({ GITHUB_SHA: 'github-sha' }, { sha: 'git-sha' })).toBe(
      'github-sha',
    );
    expect(resolveBuildVersion({}, { sha: 'git-sha' })).toBe('git-sha');
  });

  it('trims values and treats empty overrides as absent', () => {
    expect(resolveBuildVersion({ BUILD_SHA: '  ', GITHUB_SHA: ' github-sha ' })).toBe('github-sha');
    expect(resolveBuildVersion({ BUILD_SHA: ' build-sha ' })).toBe('build-sha');
  });

  it('appends -dirty when the build tree is uncommitted', () => {
    expect(resolveBuildVersion({}, { sha: 'git-sha', dirty: true })).toBe('git-sha-dirty');
    expect(resolveBuildVersion({ BUILD_SHA: 'build-sha' }, { dirty: true })).toBe(
      'build-sha-dirty',
    );
    expect(resolveBuildVersion({ BUILD_SHA: 'build-sha' }, { dirty: false })).toBe('build-sha');
  });

  it('falls back to unknown when no SHA source is available', () => {
    expect(resolveBuildVersion({})).toBe('unknown');
    expect(resolveBuildVersion({}, {})).toBe('unknown');
    expect(resolveBuildVersion({}, { sha: '  ' })).toBe('unknown');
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
