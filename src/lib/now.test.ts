import { afterEach, describe, expect, it, vi } from 'vitest';
import { makeSite } from '../../test/fixtures';

let remove: (() => void) | undefined;

async function loadWith(nowMdx: string | null) {
  const site = makeSite(nowMdx === null ? {} : { 'src/content/now.mdx': nowMdx });
  remove = site.remove;
  vi.spyOn(process, 'cwd').mockReturnValue(site.root);
  vi.resetModules();
  return import('./now');
}

afterEach(() => remove?.());

describe('getNow', () => {
  it('returns the updated date and the body', async () => {
    const { getNow } = await loadWith('---\nupdated: "2026-12-17"\n---\n**Building:** things.\n');
    const now = getNow();
    expect(now.updated).toBe('2026-12-17');
    expect(now.content.trim()).toBe('**Building:** things.');
  });

  it.each([
    ['missing', '---\ntitle: x\n---\nbody'],
    ['not ISO', '---\nupdated: "Dec 17"\n---\nbody'],
    ['impossible', '---\nupdated: "2026-02-40"\n---\nbody'],
    ['unquoted (YAML reads it as a Date)', '---\nupdated: 2026-12-17\n---\nbody'],
    ['absent because there is no frontmatter', 'just a body'],
  ])('throws a clear error when "updated" is %s', async (_, raw) => {
    const { getNow } = await loadWith(raw);
    expect(() => getNow()).toThrow('now: src/content/now.mdx needs a frontmatter "updated" in YYYY-MM-DD form');
  });

  it('throws when the file is missing', async () => {
    const { getNow } = await loadWith(null);
    expect(() => getNow()).toThrow(/ENOENT/);
  });
});

describe('the real now.mdx', () => {
  it('parses and has a date that is not in the future', async () => {
    vi.resetModules();
    const { getNow } = await import('./now');
    const now = getNow();
    expect(Date.parse(now.updated)).toBeLessThanOrEqual(Date.now());
    expect(now.content).toMatch(/Building/);
  });
});
