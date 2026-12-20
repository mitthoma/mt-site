/**
 * Fixed-window rate limit kept in memory.
 *
 * Good enough for one contact form. Each serverless instance keeps its own
 * counts and loses them on a cold start, so the real ceiling is "limit per
 * instance", not "limit per IP". If the form ever gets real abuse, move this
 * to a shared store.
 */

export interface RateLimit {
  /** true when the caller is still under the limit (and this hit was counted) */
  ok: boolean;
  /** seconds until the caller's window resets; 0 when ok */
  retryAfter: number;
}

interface Window {
  start: number;
  count: number;
}

// Past this many tracked keys, expired windows are swept on the next hit.
const SWEEP_AT = 5000;

export function createRateLimiter(limit: number, windowMs: number) {
  const hits = new Map<string, Window>();

  return function check(key: string, now: number = Date.now()): RateLimit {
    if (hits.size >= SWEEP_AT) {
      hits.forEach((w, k) => {
        if (now - w.start >= windowMs) hits.delete(k);
      });
      // Still full of live windows: start over rather than grow without bound.
      if (hits.size >= SWEEP_AT) hits.clear();
    }

    const w = hits.get(key);
    if (!w || now - w.start >= windowMs) {
      hits.set(key, { start: now, count: 1 });
      return { ok: true, retryAfter: 0 };
    }
    if (w.count >= limit) {
      return { ok: false, retryAfter: Math.max(1, Math.ceil((w.start + windowMs - now) / 1000)) };
    }
    w.count += 1;
    return { ok: true, retryAfter: 0 };
  };
}

/** The caller's IP as Vercel reports it. Falls back to one shared bucket. */
export function clientIp(headers: Headers): string {
  const forwarded = headers.get('x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim();
    if (first) return first;
  }
  return headers.get('x-real-ip')?.trim() || 'unknown';
}
