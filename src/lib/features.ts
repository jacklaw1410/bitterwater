import type { RouteId } from '$app/types';
import type { Picture } from '@sveltejs/enhanced-img';

/**
 * Station data for the home gallery.
 *
 * The module discovers only `meta.ts` sidecars and generated thumbnails, so the home route never
 * imports experiment components, canvases, or their heavy dependencies. Callers get a deterministic
 * list in customary order: the explicit slug order below, then any unlisted station by descending
 * creation date.
 */

export interface FeatureMetadata {
  title: string;
  description: string;
  /** Creation date, `YYYY-MM-DD`. */
  createdAt: string;
  /** Last substantive edit date, `YYYY-MM-DD`, when known. */
  updatedAt?: string;
}

/**
 * Customary home-page station order, newest creation first.
 *
 * Reorder entries here to override the default order at discretion. A station missing from this
 * list sorts after every listed station, by descending `createdAt` (title breaks date ties), so add
 * new stations here when their place matters.
 */
const customarySlugOrder = [
  'copybook',
  'css-paint',
  'pixelation',
  'blob-morphing',
  'cover-flow',
  'pi-estimation',
  'brownian-motion',
] as const;

const customaryOrderBySlug = new Map<string, number>(
  customarySlugOrder.map((slug, index) => [slug, index]),
);

export interface Feature {
  slug: string;
  href: RouteId;
  metadata: FeatureMetadata & { thumbnail: Picture };
}

export type ThumbnailModules = Record<string, { default: Picture }>;

/**
 * Generated thumbnails, processed into responsive variants at build time.
 *
 * Widths come from the rendered slots (104px desktop, 80px mobile) at DPR 1-3; the generator's 320w
 * sources cover the largest candidate by downscaling only.
 */
const thumbnailModules: ThumbnailModules = import.meta.glob('./assets/thumbnails/*.jpeg', {
  eager: true,
  query: { enhanced: true, w: '80;104;160;208;312' },
});

const thumbnailsBySlug = (modules: ThumbnailModules): Map<string, Picture> =>
  new Map(
    Object.entries(modules).map(([path, module]) => [
      path
        .split('/')
        .at(-1)
        ?.replace(/\.jpeg$/, '') ?? path,
      module.default,
    ]),
  );

export interface FeatureModule {
  default?: unknown;
}

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

const isValidDate = (value: unknown): value is string =>
  typeof value === 'string' && DATE_PATTERN.test(value) && !Number.isNaN(Date.parse(value));

const isFeatureMetadata = (value: unknown): value is FeatureMetadata => {
  if (typeof value !== 'object' || value === null) return false;

  const metadata = value as Partial<FeatureMetadata>;
  return (
    typeof metadata.title === 'string' &&
    metadata.title.trim() !== '' &&
    typeof metadata.description === 'string' &&
    metadata.description.trim() !== '' &&
    isValidDate(metadata.createdAt) &&
    (metadata.updatedAt === undefined || isValidDate(metadata.updatedAt))
  );
};

/**
 * Build the station list from eagerly loaded metadata modules.
 *
 * Invalid sidecars and missing thumbnails are skipped together in one warning. Tests pass fixture
 * maps; the route uses the real globs through `loadFeatures`.
 */
export const collectFeatures = (
  modules: Record<string, FeatureModule>,
  thumbnails: ThumbnailModules = thumbnailModules,
): Feature[] => {
  const features: Feature[] = [];
  const skipped: string[] = [];
  const thumbnailsBySlugMap = thumbnailsBySlug(thumbnails);

  for (const [path, module] of Object.entries(modules)) {
    const slug = path.split('/').at(-2) ?? path;
    const thumbnail = thumbnailsBySlugMap.get(slug);

    if (!isFeatureMetadata(module.default) || !thumbnail) {
      skipped.push(slug);
      continue;
    }

    features.push({
      slug,
      href: `/gallery/${slug}` as RouteId,
      metadata: {
        title: module.default.title,
        description: module.default.description,
        createdAt: module.default.createdAt,
        ...(module.default.updatedAt ? { updatedAt: module.default.updatedAt } : {}),
        thumbnail,
      },
    });
  }

  if (skipped.length > 0) {
    console.warn(
      `Skipping gallery features with missing metadata or thumbnails: ${skipped.sort().join(', ')}`,
    );
  }

  return features.sort((a, b) => {
    const aOrder = customaryOrderBySlug.get(a.slug);
    const bOrder = customaryOrderBySlug.get(b.slug);

    if (aOrder !== undefined || bOrder !== undefined) {
      if (aOrder === undefined) return 1;
      if (bOrder === undefined) return -1;
      if (aOrder !== bOrder) return aOrder - bOrder;
    }

    return (
      b.metadata.createdAt.localeCompare(a.metadata.createdAt) ||
      a.metadata.title.localeCompare(b.metadata.title, 'en')
    );
  });
};

const metaModules = import.meta.glob('../routes/gallery/*/meta.ts', {
  eager: true,
}) as Record<string, FeatureModule>;

/** Load every gallery station without pulling experiment route code into the home bundle. */
export const loadFeatures = (): Feature[] => collectFeatures(metaModules);
