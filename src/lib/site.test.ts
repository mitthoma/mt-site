import { describe, expect, it } from 'vitest';
import { GITHUB_URL, LINKEDIN_URL, MEDIUM_URL, SITE_URL, SOURCE_URL, sourceFile } from './site';

describe('site addresses', () => {
  it('points at the live domain and the owner profiles', () => {
    expect(SITE_URL).toBe('https://mitchell-codes.com');
    expect(GITHUB_URL).toBe('https://github.com/mitthoma');
    expect(LINKEDIN_URL).toBe('https://linkedin.com/in/mitchellthecoder');
    expect(MEDIUM_URL).toBe('https://mitchellthecoder.medium.com');
  });

  it('has no trailing slash on the domain, so paths can be appended', () => {
    expect(SITE_URL.endsWith('/')).toBe(false);
  });

  it('links to this repo and to files on its main branch', () => {
    expect(SOURCE_URL).toBe('https://github.com/mitthoma/mt-site');
    expect(sourceFile('src/content/now.mdx')).toBe('https://github.com/mitthoma/mt-site/blob/main/src/content/now.mdx');
  });
});
