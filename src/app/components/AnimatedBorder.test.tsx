// @vitest-environment jsdom
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { REDUCED, mockMatchMedia } from '../../../test/dom';
import { AnimatedBorderButton, AnimatedBorderLink } from './AnimatedBorder';
import Decode from './Decode';

beforeEach(() => {
  vi.useFakeTimers();
  mockMatchMedia();
});

afterEach(() => {
  vi.useRealTimers();
});

const overlay = (el: HTMLElement) => el.querySelector('.mc-decode-overlay');

describe('Decode', () => {
  it('shows the plain text when idle', () => {
    const { container } = render(<Decode text="Work" active={false} />);
    expect(container).toHaveTextContent('Work');
    expect(overlay(container)).toBeNull();
  });

  it('scrambles over the text while active, then settles back to it', () => {
    const { container } = render(<Decode text="Hello world" active />);
    act(() => vi.advanceTimersByTime(28));
    const o = overlay(container);
    expect(o).not.toBeNull();
    expect(o).toHaveAttribute('aria-hidden', 'true');
    expect(o!.textContent).toHaveLength('Hello world'.length);
    // Spaces never scramble.
    expect(o!.textContent![5]).toBe(' ');
    // The real text stays for screen readers, just transparent.
    const real = container.querySelector('.mc-decode > span') as HTMLElement;
    expect(real).toHaveTextContent('Hello world');
    expect(real.style.color).toBe('transparent');
    // ceil(11 * 2.2) + 4 = 29 frames of 28 ms.
    act(() => vi.advanceTimersByTime(28 * 27));
    expect(overlay(container)).not.toBeNull();
    act(() => vi.advanceTimersByTime(28));
    expect(overlay(container)).toBeNull();
    expect(real.style.color).toBe('');
    expect(vi.getTimerCount()).toBe(0);
  });

  it('settles letters left to right', () => {
    const { container } = render(<Decode text="ABCDEFGH" active />);
    act(() => vi.advanceTimersByTime(28 * 10));
    // Frame 10: floor((10 - 3) / 2.2) = 3 letters settled.
    expect(overlay(container)!.textContent!.slice(0, 3)).toBe('ABC');
  });

  it('does nothing with reduced motion', () => {
    mockMatchMedia([REDUCED]);
    const { container } = render(<Decode text="Work" active />);
    act(() => vi.advanceTimersByTime(1000));
    expect(overlay(container)).toBeNull();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('stops and clears when it goes inactive mid-way', () => {
    const { container, rerender } = render(<Decode text="Something long" active />);
    act(() => vi.advanceTimersByTime(28 * 3));
    expect(overlay(container)).not.toBeNull();
    rerender(<Decode text="Something long" active={false} />);
    expect(overlay(container)).toBeNull();
    expect(vi.getTimerCount()).toBe(0);
  });
});

describe('AnimatedBorderLink', () => {
  it('opens external links in a new tab, safely', () => {
    render(<AnimatedBorderLink href="https://github.com/mitthoma">GitHub</AnimatedBorderLink>);
    const a = screen.getByRole('link', { name: 'GitHub' });
    expect(a).toHaveAttribute('href', 'https://github.com/mitthoma');
    expect(a).toHaveAttribute('target', '_blank');
    expect(a).toHaveAttribute('rel', 'noopener noreferrer');
  });

  it('keeps internal links in the same tab', () => {
    render(
      <AnimatedBorderLink href="/work" external={false}>
        Work
      </AnimatedBorderLink>
    );
    const a = screen.getByRole('link', { name: 'Work' });
    expect(a).toHaveAttribute('href', '/work');
    expect(a).not.toHaveAttribute('target');
  });

  it('defaults to # and marks the current page', () => {
    render(
      <AnimatedBorderLink external={false} active>
        Here
      </AnimatedBorderLink>
    );
    const a = screen.getByRole('link', { name: 'Here' });
    expect(a).toHaveAttribute('href', '#');
    expect(a).toHaveAttribute('aria-current', 'page');
    expect(a).toHaveClass('mc-ctl', 'mc-ghost', 'is-active');
  });

  it('takes a variant, extra classes, a style and an aria-label', () => {
    render(
      <AnimatedBorderLink href="#x" variant="solid" className="mc-lg" style={{ width: 10 }} aria-label="Jump">
        X
      </AnimatedBorderLink>
    );
    const a = screen.getByRole('link', { name: 'Jump' });
    expect(a).toHaveClass('mc-ctl', 'mc-solid', 'mc-lg');
    expect(a).not.toHaveClass('is-active');
    expect(a).not.toHaveAttribute('aria-current');
    expect(a.style.width).toBe('10px');
  });

  it('decodes its label on hover and on keyboard focus', () => {
    render(<AnimatedBorderLink href="#">Work</AnimatedBorderLink>);
    const a = screen.getByRole('link', { name: 'Work' });
    fireEvent.mouseEnter(a);
    act(() => vi.advanceTimersByTime(28));
    expect(overlay(a)).not.toBeNull();
    fireEvent.mouseLeave(a);
    expect(overlay(a)).toBeNull();
    fireEvent.focus(a);
    act(() => vi.advanceTimersByTime(28));
    expect(overlay(a)).not.toBeNull();
    fireEvent.blur(a);
    expect(overlay(a)).toBeNull();
  });

  it('renders non-text children as they are, without decoding', () => {
    render(
      <AnimatedBorderLink href="#">
        <b>bold</b>
      </AnimatedBorderLink>
    );
    const a = screen.getByRole('link', { name: 'bold' });
    expect(a.querySelector('.mc-decode')).toBeNull();
  });
});

describe('AnimatedBorderButton', () => {
  it('is a plain button by default and calls onClick', () => {
    const onClick = vi.fn();
    render(<AnimatedBorderButton onClick={onClick}>Go</AnimatedBorderButton>);
    const b = screen.getByRole('button', { name: 'Go' });
    expect(b).toHaveAttribute('type', 'button');
    fireEvent.click(b);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('can be a submit button, carry a small index mark, and be quiet', () => {
    render(
      <AnimatedBorderButton type="submit" index="AUD" variant="quiet" aria-label="Open">
        Music
      </AnimatedBorderButton>
    );
    const b = screen.getByRole('button', { name: 'Open' });
    expect(b).toHaveAttribute('type', 'submit');
    expect(b).toHaveClass('mc-quiet');
    expect(b.querySelector('.mc-idx')).toHaveTextContent('AUD');
    expect(b.querySelector('.mc-idx')).toHaveAttribute('aria-hidden', 'true');
  });

  it('does not decode or click while disabled', () => {
    const onClick = vi.fn();
    render(
      <AnimatedBorderButton onClick={onClick} disabled>
        Wait
      </AnimatedBorderButton>
    );
    const b = screen.getByRole('button', { name: 'Wait' });
    expect(b).toBeDisabled();
    fireEvent.mouseEnter(b);
    act(() => vi.advanceTimersByTime(100));
    expect(overlay(b)).toBeNull();
    fireEvent.click(b);
    expect(onClick).not.toHaveBeenCalled();
  });
});
