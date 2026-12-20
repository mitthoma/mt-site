// @vitest-environment jsdom
import { act, render } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { REDUCED, mockIntersectionObserver, mockMatchMedia } from '../../../test/dom';
import MiniTerminal from './MiniTerminal';

const LINES = ['$ ls', 'a  b', '', '> done'];

let io: ReturnType<typeof mockIntersectionObserver>;

beforeEach(() => {
  vi.useFakeTimers();
  io = mockIntersectionObserver();
});

afterEach(() => {
  vi.useRealTimers();
});

const screenText = (c: HTMLElement) => Array.from(c.querySelectorAll('.screen > div')).map((d) => d.textContent);
const tick = (ms: number) => act(() => vi.advanceTimersByTime(ms));

describe('MiniTerminal', () => {
  it('shows its title in the bar', () => {
    mockMatchMedia();
    const { container } = render(<MiniTerminal codeLines={LINES} title="nightshift" />);
    expect(container.querySelector('.title')).toHaveTextContent('nightshift');
  });

  it('is titled "terminal" by default', () => {
    mockMatchMedia();
    const { container } = render(<MiniTerminal codeLines={LINES} />);
    expect(container.querySelector('.title')).toHaveTextContent('terminal');
  });

  it('waits, showing one empty line, until it is on screen', () => {
    mockMatchMedia();
    const { container } = render(<MiniTerminal codeLines={LINES} />);
    tick(10_000);
    expect(screenText(container)).toEqual(['']);
  });

  it('types one character every 20 ms, with a cursor while typing', () => {
    mockMatchMedia();
    const { container } = render(<MiniTerminal codeLines={LINES} />);
    act(() => io.show(true));
    expect(screenText(container)).toEqual(['$']);
    tick(20);
    expect(screenText(container)).toEqual(['$ ']);
    tick(40);
    expect(screenText(container)).toEqual(['$ ls']);
    expect(container.querySelector('.cursor')).toBeNull();
  });

  it('pauses 300 ms after a line, 50 ms after an empty one, then holds 6 s and starts over', () => {
    mockMatchMedia();
    const { container } = render(<MiniTerminal codeLines={LINES} />);
    act(() => io.show(true));
    let now = 0;
    const at = (t: number) => {
      tick(t - now);
      now = t;
      return screenText(container);
    };
    // "$ ls" is typed by 60 ms; the pause starts on the next tick, at 80.
    expect(at(379)).toEqual(['$ ls']);
    expect(at(380)).toEqual(['$ ls', 'a']);
    expect(at(759)).toEqual(['$ ls', 'a  b']);
    expect(at(760)).toEqual(['$ ls', 'a  b', '']);
    expect(at(809)).toEqual(['$ ls', 'a  b', '']);
    expect(at(810)).toEqual(['$ ls', 'a  b', '', '>']);
    expect(at(1230)).toEqual(LINES);
    expect(container.querySelector('.cursor')).toBeNull();
    expect(at(7229)).toEqual(LINES);
    expect(at(7230)).toEqual(['$']);
  });

  it('marks command lines (starting "$ " or "> ") with a prompt and the rest as output', () => {
    mockMatchMedia([REDUCED]);
    const { container } = render(<MiniTerminal codeLines={LINES} />);
    const rows = container.querySelectorAll('.screen > div');
    expect(rows[0]).toHaveClass('cmd');
    expect(rows[0].querySelector('.prompt')).toHaveTextContent('$');
    expect(rows[1]).toHaveClass('out');
    expect(rows[3]).toHaveClass('cmd');
    expect(rows[3].querySelector('.prompt')).toHaveTextContent('>');
  });

  it('shows the whole text at once with reduced motion, and runs no timers', () => {
    mockMatchMedia([REDUCED]);
    const { container } = render(<MiniTerminal codeLines={LINES} />);
    act(() => io.show(true));
    expect(screenText(container)).toEqual(LINES);
    expect(container.querySelector('.cursor')).toBeNull();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('renders the same first frame on the server whatever the motion setting, so hydration matches', () => {
    mockMatchMedia([REDUCED]);
    const reduced = renderToString(<MiniTerminal codeLines={LINES} />);
    mockMatchMedia([]);
    const full = renderToString(<MiniTerminal codeLines={LINES} />);
    expect(reduced).toBe(full);
  });

  it('stops its timer when it leaves the screen', () => {
    mockMatchMedia();
    render(<MiniTerminal codeLines={LINES} />);
    act(() => io.show(true));
    expect(vi.getTimerCount()).toBe(1);
    act(() => io.show(false));
    expect(vi.getTimerCount()).toBe(0);
  });

  it('keeps output out of screen-reader live updates', () => {
    mockMatchMedia();
    const { container } = render(<MiniTerminal codeLines={LINES} />);
    expect(container.querySelector('.screen')).toHaveAttribute('aria-live', 'off');
  });
});
