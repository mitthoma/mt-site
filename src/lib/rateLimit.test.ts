import { describe, expect, it } from 'vitest';
import { clientIp, createRateLimiter } from './rateLimit';

const h = (init: Record<string, string>) => new Headers(init);

describe('createRateLimiter', () => {
  it('lets a key through up to the limit inside one window', () => {
    const check = createRateLimiter(3, 1000);
    expect(check('a', 0)).toEqual({ ok: true, retryAfter: 0 });
    expect(check('a', 10)).toEqual({ ok: true, retryAfter: 0 });
    expect(check('a', 20)).toEqual({ ok: true, retryAfter: 0 });
  });

  it('refuses the hit after the limit and says how long to wait, rounded up to whole seconds', () => {
    const check = createRateLimiter(2, 10_000);
    check('a', 0);
    check('a', 1);
    expect(check('a', 2)).toEqual({ ok: false, retryAfter: 10 });
    expect(check('a', 4_001)).toEqual({ ok: false, retryAfter: 6 });
  });

  it('never asks a refused caller to wait less than one second', () => {
    const check = createRateLimiter(1, 1000);
    check('a', 0);
    expect(check('a', 999)).toEqual({ ok: false, retryAfter: 1 });
  });

  it('does not count refused hits against the next window', () => {
    const check = createRateLimiter(1, 1000);
    check('a', 0);
    for (let i = 0; i < 10; i++) expect(check('a', 100 + i).ok).toBe(false);
    expect(check('a', 1000)).toEqual({ ok: true, retryAfter: 0 });
    expect(check('a', 1001).ok).toBe(false);
  });

  it('starts a fresh window exactly when the old one ends', () => {
    const check = createRateLimiter(1, 500);
    expect(check('a', 0).ok).toBe(true);
    expect(check('a', 499).ok).toBe(false);
    expect(check('a', 500).ok).toBe(true);
  });

  it('keeps separate counts per key', () => {
    const check = createRateLimiter(1, 1000);
    expect(check('a', 0).ok).toBe(true);
    expect(check('b', 0).ok).toBe(true);
    expect(check('a', 1).ok).toBe(false);
    expect(check('b', 1).ok).toBe(false);
  });

  it('keeps separate state per limiter', () => {
    const one = createRateLimiter(1, 1000);
    const two = createRateLimiter(1, 1000);
    expect(one('a', 0).ok).toBe(true);
    expect(two('a', 0).ok).toBe(true);
  });

  it('uses the real clock when no time is given', () => {
    const check = createRateLimiter(1, 60_000);
    expect(check('clock').ok).toBe(true);
    const refused = check('clock');
    expect(refused.ok).toBe(false);
    expect(refused.retryAfter).toBeGreaterThan(55);
    expect(refused.retryAfter).toBeLessThanOrEqual(60);
  });

  it('sweeps expired windows once it tracks 5000 keys, and keeps live ones', () => {
    const check = createRateLimiter(1, 1000);
    for (let i = 0; i < 4999; i++) check(`old-${i}`, 0);
    check('live', 1500);
    // 5000 keys tracked; the next hit sweeps the 4999 expired ones.
    expect(check('new', 1600).ok).toBe(true);
    expect(check('live', 1700).ok).toBe(false);
    // An old key was swept, so it starts over rather than reading its old window.
    expect(check('old-1', 1800).ok).toBe(true);
  });

  it('starts over when every tracked window is still live, rather than grow without bound', () => {
    const check = createRateLimiter(1, 60_000);
    for (let i = 0; i < 5000; i++) check(`k-${i}`, 0);
    expect(check('k-0', 1).ok).toBe(true);
  });
});

describe('clientIp', () => {
  it('takes the first address from x-forwarded-for', () => {
    expect(clientIp(h({ 'x-forwarded-for': '203.0.113.7, 10.0.0.1' }))).toBe('203.0.113.7');
  });

  it('trims whitespace around the first address', () => {
    expect(clientIp(h({ 'x-forwarded-for': '   198.51.100.2  ,10.0.0.1' }))).toBe('198.51.100.2');
  });

  it('falls back to x-real-ip when x-forwarded-for has no usable first entry', () => {
    expect(clientIp(h({ 'x-forwarded-for': ' , 10.0.0.1', 'x-real-ip': '192.0.2.9' }))).toBe('192.0.2.9');
  });

  it('uses x-real-ip when x-forwarded-for is absent', () => {
    expect(clientIp(h({ 'x-real-ip': ' 192.0.2.10 ' }))).toBe('192.0.2.10');
  });

  it('puts callers with no address header in one shared bucket', () => {
    expect(clientIp(h({}))).toBe('unknown');
    expect(clientIp(h({ 'x-real-ip': '   ' }))).toBe('unknown');
  });
});
