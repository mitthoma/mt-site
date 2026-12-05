/**
 * One switch for the whole site.
 *
 * true:  every page shows the coming-soon screen. Nothing else is reachable.
 * false: the site behaves as it did before.
 *
 * Read by src/middleware.ts, src/app/sitemap.ts and the header in
 * src/app/components/Logo.tsx. No page content is deleted while this is on.
 */
export const COMING_SOON = false;
