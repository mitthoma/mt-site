import { renderToStaticMarkup } from 'react-dom/server';
import type { ReactElement } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { samplePosts } from '../../test/posts';

// Server components rendered to HTML in Node, with blog posts stubbed so the
// post pages can be tested while the real blog is still empty.

const state = vi.hoisted(() => ({ posts: [] as import('@/lib/blog').Post[] }));
vi.mock('@/lib/blog', async (importOriginal) => {
  const real = await importOriginal<typeof import('@/lib/blog')>();
  return {
    ...real,
    getAllPosts: () => state.posts,
    getPost: (slug: string) => state.posts.find((p) => p.slug === slug),
  };
});

import WorkIndex, { metadata as workMeta } from './work/page';
import ProjectPage, { generateMetadata as projectMeta, generateStaticParams as projectParams } from './work/[slug]/page';
import BlogIndex, { metadata as blogMeta } from './blog/page';
import BlogPost, { generateMetadata as postMeta, generateStaticParams as postParams } from './blog/[slug]/page';
import NowPage, { metadata as nowMeta } from './now/page';
import NotFound, { metadata as notFoundMeta } from './not-found';
import ComingSoon from './coming-soon/page';
import { projects } from '@/content/work';
import { getNow } from '@/lib/now';
import { SITE_IMAGE } from '@/lib/og';

const html = (el: ReactElement) => renderToStaticMarkup(el);
const params = (slug: string) => ({ params: Promise.resolve({ slug }) });
const isNotFound = (e: unknown) => typeof (e as { digest?: unknown })?.digest === 'string' && /404|NOT_FOUND/.test((e as { digest: string }).digest);

beforeEach(() => {
  state.posts = [];
});

describe('/work', () => {
  it('lists every project with its summary', () => {
    const out = html(WorkIndex());
    for (const p of projects) {
      expect(out).toContain(`href="/work/${p.slug}"`);
      expect(out).toContain(p.name);
    }
  });

  it('keeps the site share image in its own metadata', () => {
    expect(workMeta.openGraph?.images).toEqual([SITE_IMAGE]);
    expect(workMeta.twitter?.images).toEqual([SITE_IMAGE]);
    expect(workMeta.alternates?.canonical).toBe('/work');
  });
});

describe('/work/[slug]', () => {
  it('builds one page per project and no others', () => {
    expect(projectParams()).toEqual(projects.map((p) => ({ slug: p.slug })));
  });

  it.each(projects.map((p) => [p.slug, p] as const))('%s renders every section and its JSON-LD', async (slug, p) => {
    const out = html(await ProjectPage(params(slug)));
    expect(out).toContain(`<h1`);
    expect(out).toContain(p.name);
    for (const title of ['Why', 'How it works', 'What went wrong', 'Shipped so far', 'Run it yourself']) expect(out).toContain(`>${title}</h2>`);
    for (const f of p.figures) expect(out).toContain(f.label);
    expect(out).toContain(`href="${p.repo}"`);
    expect(out.includes('Open the live site')).toBe(p.live !== null);
    const ld = out.match(/<script type="application\/ld\+json">(.*?)<\/script>/)?.[1];
    expect(JSON.parse(ld!.replace(/&quot;/g, '"'))).toMatchObject({ '@type': 'SoftwareSourceCode', codeRepository: p.repo, dateModified: p.updated });
  });

  it('has metadata naming the project, and none for an unknown slug', async () => {
    const meta = await projectMeta(params('grounded'));
    expect(meta.title).toBe('Grounded');
    expect(meta.alternates?.canonical).toBe('/work/grounded');
    expect(await projectMeta(params('nope'))).toEqual({});
  });

  it('is a 404 for an unknown slug', async () => {
    await expect(ProjectPage(params('nope'))).rejects.toSatisfy(isNotFound);
  });
});

describe('/blog', () => {
  it('shows an empty state with no posts', () => {
    expect(html(BlogIndex())).toContain('nothing here yet');
  });

  it('lists posts newest first with their date, reading time and draft mark', () => {
    state.posts = [{ ...samplePosts[0], draft: true }, samplePosts[1]];
    const out = html(BlogIndex());
    expect(out.indexOf('/blog/newest')).toBeLessThan(out.indexOf('/blog/older'));
    expect(out).toContain('POST_002 · Nov 2, 2026 · 4 min · DRAFT');
    expect(out).toContain('POST_001 · Oct 24, 2026 · 1 min');
    expect(out).toContain('Agents &amp; &lt;Evals&gt;');
  });

  it('advertises RSS and keeps the share image', () => {
    expect(blogMeta.alternates?.types).toEqual({ 'application/rss+xml': 'https://mitchell-codes.com/blog/rss.xml' });
    expect(blogMeta.openGraph?.images).toEqual([SITE_IMAGE]);
  });
});

describe('/blog/[slug]', () => {
  it('builds one page per post', () => {
    state.posts = samplePosts;
    expect(postParams()).toEqual([{ slug: 'newest' }, { slug: 'older' }]);
  });

  it('renders the post body from MDX, with its tags and Article JSON-LD', async () => {
    state.posts = samplePosts;
    const out = html(await BlogPost(params('newest')));
    expect(out).toContain('<h2>Hi</h2>');
    expect(out).toContain('4 min read');
    expect(out).toContain('>agents</span>');
    expect(out).toContain('"@type":"Article"');
    expect(out).toContain('src/content/blog/newest.mdx');
  });

  it('leaves out the description and tags when a post has none', async () => {
    state.posts = samplePosts;
    const out = html(await BlogPost(params('older')));
    expect(out).toContain('1 min read');
    expect(out).not.toContain('class="tags"');
  });

  it('has article metadata, and none for an unknown slug', async () => {
    state.posts = samplePosts;
    const meta = await postMeta(params('newest'));
    expect(meta.title).toBe('Agents & <Evals>');
    expect(meta.openGraph).toMatchObject({ type: 'article', publishedTime: '2026-11-02', tags: ['agents', 'r&d'] });
    expect(await postMeta(params('nope'))).toEqual({});
  });

  it('is a 404 for an unknown slug', async () => {
    await expect(BlogPost(params('nope'))).rejects.toSatisfy(isNotFound);
  });
});

describe('/now', () => {
  it('renders the date it was updated and its body', async () => {
    const out = html(await NowPage());
    expect(out).toMatch(new RegExp(`datetime="${getNow().updated}"`, 'i'));
    expect(out).toContain('<strong>Building:</strong>');
    expect(nowMeta.openGraph?.images).toEqual([SITE_IMAGE]);
  });
});

describe('404 and coming soon', () => {
  it('404 says so and links to everything that exists, and is not indexed', () => {
    const out = html(NotFound());
    expect(out).toContain('>404</h1>');
    for (const href of ['/', '/work', '/now', 'https://github.com/mitthoma']) expect(out).toContain(`href="${href}"`);
    expect(notFoundMeta.robots).toEqual({ index: false, follow: false });
  });

  it('coming soon has its message and the two profile links', () => {
    const out = html(ComingSoon());
    expect(out).toContain('Coming soon.');
    expect(out).toContain('https://linkedin.com/in/mitchellthecoder');
  });
});
