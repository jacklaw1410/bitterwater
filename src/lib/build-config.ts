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

/** Pages stays non-indexable unless the target explicitly opts in. */
export const resolveIndexable = (indexable: string | undefined): boolean =>
  indexable?.trim() === 'true';

/** True for a deploy build, whether signalled through `NODE_ENV` or a bare CI run. */
export const isProductionBuild = (env: { NODE_ENV?: string; CI?: string }): boolean =>
  env.NODE_ENV === 'production' || (env.NODE_ENV === undefined && Boolean(env.CI));

/** Resolve the per-target inputs: base path, canonical origin, and indexability. */
export const resolveBuildConfig = (env: BuildEnv, production: boolean): BuildConfig => ({
  base: resolveBasePath(env.BASE_PATH, production),
  origin: resolveOrigin(env.SITE_ORIGIN),
  indexable: resolveIndexable(env.SITE_INDEXABLE),
});
