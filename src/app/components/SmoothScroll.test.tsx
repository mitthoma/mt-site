// @vitest-environment jsdom
import { render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { REDUCED, mockMatchMedia, setVisibility } from '../../../test/dom';

const lenis = vi.hoisted(() => ({ ctor: vi.fn(), raf: vi.fn(), destroy: vi.fn() }));
vi.mock('lenis', () => ({
  default: class {
    constructor(opts: unknown) {
      lenis.ctor(opts);
    }
    raf = lenis.raf;
    destroy = lenis.destroy;
  },
}));

import SmoothScroll from './SmoothScroll';

let frames: Map<number, FrameRequestCallback>;
let nextId: number;

beforeEach(() => {
  lenis.ctor.mockReset();
  lenis.raf.mockReset();
  lenis.destroy.mockReset();
  frames = new Map();
  nextId = 1;
  vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
    frames.set(nextId, cb);
    return nextId++;
  });
  vi.stubGlobal('cancelAnimationFrame', (id: number) => frames.delete(id));
});

afterEach(() => setVisibility('visible'));

const runFrame = (t: number) => {
  const [id, cb] = frames.entries().next().value as [number, FrameRequestCallback];
  frames.delete(id);
  cb(t);
};

describe('SmoothScroll', () => {
  it('renders nothing', () => {
    mockMatchMedia();
    const { container } = render(<SmoothScroll />);
    expect(container).toBeEmptyDOMElement();
  });

  it('is skipped on touch screens', () => {
    mockMatchMedia(['(pointer: coarse)']);
    render(<SmoothScroll />);
    expect(lenis.ctor).not.toHaveBeenCalled();
    expect(frames.size).toBe(0);
  });

  it('is skipped with reduced motion', () => {
    mockMatchMedia([REDUCED]);
    render(<SmoothScroll />);
    expect(lenis.ctor).not.toHaveBeenCalled();
  });

  it('smooths the wheel only, never touch, with an ease that ends at 1', () => {
    mockMatchMedia();
    render(<SmoothScroll />);
    expect(lenis.ctor).toHaveBeenCalledTimes(1);
    const opts = lenis.ctor.mock.calls[0][0];
    expect(opts).toMatchObject({ duration: 1.2, orientation: 'vertical', gestureOrientation: 'vertical', smoothWheel: true, syncTouch: false });
    expect(opts.easing(0)).toBeCloseTo(0.001);
    expect(opts.easing(1)).toBe(1);
    expect(opts.easing(0.5)).toBeGreaterThan(0.9);
  });

  it('drives Lenis from animation frames', () => {
    mockMatchMedia();
    render(<SmoothScroll />);
    runFrame(16);
    runFrame(32);
    expect(lenis.raf.mock.calls).toEqual([[16], [32]]);
    expect(frames.size).toBe(1);
  });

  it('stops while the tab is hidden and starts again when it comes back', () => {
    mockMatchMedia();
    render(<SmoothScroll />);
    setVisibility('hidden');
    expect(frames.size).toBe(0);
    setVisibility('hidden');
    expect(frames.size).toBe(0);
    setVisibility('visible');
    expect(frames.size).toBe(1);
    setVisibility('visible');
    expect(frames.size).toBe(1);
  });

  it('cleans up when unmounted', () => {
    mockMatchMedia();
    const { unmount } = render(<SmoothScroll />);
    unmount();
    expect(lenis.destroy).toHaveBeenCalledTimes(1);
    expect(frames.size).toBe(0);
  });
});
