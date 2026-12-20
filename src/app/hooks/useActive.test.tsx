// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { REDUCED, mockIntersectionObserver, mockMatchMedia, setVisibility } from '../../../test/dom';
import { prefersReducedMotion, useActive } from './useActive';

afterEach(() => {
  setVisibility('visible');
});

const withElement = () => ({ current: document.createElement('div') });

describe('useActive', () => {
  it('is off until the element comes on screen, and off again when it leaves', () => {
    mockMatchMedia();
    const io = mockIntersectionObserver();
    const { result } = renderHook(() => useActive(withElement()));
    expect(result.current).toBe(false);
    act(() => io.show(true));
    expect(result.current).toBe(true);
    act(() => io.show(false));
    expect(result.current).toBe(false);
  });

  it('watches with a 200px margin by default, or the one given', () => {
    mockMatchMedia();
    const io = mockIntersectionObserver();
    const ref = withElement();
    renderHook(() => useActive(ref));
    renderHook(() => useActive(ref, '50px'));
    expect(io.instances.map((i) => i.options?.rootMargin)).toEqual(['200px', '50px']);
  });

  it('turns off while the tab is hidden', () => {
    mockMatchMedia();
    const io = mockIntersectionObserver();
    const { result } = renderHook(() => useActive(withElement()));
    act(() => io.show(true));
    act(() => setVisibility('hidden'));
    expect(result.current).toBe(false);
    act(() => setVisibility('visible'));
    expect(result.current).toBe(true);
  });

  it('stays off with reduced motion, and follows the setting when it changes', () => {
    const mm = mockMatchMedia([REDUCED]);
    const io = mockIntersectionObserver();
    const { result } = renderHook(() => useActive(withElement()));
    act(() => io.show(true));
    expect(result.current).toBe(false);
    act(() => mm.set(REDUCED, false));
    expect(result.current).toBe(true);
  });

  it('counts as on screen where IntersectionObserver does not exist', () => {
    mockMatchMedia();
    vi.stubGlobal('IntersectionObserver', undefined);
    const { result } = renderHook(() => useActive(withElement()));
    expect(result.current).toBe(true);
  });

  it('counts as on screen when there is no element to watch', () => {
    mockMatchMedia();
    mockIntersectionObserver();
    const { result } = renderHook(() => useActive({ current: null }));
    expect(result.current).toBe(true);
  });

  it('lets go of the observer and the listeners when unmounted', () => {
    const mm = mockMatchMedia();
    const io = mockIntersectionObserver();
    const remove = vi.spyOn(document, 'removeEventListener');
    const { unmount } = renderHook(() => useActive(withElement()));
    expect(mm.listenerCount(REDUCED)).toBe(1);
    unmount();
    expect(io.instances[0].disconnect).toHaveBeenCalled();
    expect(remove).toHaveBeenCalledWith('visibilitychange', expect.any(Function));
    expect(mm.listenerCount(REDUCED)).toBe(0);
  });
});

describe('prefersReducedMotion', () => {
  it('reads the media query', () => {
    mockMatchMedia([REDUCED]);
    expect(prefersReducedMotion()).toBe(true);
    mockMatchMedia([]);
    expect(prefersReducedMotion()).toBe(false);
  });
});
