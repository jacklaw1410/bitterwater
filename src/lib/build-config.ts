import { resolveBasePath, type BasePath } from './base-path.ts';

interface BuildEnv {
  BASE_PATH?: string;
  SITE_ORIGIN?: string;
  BUILD_SHA?: string;
  GITHUB_SHA?: string;
}

/** Git state of the build tree, collected on the Node side and passed to `resolveBuildConfig`. */
export interface GitBuildInfo {
  /** Full commit SHA of the local repository HEAD, when git is available. */
  sha?: string;
  /** Whether the build tree has uncommitted changes. */
  dirty?: boolean;
}

/** Resolved build inputs. */
export interface BuildConfig {
  /** SvelteKit base path: the root unless `BASE_PATH` overrides it. */
  base: BasePath;
  /** Canonical origin, or `undefined` when the build supplies none. */
  origin: string | undefined;
  /**
   * Build version marker embedded in served pages: the deployed commit SHA, `-dirty` when
   * uncommitted.
   */
  version: string;
}

/** Normalize a deployment origin to no trailing slash. Empty or unset means no origin. */
export const resolveOrigin = (origin: string | undefined): string | undefined => {
  const value = origin?.trim().replace(/\/+$/, '');
  return value || undefined;
};

/** Pages stays non-indexable unless the target explicitly opts in with the literal string `true`. */
export const resolveIndexable = (indexable: string | undefined): boolean =>
  indexable?.trim() === 'true';

/** Build modes available to input resolution. Preview and test can join when needed. */
export enum BuildMode {
  Production = 'production',
  Local = 'local',
}

/** Resolve the current build mode from the environment. */
export const resolveBuildMode = (env: { NODE_ENV?: string; CI?: string }): BuildMode =>
  env.NODE_ENV === 'production' || (env.NODE_ENV === undefined && Boolean(env.CI))
    ? BuildMode.Production
    : BuildMode.Local;

/**
 * Resolve the build version marker embedded in served pages: the commit SHA being deployed.
 * Resolution order: explicit `BUILD_SHA` override, then `GITHUB_SHA` (set in CI), then the local
 * git HEAD passed in by the caller. Appends `-dirty` when the build tree has uncommitted changes.
 * Falls back to `unknown` when no SHA source is available.
 */
const resolveVersion = (
  env: Pick<BuildEnv, 'BUILD_SHA' | 'GITHUB_SHA'>,
  git?: GitBuildInfo,
): string => {
  const base = env.BUILD_SHA?.trim() || env.GITHUB_SHA?.trim() || git?.sha?.trim() || 'unknown';
  return git?.dirty ? `${base}-dirty` : base;
};

/** Resolve the build inputs: base path, canonical origin, and version. */
export const resolveBuildConfig = (env: BuildEnv, git?: GitBuildInfo): BuildConfig => ({
  base: resolveBasePath(env.BASE_PATH),
  origin: resolveOrigin(env.SITE_ORIGIN),
  version: resolveVersion(env, git),
});
