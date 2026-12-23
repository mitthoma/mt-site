// @vitest-environment jsdom
import { render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import Copyright from './Copyright';

describe('Copyright (footer)', () => {
  it('shows the current year', () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2031-06-01T12:00:00Z'));
    render(<Copyright />);
    expect(screen.getByText('© 2031 Mitchell Thomas')).toBeInTheDocument();
    vi.useRealTimers();
  });

  it('links the site sections, profiles and the source', () => {
    render(<Copyright />);
    const links = within(screen.getByRole('navigation', { name: 'Footer' })).getAllByRole('link');
    expect(links.map((l) => l.getAttribute('href'))).toEqual([
      '/work',
      '/#consulting',
      '/now',
      'https://github.com/mitthoma',
      'https://linkedin.com/in/mitchellthecoder',
      'https://github.com/mitthoma/mt-site',
    ]);
    for (const l of links.slice(3)) {
      expect(l).toHaveAttribute('target', '_blank');
      expect(l).toHaveAttribute('rel', 'noopener noreferrer');
    }
  });
});
