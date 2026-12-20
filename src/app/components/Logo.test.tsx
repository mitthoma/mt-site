// @vitest-environment jsdom
import { fireEvent, render, screen, within } from '@testing-library/react';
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
      ['Now', '/now'],
      ['GitHub', 'https://github.com/mitthoma'],
      ['LinkedIn', 'https://linkedin.com/in/mitchellthecoder'],
    ]);
    expect(links[0]).not.toHaveAttribute('target');
    expect(links[2]).toHaveAttribute('target', '_blank');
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

  it('renders nothing in coming-soon mode', () => {
    nav.comingSoon = true;
    const { container } = render(<Logo />);
    expect(container).toBeEmptyDOMElement();
  });
});
