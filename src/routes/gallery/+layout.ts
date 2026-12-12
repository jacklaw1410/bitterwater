import { loadFeatures } from '#lib/features.ts';
import { canonicalUrl } from '#lib/sitemap.ts';

import type { LayoutLoad } from './$types';

/**
 * Station metadata for the layout's `<svelte:head>`: title, description, canonical, and share image
 * derived from the station's metadata sidecar. The `/gallery` index has no station segment (it
 * redirect-stubs home), so every field stays `undefined` there and the layout emits nothing. The
 * slug comes from the URL path because a layout's `RouteParams` type excludes child segments.
 */
export const load: LayoutLoad = ({ url }) => {
  const segments = url.pathname.split('/').filter(Boolean);
  const galleryIndex = segments.indexOf('gallery');
  const slug = galleryIndex >= 0 ? segments[galleryIndex + 1] : undefined;
  const feature = slug ? loadFeatures().find((candidate) => candidate.slug === slug) : undefined;
  const canonical = feature ? canonicalUrl(url) : undefined;

  return {
    title: feature ? `Bitter Water - ${feature.metadata.title}` : undefined,
    description: feature?.metadata.description,
    canonical,
    ogImage:
      feature && canonical
        ? new URL(feature.metadata.thumbnail.img.src, `${new URL(canonical).origin}/`).href
        : undefined,
  };
};
