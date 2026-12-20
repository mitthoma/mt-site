import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

// next/font is compiled by Next's own build; here each font is a class name.
vi.mock('next/font/google', () => ({ Inter: () => ({ variable: 'font-inter', className: 'inter' }) }));
vi.mock('next/font/local', () => ({
  default: (opts: { variable: string }) => ({ variable: opts.variable.replace('--', ''), className: 'local' }),
}));
vi.mock('next/navigation', () => ({ usePathname: () => '/' }));

import RootLayout, { metadata, viewport } from './layout';

describe('root layout', () => {
  const out = renderToStaticMarkup(
    <RootLayout>
      <main id="content">page</main>
    </RootLayout>
  );

  it('is English, with the font variables on <html>', () => {
    expect(out).toMatch(/^<html lang="en" class="font-inter font-mono font-display">/);
  });

  it('starts the body with a skip link to the content, then the header', () => {
    const body = out.slice(out.indexOf('<body'));
    expect(body.indexOf('href="#content"')).toBeLessThan(body.indexOf('site-header'));
    expect(body).toContain('Skip to content');
    expect(body).toContain('<main id="content">page</main>');
  });

  it('describes the person for search engines', () => {
    const ld = out.match(/<script type="application\/ld\+json">(.*?)<\/script>/)![1];
    expect(JSON.parse(ld)).toMatchObject({
      '@type': 'Person',
      name: 'Mitchell Thomas',
      url: 'https://mitchell-codes.com',
      jobTitle: 'Senior Full-Stack & AI Engineer',
    });
  });

  it('mounts the player only from the home page, not here', () => {
    expect(out).not.toContain('<audio');
  });

  it('sets the site metadata', () => {
    expect(metadata.metadataBase?.toString()).toBe('https://mitchell-codes.com/');
    expect(metadata.title).toEqual({ default: 'Mitchell Thomas — Senior Full-Stack & AI Engineer', template: '%s · Mitchell Thomas' });
    expect(metadata.robots).toMatchObject({ index: true, follow: true });
    expect(metadata.manifest).toBe('/images/site.webmanifest');
  });

  it('lets people zoom, and matches the dark theme', () => {
    expect(viewport).toMatchObject({ userScalable: true, maximumScale: 5, themeColor: '#050506', colorScheme: 'dark' });
  });
});
