import { NextRequest } from 'next/server';
import { afterEach, describe, expect, it, vi } from 'vitest';

const flag = vi.hoisted(() => ({ on: false }));
vi.mock('@/lib/comingSoon', () => ({
  get COMING_SOON() {
    return flag.on;
  },
}));

import { config, middleware } from './middleware';

const at = (path: string) => new NextRequest(new URL(path, 'https://mitchell-codes.com'));

afterEach(() => {
  flag.on = false;
});

describe('middleware with the site open', () => {
  it.each(['/', '/work', '/api/contact', '/blog/x'])('passes %s straight through', (path) => {
    const res = middleware(at(path));
    expect(res.headers.get('x-middleware-next')).toBe('1');
    expect(res.headers.get('x-middleware-rewrite')).toBeNull();
    expect(res.headers.get('location')).toBeNull();
  });
});

describe('middleware in coming-soon mode', () => {
  it('shows the coming-soon page at / without changing the address', () => {
    flag.on = true;
    const res = middleware(at('/'));
    expect(res.headers.get('x-middleware-rewrite')).toBe('https://mitchell-codes.com/coming-soon');
    expect(res.headers.get('location')).toBeNull();
  });

  it.each(['/api/contact', '/api/anything/else'])('closes %s with a bare 404', async (path) => {
    flag.on = true;
    const res = middleware(at(path));
    expect(res.status).toBe(404);
    expect(await res.text()).toBe('');
  });

  it.each(['/work', '/now', '/blog/a-post', '/work/pq-tracker?x=1'])('sends %s back to / with a temporary redirect', (path) => {
    flag.on = true;
    const res = middleware(at(path));
    expect(res.status).toBe(307);
    expect(res.headers.get('location')).toBe('https://mitchell-codes.com/');
  });

  it('does not treat /api without a trailing slash as the API', () => {
    flag.on = true;
    expect(middleware(at('/api')).status).toBe(307);
  });
});

describe('middleware matcher', () => {
  const [pattern] = config.matcher;
  // Next anchors the matcher to the whole path.
  const matches = (path: string) => new RegExp(`^${pattern}$`).test(path);

  it.each(['/', '/work', '/work/pq-tracker', '/now', '/blog', '/api/contact', '/anything'])('runs on %s', (path) => {
    expect(matches(path)).toBe(true);
  });

  it.each([
    '/_next/static/chunk.js',
    '/images/icon.svg',
    '/favicon.ico',
    '/robots.txt',
    '/sitemap.xml',
    '/opengraph-image',
    '/coming-soon',
  ])('skips %s', (path) => {
    expect(matches(path)).toBe(false);
  });
});
