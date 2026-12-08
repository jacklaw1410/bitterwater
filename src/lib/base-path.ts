/** A SvelteKit base path: the root or a path with one leading slash. */
export type BasePath = `/${string}` | '';

const PRODUCTION_BASE = '/bitterwater';

/**
 * Resolve SvelteKit's base path. `BASE_PATH` overrides the production default; the result always
 * has one leading slash and no trailing slash. Empty or unset falls back to `productionBase` during
 * a production build and to the root otherwise.
 */
export const resolveBasePath = (
  basePath: string | undefined,
  production: boolean,
  productionBase: BasePath = PRODUCTION_BASE,
): BasePath => {
  if (!basePath?.trim()) return production ? productionBase : '';

  const path = basePath.trim().replace(/^\/+|\/+$/g, '');
  return path ? (`/${path}` as BasePath) : '';
};
