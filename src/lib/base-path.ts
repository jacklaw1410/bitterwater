/** A SvelteKit base path: the root or a path with one leading slash. */
export type BasePath = `/${string}` | '';

/**
 * Resolve SvelteKit's base path from the explicit `BASE_PATH` override: empty or unset resolves to
 * the root; anything else is normalized to one leading slash and no trailing slash.
 */
export const resolveBasePath = (basePath: string | undefined): BasePath => {
  if (!basePath?.trim()) return '';

  const path = basePath.trim().replace(/^\/+|\/+$/g, '');
  return path ? (`/${path}` as BasePath) : '';
};
