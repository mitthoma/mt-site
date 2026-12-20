import type { Metadata } from 'next';
import { SITE_URL } from './site';

/**
 * The site-wide share image (src/app/opengraph-image.tsx), for pages that set
 * their own `openGraph` or `twitter` metadata. Next replaces those keys whole
 * rather than merging them with the root layout's, so a page that sets them
 * loses the root image unless it names it again (issue #31).
 */
export const SITE_IMAGE = {
  url: '/opengraph-image',
  width: 1200,
  height: 630,
  alt: 'Mitchell Thomas — Senior Full-Stack & AI Engineer',
};

/**
 * Metadata for a top-level section page (/work, /now, /blog): its canonical
 * path, and share cards that carry SITE_IMAGE so the rule above cannot be
 * forgotten. `shareTitle` is what link previews show.
 */
export function sectionMetadata({
  path,
  title,
  shareTitle,
  description,
}: {
  path: string;
  title: string;
  shareTitle: string;
  description: string;
}): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { type: 'website', url: `${SITE_URL}${path}`, title: shareTitle, description, images: [SITE_IMAGE] },
    twitter: { card: 'summary_large_image', title: shareTitle, description, images: [SITE_IMAGE] },
  };
}
