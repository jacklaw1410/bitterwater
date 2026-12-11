/** Build-time indexability injected by `vite.config.ts` for the active deploy target. */
export const indexable = __INDEXABLE__;

/**
 * Canonical origin injected by `vite.config.ts` from `SITE_ORIGIN`; `undefined` when the deploy
 * target supplies none (local and CI builds).
 */
export const origin: string | undefined = __ORIGIN__ || undefined;

/**
 * Build version marker (commit SHA, `-dirty` when the build tree was uncommitted) injected by
 * `vite.config.ts`.
 */
export const version = __VERSION__;
