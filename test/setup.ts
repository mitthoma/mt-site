import '@testing-library/jest-dom/vitest';
import { afterEach, vi } from 'vitest';

// Node-environment tests (lib, API route, middleware) stop here.
if (typeof window !== 'undefined') {
  const { cleanup } = await import('@testing-library/react');
  afterEach(() => cleanup());

  // jsdom has no matchMedia. Components read it for reduced motion and pointer
  // type; tests that care override it with `mockMatchMedia` from ./dom.
  if (!window.matchMedia) {
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      writable: true,
      value: vi.fn((query: string) => ({
        matches: false,
        media: query,
        onchange: null,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        addListener: vi.fn(),
        removeListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    });
  }
}
