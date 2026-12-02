import { asset } from '$app/paths';
import type { AssetPath, RouteId } from '$app/types';

/**
 * Station data for the home gallery.
 *
 * The module discovers only `meta.ts` sidecars, so the home route never imports experiment
 * components, canvases, or their heavy dependencies. Callers get a deterministic, title-sorted
 * list.
 */

export interface FeatureMetadata {
  title: string;
  description: string;
}

export interface Feature {
  slug: string;
  href: RouteId;
  metadata: FeatureMetadata & { thumbnail: string };
}

export interface FeatureModule {
  default?: unknown;
}

const isFeatureMetadata = (value: unknown): value is FeatureMetadata => {
  if (typeof value !== 'object' || value === null) return false;

  const metadata = value as Partial<FeatureMetadata>;
  return (
    typeof metadata.title === 'string' &&
    metadata.title.trim() !== '' &&
    typeof metadata.description === 'string' &&
    metadata.description.trim() !== ''
  );
};

/**
 * Build the station list from eagerly loaded metadata modules.
 *
 * Invalid sidecars are skipped together in one warning. Tests pass a fixture map; the route uses
 * the real `meta.ts` glob through `loadFeatures`.
 */
export const collectFeatures = (modules: Record<string, FeatureModule>): Feature[] => {
  const features: Feature[] = [];
  const skipped: string[] = [];

  for (const [path, module] of Object.entries(modules)) {
    const slug = path.split('/').at(-2) ?? path;

    if (!isFeatureMetadata(module.default)) {
      skipped.push(slug);
      continue;
    }

    features.push({
      slug,
      href: `/gallery/${slug}` as RouteId,
      metadata: {
        title: module.default.title,
        description: module.default.description,
        thumbnail: asset(`thumbnails/${slug}.jpeg` as AssetPath),
      },
    });
  }

  if (skipped.length > 0) {
    console.warn(`Skipping gallery features with missing metadata: ${skipped.sort().join(', ')}`);
  }

  return features.sort((a, b) => a.metadata.title.localeCompare(b.metadata.title, 'en'));
};

const metaModules = import.meta.glob('../routes/gallery/*/meta.ts', {
  eager: true,
}) as Record<string, FeatureModule>;

/** Load every gallery station without pulling experiment route code into the home bundle. */
export const loadFeatures = (): Feature[] => collectFeatures(metaModules);
