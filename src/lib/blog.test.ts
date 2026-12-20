import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { makeSite, post } from '../../test/fixtures';

type Blog = typeof import('./blog');

let remove: (() => void) | undefined;

async function loadWith(files: Record<string, string>, nodeEnv = 'test'): Promise<Blog> {
  const site = makeSite(files);
  remove = site.remove;
  vi.spyOn(process, 'cwd').mockReturnValue(site.root);
  vi.stubEnv('NODE_ENV', nodeEnv);
  vi.resetModules();
  return import('./blog');
}

beforeEach(() => {
  remove = undefined;
});

afterEach(() => {
  remove?.();
});

const B = 'src/content/blog';

describe('getAllPosts', () => {
  it('returns nothing when the blog folder does not exist', async () => {
    const blog = await loadWith({ 'src/content/now.mdx': '' });
    expect(blog.getAllPosts()).toEqual([]);
  });

  it('returns nothing when the folder holds no .mdx files', async () => {
    const blog = await loadWith({ [`${B}/README.md`]: '# notes' });
    expect(blog.getAllPosts()).toEqual([]);
  });

  it('reads frontmatter and body, trims text fields and slugs from the file name', async () => {
    const blog = await loadWith({
      [`${B}/hello-world.mdx`]: post(
        { title: '  Hello  ', description: '  Short.  ', date: '2026-10-24', tags: ['ai', 3] },
        'Body text.'
      ),
    });
    const [p] = blog.getAllPosts();
    expect(p).toMatchObject({
      slug: 'hello-world',
      title: 'Hello',
      description: 'Short.',
      date: '2026-10-24',
      tags: ['ai', '3'],
      draft: false,
      readingMinutes: 1,
    });
    expect(p.content.trim()).toBe('Body text.');
  });

  it('defaults description to empty and tags to none', async () => {
    const blog = await loadWith({ [`${B}/a.mdx`]: post({ title: 'A', date: '2026-01-01', tags: 'not-a-list' }) });
    expect(blog.getAllPosts()[0]).toMatchObject({ description: '', tags: [] });
  });

  it('works out reading time at 220 words a minute, never under one minute', async () => {
    const words = (n: number) => Array.from({ length: n }, (_, i) => `w${i}`).join(' ');
    const blog = await loadWith({
      [`${B}/short.mdx`]: post({ title: 'S', date: '2026-01-01' }, ''),
      [`${B}/long.mdx`]: post({ title: 'L', date: '2026-01-02' }, words(1100)),
      [`${B}/mid.mdx`]: post({ title: 'M', date: '2026-01-03' }, words(330)),
    });
    const byslug = Object.fromEntries(blog.getAllPosts().map((p) => [p.slug, p.readingMinutes]));
    expect(byslug).toEqual({ short: 1, long: 5, mid: 2 });
  });

  it('sorts newest first', async () => {
    const blog = await loadWith({
      [`${B}/old.mdx`]: post({ title: 'Old', date: '2025-05-01' }),
      [`${B}/new.mdx`]: post({ title: 'New', date: '2026-12-01' }),
      [`${B}/mid.mdx`]: post({ title: 'Mid', date: '2026-02-01' }),
      [`${B}/same.mdx`]: post({ title: 'Same', date: '2026-02-01' }),
    });
    expect(blog.getAllPosts().map((p) => p.date)).toEqual(['2026-12-01', '2026-02-01', '2026-02-01', '2025-05-01']);
  });

  it('includes drafts outside production and leaves them out in production', async () => {
    const files = {
      [`${B}/live.mdx`]: post({ title: 'Live', date: '2026-01-01' }),
      [`${B}/wip.mdx`]: post({ title: 'WIP', date: '2026-01-02', draft: true }),
    };
    const dev = await loadWith(files, 'development');
    expect(dev.getAllPosts().map((p) => [p.slug, p.draft])).toEqual([
      ['wip', true],
      ['live', false],
    ]);
    remove?.();
    const prod = await loadWith(files, 'production');
    expect(prod.getAllPosts().map((p) => p.slug)).toEqual(['live']);
  });

  it('treats only a literal true as a draft', async () => {
    const blog = await loadWith({ [`${B}/x.mdx`]: post({ title: 'X', date: '2026-01-01', draft: 'yes' }) }, 'production');
    expect(blog.getAllPosts()).toHaveLength(1);
  });

  it.each([
    ['missing', { date: '2026-01-01' }],
    ['blank', { title: '   ', date: '2026-01-01' }],
    ['not a string', { title: 5, date: '2026-01-01' }],
  ])('throws, naming the file, when the title is %s', async (_, front) => {
    const blog = await loadWith({ [`${B}/bad.mdx`]: post(front) });
    expect(() => blog.getAllPosts()).toThrow('blog: bad.mdx is missing a frontmatter "title"');
  });

  it.each([
    ['missing', {}],
    ['not ISO', { date: '24/10/2026' }],
    ['impossible', { date: '2026-13-45' }],
    ['with a time', { date: '2026-10-24T10:00' }],
  ])('throws, naming the file, when the date is %s', async (_, front) => {
    const blog = await loadWith({ [`${B}/bad.mdx`]: post({ title: 'T', ...front }) });
    expect(() => blog.getAllPosts()).toThrow('blog: bad.mdx needs a frontmatter "date" in YYYY-MM-DD form');
  });

  it('reads an unquoted YAML date as invalid, because YAML makes it a Date object', async () => {
    const blog = await loadWith({ [`${B}/d.mdx`]: '---\ntitle: T\ndate: 2026-10-24\n---\nx\n' });
    expect(() => blog.getAllPosts()).toThrow(/needs a frontmatter "date"/);
  });
});

describe('getPost', () => {
  it('finds a post by slug and returns undefined for anything else', async () => {
    const blog = await loadWith({ [`${B}/found.mdx`]: post({ title: 'F', date: '2026-01-01' }) });
    expect(blog.getPost('found')?.title).toBe('F');
    expect(blog.getPost('nope')).toBeUndefined();
  });
});

describe('helpers', () => {
  it('builds absolute post URLs on the site domain', async () => {
    const blog = await loadWith({});
    expect(blog.SITE_URL).toBe('https://mitchell-codes.com');
    expect(blog.postUrl('a-b')).toBe('https://mitchell-codes.com/blog/a-b');
  });

  it('formats ISO dates in UTC so the day never shifts', async () => {
    const blog = await loadWith({});
    expect(blog.formatDate('2026-01-01')).toBe('Jan 1, 2026');
    expect(blog.formatDate('2026-12-31')).toBe('Dec 31, 2026');
  });

  it('describes the blog', async () => {
    const blog = await loadWith({});
    expect(blog.BLOG_TITLE).toContain('Blog');
    expect(blog.BLOG_DESCRIPTION.length).toBeGreaterThan(20);
  });
});
