import { vi } from 'vitest';

/** Makes window.matchMedia answer `true` for the listed queries and `false` otherwise. */
export function mockMatchMedia(matching: string[] = []) {
  const listeners = new Map<string, Set<() => void>>();
  const state = new Set(matching);
  const mm = vi.fn((query: string) => ({
    get matches() {
      return state.has(query);
    },
    media: query,
    onchange: null,
    addEventListener: (_: string, cb: () => void) => {
      if (!listeners.has(query)) listeners.set(query, new Set());
      listeners.get(query)!.add(cb);
    },
    removeEventListener: (_: string, cb: () => void) => listeners.get(query)?.delete(cb),
    addListener: vi.fn(),
    removeListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }));
  vi.stubGlobal('matchMedia', mm);
  return {
    /** Flips a query and tells its listeners, like the OS setting changing. */
    set(query: string, on: boolean) {
      if (on) state.add(query);
      else state.delete(query);
      listeners.get(query)?.forEach((cb) => cb());
    },
    listenerCount: (query: string) => listeners.get(query)?.size ?? 0,
  };
}

export const REDUCED = '(prefers-reduced-motion: reduce)';

/** A controllable IntersectionObserver. */
export function mockIntersectionObserver() {
  const instances: { cb: IntersectionObserverCallback; disconnect: ReturnType<typeof vi.fn>; options?: IntersectionObserverInit }[] = [];
  class IO {
    disconnect = vi.fn();
    observe = vi.fn();
    unobserve = vi.fn();
    constructor(cb: IntersectionObserverCallback, options?: IntersectionObserverInit) {
      instances.push({ cb, disconnect: this.disconnect, options });
    }
  }
  vi.stubGlobal('IntersectionObserver', IO);
  return {
    instances,
    /** Tells every observer whether its element is on screen. */
    show(visible: boolean) {
      for (const i of instances) i.cb([{ isIntersecting: visible } as IntersectionObserverEntry], {} as IntersectionObserver);
    },
  };
}

export function setVisibility(state: 'visible' | 'hidden') {
  Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => state });
  document.dispatchEvent(new Event('visibilitychange'));
}
