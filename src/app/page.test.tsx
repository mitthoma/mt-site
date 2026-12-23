// @vitest-environment jsdom
import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { mockMatchMedia } from '../../test/dom';

// Sections are covered by their own tests and by e2e. Here they are stand-ins,
// so this test is about the page's own job: the mobile menu and the player.
vi.mock('next/dynamic', async () => {
  const { createElement: h } = await import('react');
  return {
    default: () =>
      function Section(props: { expandedFromMenu?: boolean; onClose?: () => void }) {
        if (props.onClose) {
          return h('div', { 'data-testid': 'player', 'data-open': String(props.expandedFromMenu) }, h('button', { onClick: props.onClose }, 'close player'));
        }
        return h('div', { 'data-testid': 'section' });
      },
  };
});
vi.mock('./components/HomeBanner', () => ({ default: () => null }));

import Home from './page';

beforeEach(() => mockMatchMedia());

const burger = () => screen.getByRole('button', { name: /menu/ });
const player = () => screen.getByTestId('player');

describe('Home page', () => {
  it('renders its sections inside the main landmark', () => {
    render(<Home />);
    const main = screen.getByRole('main');
    expect(main).toHaveAttribute('id', 'content');
    expect(within(main).getAllByTestId('section')).toHaveLength(6);
  });

  it('opens and closes the mobile menu', () => {
    render(<Home />);
    expect(burger()).toHaveAccessibleName('Open menu');
    expect(burger()).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('dialog', { name: 'Menu' })).toBeNull();
    fireEvent.click(burger());
    expect(burger()).toHaveAccessibleName('Close menu');
    expect(burger()).toHaveAttribute('aria-expanded', 'true');
    expect(burger()).toHaveClass('is-open');
    const menu = screen.getByRole('dialog', { name: 'Menu' });
    expect(within(menu).getAllByRole('link').map((a) => a.getAttribute('href'))).toEqual([
      '/work',
      '/#consulting',
      '/now',
      'https://github.com/mitthoma',
      'https://linkedin.com/in/mitchellthecoder',
    ]);
    fireEvent.click(burger());
    expect(screen.queryByRole('dialog', { name: 'Menu' })).toBeNull();
  });

  it('closes the menu when its Consulting link is used, since that is this page', () => {
    render(<Home />);
    fireEvent.click(burger());
    fireEvent.click(within(screen.getByRole('dialog', { name: 'Menu' })).getByRole('link', { name: 'Consulting' }));
    expect(screen.queryByRole('dialog', { name: 'Menu' })).toBeNull();
  });

  it('opens the music player from the menu and closes the menu', () => {
    render(<Home />);
    expect(player()).toHaveAttribute('data-open', 'false');
    fireEvent.click(burger());
    fireEvent.click(screen.getByRole('button', { name: 'Music produced by me' }));
    expect(player()).toHaveAttribute('data-open', 'true');
    expect(screen.queryByRole('dialog', { name: 'Menu' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'close player' }));
    expect(player()).toHaveAttribute('data-open', 'false');
  });
});
