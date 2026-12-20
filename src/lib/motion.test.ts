import { describe, expect, it, vi } from 'vitest';
import { REDUCED } from '../../test/dom';
import { REDUCED_MOTION_QUERY, prefersReducedMotion } from './motion';

const browserWith = (reduced: boolean) =>
  vi.stubGlobal('window', { matchMedia: (q: string) => ({ matches: reduced && q === REDUCED_MOTION_QUERY }) });

describe('prefersReducedMotion', () => {
  it('asks the same query the test helpers answer', () => {
    expect(REDUCED_MOTION_QUERY).toBe(REDUCED);
  });

  it('reads the media query', () => {
    browserWith(true);
    expect(prefersReducedMotion()).toBe(true);
    browserWith(false);
    expect(prefersReducedMotion()).toBe(false);
  });

  it('is false where there is no window (server render)', () => {
    expect(typeof window).toBe('undefined');
    expect(prefersReducedMotion()).toBe(false);
  });
});
