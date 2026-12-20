/**
 * Addresses the whole site links to. Pages, metadata, the sitemap, RSS and
 * JSON-LD all read them from here, so a change is one edit.
 */
export const SITE_URL = 'https://mitchell-codes.com';
export const GITHUB_URL = 'https://github.com/mitthoma';
export const LINKEDIN_URL = 'https://linkedin.com/in/mitchellthecoder';
export const MEDIUM_URL = 'https://mitchellthecoder.medium.com';
/** This repo. */
export const SOURCE_URL = `${GITHUB_URL}/mt-site`;

/** Link to a file in this repo on GitHub, e.g. `sourceFile('src/content/now.mdx')`. */
export function sourceFile(path: string): string {
  return `${SOURCE_URL}/blob/main/${path}`;
}
