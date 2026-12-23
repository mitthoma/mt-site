// @vitest-environment jsdom
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { hydrateRoot, type Root } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { mockMatchMedia } from '../../../test/dom';

const nav = vi.hoisted(() => ({ path: '/' as string | null, comingSoon: false }));
vi.mock('next/navigation', () => ({ usePathname: () => nav.path }));
vi.mock('@/lib/comingSoon', () => ({
  get COMING_SOON() {
    return nav.comingSoon;
  },
}));

import Logo from './Logo';

beforeEach(() => {
  nav.path = '/';
  nav.comingSoon = false;
  mockMatchMedia();
});

const prompt = () => screen.getByRole('link', { name: /Back to top|Home/ });

describe('Logo (site header)', () => {
  it('shows ~ at home and scrolls to the top instead of reloading', () => {
    const scrollTo = vi.fn();
    vi.stubGlobal('scrollTo', scrollTo);
    render(<Logo />);
    expect(prompt()).toHaveAccessibleName('Back to top');
    expect(prompt()).toHaveTextContent('mitchell@localhost:~$');
    const ev = fireEvent.click(prompt());
    expect(ev).toBe(false);
    expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'smooth' });
  });

  it.each([
    ['/work', '~/work'],
    ['/work/pq-tracker', '~/work/pq-tracker'],
    ['/now/', '~/now'],
    ['/blog/a-post', '~/blog/a-post'],
  ])('shows the path %s as %s and links home', (path, cwd) => {
    nav.path = path;
    render(<Logo />);
    expect(prompt()).toHaveAccessibleName('Home');
    expect(prompt()).toHaveAttribute('href', '/');
    expect(prompt()).toHaveTextContent(`mitchell@localhost:${cwd}$`);
  });

  it('treats an unknown path as home', () => {
    nav.path = null;
    render(<Logo />);
    expect(prompt()).toHaveAccessibleName('Back to top');
  });

  it('has the primary nav with the internal and external links', () => {
    render(<Logo />);
    const primary = screen.getByRole('navigation', { name: 'Primary' });
    const links = within(primary).getAllByRole('link');
    expect(links.map((l) => [l.textContent, l.getAttribute('href')])).toEqual([
      ['Work', '/work'],
      ['Consulting', '/#consulting'],
      ['Now', '/now'],
      ['GitHub', 'https://github.com/mitthoma'],
      ['LinkedIn', 'https://linkedin.com/in/mitchellthecoder'],
    ]);
    expect(links[0]).not.toHaveAttribute('target');
    expect(links[1]).not.toHaveAttribute('target');
    expect(links[3]).toHaveAttribute('target', '_blank');
  });

  it.each([
    ['/work/grounded', 'Work'],
    ['/now', 'Now'],
  ])('marks the current section on %s', (path, current) => {
    nav.path = path;
    render(<Logo />);
    const primary = screen.getByRole('navigation', { name: 'Primary' });
    for (const link of within(primary).getAllByRole('link')) {
      if (link.textContent === current) expect(link).toHaveAttribute('aria-current', 'page');
      else expect(link).not.toHaveAttribute('aria-current');
    }
  });

  it('hydrates over a prompt the server wrote for another path, then shows the real path', async () => {
    // The 404 page is prerendered once, under a path that is not the one asked for.
    nav.path = '/_not-found';
    const container = document.createElement('div');
    container.innerHTML = renderToString(<Logo />);
    document.body.appendChild(container);
    expect(container.querySelector('.site-prompt-cwd')).toHaveTextContent('~/_not-found');

    nav.path = '/no-such-page';
    const recoverable = vi.fn();
    let root!: Root;
    await act(async () => {
      root = hydrateRoot(container, <Logo />, { onRecoverableError: recoverable });
    });
    expect(recoverable).not.toHaveBeenCalled();
    expect(container.querySelector('.site-prompt-cwd')).toHaveTextContent('~/no-such-page');
    act(() => root.unmount());
    container.remove();
  });

  it('renders nothing in coming-soon mode', () => {
    nav.comingSoon = true;
    const { container } = render(<Logo />);
    expect(container).toBeEmptyDOMElement();
  });
});
