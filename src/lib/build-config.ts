import { resolveBasePath, type BasePath } from './base-path.ts';

interface BuildEnv {
  BASE_PATH?: string;
  SITE_ORIGIN?: string;
  SITE_INDEXABLE?: string;
}

export interface BuildConfig {
  base: BasePath;
  origin: string | undefined;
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

/** Resolve the per-target inputs: base path, canonical origin, and indexability. */
export const resolveBuildConfig = (env: BuildEnv, production: boolean): BuildConfig => ({
  base: resolveBasePath(env.BASE_PATH, production),
  origin: resolveOrigin(env.SITE_ORIGIN),
  indexable: resolveIndexable(env.SITE_INDEXABLE),
});
