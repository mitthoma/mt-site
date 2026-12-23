import { beforeEach, describe, expect, it, vi } from 'vitest';
import { samplePosts } from '../../test/posts';

const state = vi.hoisted(() => ({ posts: [] as import('@/lib/blog').Post[], comingSoon: false }));

vi.mock('@/lib/blog', async (importOriginal) => {
  const real = await importOriginal<typeof import('@/lib/blog')>();
  return { ...real, getAllPosts: () => state.posts };
});
vi.mock('@/lib/comingSoon', () => ({
  get COMING_SOON() {
    return state.comingSoon;
  },
}));

import sitemap from './sitemap';
import robots from './robots';
import { GET as rss } from './blog/rss.xml/route';
import { getNow } from '@/lib/now';
import { projects } from '@/content/work';

const SITE = 'https://mitchell-codes.com';

beforeEach(() => {
  state.posts = [];
  state.comingSoon = false;
});

describe('sitemap', () => {
  it('lists the home page, blog, now, work, booking, every project and every post', () => {
    state.posts = samplePosts;
    const urls = sitemap().map((e) => e.url);
    expect(urls).toEqual([
      SITE,
      `${SITE}/blog`,
      `${SITE}/now`,
      `${SITE}/work`,
      `${SITE}/book`,
      ...projects.map((p) => `${SITE}/work/${p.slug}`),
      `${SITE}/blog/newest`,
      `${SITE}/blog/older`,
    ]);
  });

  it('dates the blog by its newest post and each post by its own date', () => {
    state.posts = samplePosts;
    const map = Object.fromEntries(sitemap().map((e) => [e.url, e]));
    expect(map[`${SITE}/blog`].lastModified).toEqual(new Date('2026-11-02T00:00:00Z'));
    expect(map[`${SITE}/blog/older`].lastModified).toEqual(new Date('2026-10-24T00:00:00Z'));
    expect(map[`${SITE}/blog/older`].changeFrequency).toBe('monthly');
  });

  it('dates /now by its updated field and each project by its own date', () => {
    const map = Object.fromEntries(sitemap().map((e) => [e.url, e]));
    expect(map[`${SITE}/now`].lastModified).toEqual(new Date(`${getNow().updated}T00:00:00Z`));
    for (const p of projects) {
      expect(map[`${SITE}/work/${p.slug}`].lastModified).toEqual(new Date(`${p.updated}T00:00:00Z`));
    }
  });

  it('still dates the blog when there are no posts', () => {
    const blog = sitemap().find((e) => e.url === `${SITE}/blog`);
    expect(blog?.lastModified).toBeInstanceOf(Date);
    expect(Number.isNaN((blog?.lastModified as Date).getTime())).toBe(false);
  });

  it('gives every entry a priority between 0 and 1 and no duplicates', () => {
    state.posts = samplePosts;
    const entries = sitemap();
    expect(new Set(entries.map((e) => e.url)).size).toBe(entries.length);
    for (const e of entries) {
      expect(e.priority).toBeGreaterThan(0);
      expect(e.priority).toBeLessThanOrEqual(1);
    }
  });

  it('lists only the home page in coming-soon mode', () => {
    state.comingSoon = true;
    state.posts = samplePosts;
    expect(sitemap().map((e) => e.url)).toEqual([SITE]);
  });
});

describe('robots', () => {
  it('allows everything but the API and points at the sitemap', () => {
    expect(robots()).toEqual({
      rules: [{ userAgent: '*', allow: '/', disallow: ['/api/'] }],
      sitemap: `${SITE}/sitemap.xml`,
      host: SITE,
    });
  });
});

describe('RSS feed', () => {
  it('answers RSS with an hour of caching', () => {
    const res = rss();
    expect(res.headers.get('Content-Type')).toBe('application/rss+xml; charset=utf-8');
    expect(res.headers.get('Cache-Control')).toBe('public, max-age=3600, s-maxage=3600');
  });

  it('has one item per post, newest first, with escaped text', async () => {
    state.posts = samplePosts;
    const xml = await rss().text();
    expect(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>')).toBe(true);
    expect(xml.match(/<item>/g)).toHaveLength(2);
    expect(xml.indexOf('/blog/newest')).toBeLessThan(xml.indexOf('/blog/older'));
    expect(xml).toContain('<title>Agents &amp; &lt;Evals&gt;</title>');
    expect(xml).toContain('<description>What &quot;worked&quot; and what didn&apos;t.</description>');
    expect(xml).toContain('<category>r&amp;d</category>');
    expect(xml).toContain(`<guid isPermaLink="true">${SITE}/blog/newest</guid>`);
    expect(xml).toContain('<pubDate>Mon, 02 Nov 2026 00:00:00 GMT</pubDate>');
    expect(xml).toContain('<lastBuildDate>Mon, 02 Nov 2026 00:00:00 GMT</lastBuildDate>');
    expect(xml).toContain(`<atom:link href="${SITE}/blog/rss.xml" rel="self" type="application/rss+xml" />`);
  });

  it('is a valid empty channel when there are no posts, dated today', async () => {
    const xml = await rss().text();
    expect(xml).not.toContain('<item>');
    expect(xml).toContain('<title>Mitchell Thomas — Blog</title>');
    const today = new Date(new Date().toISOString().slice(0, 10) + 'T00:00:00Z').toUTCString();
    expect(xml).toContain(`<lastBuildDate>${today}</lastBuildDate>`);
  });
});
