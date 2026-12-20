import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { renderMdx } from './mdx';

const html = async (src: string) => renderToStaticMarkup(createElement(await renderMdx(src)));

describe('renderMdx', () => {
  it('renders markdown to a component', async () => {
    const out = await html('## Heading\n\nA **bold** [link](/now).');
    expect(out).toContain('<h2>Heading</h2>');
    expect(out).toContain('<p>A <strong>bold</strong> <a href="/now">link</a>.</p>');
  });

  it('supports GitHub-flavoured tables, strikethrough and task lists', async () => {
    const out = await html('| a | b |\n| - | - |\n| 1 | 2 |\n\n~~gone~~\n\n- [x] done\n- [ ] todo');
    expect(out).toContain('<table>');
    expect(out).toContain('<td>1</td>');
    expect(out).toContain('<del>gone</del>');
    expect(out).toContain('type="checkbox"');
  });

  it('autolinks bare URLs (GFM)', async () => {
    expect(await html('see https://example.com')).toContain('<a href="https://example.com">https://example.com</a>');
  });

  it('renders inline JSX expressions', async () => {
    expect(await html('Sum: {1 + 2}')).toBe('<p>Sum: 3</p>');
  });

  it('rejects invalid MDX', async () => {
    await expect(renderMdx('<div>unclosed')).rejects.toThrow();
  });
});
