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
