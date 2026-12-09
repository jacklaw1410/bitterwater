import { resolveBasePath, type BasePath } from './base-path.ts';

interface BuildEnv {
  BASE_PATH?: string;
  SITE_ORIGIN?: string;
  SITE_INDEXABLE?: string;
}

/** Resolved per-target build inputs. */
export interface BuildConfig {
  /** SvelteKit base path for this target. */
  base: BasePath;
  /** Canonical origin for this target, or `undefined` for local and CI builds. */
  origin: string | undefined;
  /** Whether crawlers may index this target. */
  indexable: boolean;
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

/** Resolve the per-target inputs: base path, canonical origin, and indexability. */
export const resolveBuildConfig = (env: BuildEnv, mode: BuildMode): BuildConfig => ({
  base: resolveBasePath(env.BASE_PATH, mode === BuildMode.Production),
  origin: resolveOrigin(env.SITE_ORIGIN),
  indexable: resolveIndexable(env.SITE_INDEXABLE),
});
