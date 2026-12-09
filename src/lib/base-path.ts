/** A SvelteKit base path: the root or a path with one leading slash. */
export type BasePath = `/${string}` | '';

/** @deprecated Keep the Pages base only while GitHub Pages is a deploy target. */
const PRODUCTION_BASE = '/bitterwater';

/**
 * Resolve SvelteKit's base path. `BASE_PATH` overrides the production default; the result always
 * has one leading slash and no trailing slash. Empty or unset falls back to `productionBase` during
 * a production build and to the root otherwise. After the Pages target is retired, pass the root as
 * the production default: `BASE_PATH` is then the only input, and empty or unset resolves to `/`.
 */
export const resolveBasePath = (
  basePath: string | undefined,
  /** @deprecated `BASE_PATH` becomes the only base input after the Pages migration. */
  production: boolean,
  /** @deprecated The post-migration fallback is always the root. */
  productionBase: BasePath = PRODUCTION_BASE,
): BasePath => {
  if (!basePath?.trim()) return production ? productionBase : '';

  const path = basePath.trim().replace(/^\/+|\/+$/g, '');
  return path ? (`/${path}` as BasePath) : '';
};
