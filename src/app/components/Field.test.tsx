// @vitest-environment jsdom
import { render } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { REDUCED, mockMatchMedia } from '../../../test/dom';
import Field from './Field';

let frames: FrameRequestCallback[];

beforeEach(() => {
  frames = [];
  vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => frames.push(cb));
  vi.stubGlobal('cancelAnimationFrame', vi.fn());
});

const FINE = '(pointer: fine)';
const move = (x: number, y: number) => window.dispatchEvent(Object.assign(new Event('pointermove'), { clientX: x, clientY: y }));
const flush = () => frames.splice(0).forEach((cb) => cb(0));

describe('Field (cross-mark background)', () => {
  it('is one decorative element', () => {
    mockMatchMedia([FINE]);
    const { container } = render(<Field />);
    const el = container.firstElementChild as HTMLElement;
    expect(el).toHaveClass('field');
    expect(el).toHaveAttribute('aria-hidden', 'true');
  });

  it('follows a mouse, at most once a frame, with the last position', () => {
    mockMatchMedia([FINE]);
    const { container } = render(<Field />);
    const el = container.firstElementChild as HTMLElement;
    move(10, 20);
    move(30, 40);
    expect(frames).toHaveLength(1);
    expect(el.dataset.lit).toBeUndefined();
    flush();
    expect(el.style.getPropertyValue('--fx')).toBe('30px');
    expect(el.style.getPropertyValue('--fy')).toBe('40px');
    expect(el.dataset.lit).toBe('');
  });

  it('dims again when the pointer leaves the page', () => {
    mockMatchMedia([FINE]);
    const { container } = render(<Field />);
    const el = container.firstElementChild as HTMLElement;
    move(1, 1);
    flush();
    document.documentElement.dispatchEvent(new Event('pointerleave'));
    expect(el.dataset.lit).toBeUndefined();
  });

  it.each([
    ['a touch screen', []],
    ['reduced motion', [FINE, REDUCED]],
  ])('stays still on %s', (_, matching) => {
    mockMatchMedia(matching);
    const { container } = render(<Field />);
    move(5, 5);
    expect(frames).toHaveLength(0);
    expect((container.firstElementChild as HTMLElement).dataset.lit).toBeUndefined();
  });

  it('stops listening and cancels a pending frame when unmounted', () => {
    mockMatchMedia([FINE]);
    const { unmount } = render(<Field />);
    move(1, 1);
    unmount();
    expect(cancelAnimationFrame).toHaveBeenCalled();
    move(2, 2);
    expect(frames).toHaveLength(1);
  });
});
