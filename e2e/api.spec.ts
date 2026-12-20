import { expect, test } from '@playwright/test';

// The real /api/contact on the production server. Every request here stops
// before Resend (bad input, bot checks, rate limit), so nothing is sent.
// Each test speaks from its own address, so the per-address limit of five
// sends in ten minutes never carries over between tests or retries.

const freshIp = () => `10.${(Math.random() * 255) | 0}.${(Math.random() * 255) | 0}.${(Math.random() * 255) | 0}`;
const good = { name: 'Ada', email: 'ada@example.com', message: 'Hi', elapsed: 5000, contact_ref: '' };

test.describe('POST /api/contact', () => {
  test('answers 400 for a body that is not JSON', async ({ request }) => {
    const res = await request.post('/api/contact', { headers: { 'x-forwarded-for': freshIp(), 'content-type': 'application/json' }, data: Buffer.from('name=Ada') });
    expect(res.status()).toBe(400);
    expect(await res.json()).toEqual({ error: 'Invalid request body' });
  });

  test('asks for a reload when the form timer is missing', async ({ request }) => {
    const res = await request.post('/api/contact', { headers: { 'x-forwarded-for': freshIp() }, data: { ...good, elapsed: undefined } });
    expect(res.status()).toBe(400);
    expect(await res.json()).toEqual({ error: 'Please reload the page and try again.' });
  });

  test('pretends to succeed for a filled honeypot', async ({ request }) => {
    const res = await request.post('/api/contact', { headers: { 'x-forwarded-for': freshIp() }, data: { ...good, contact_ref: 'bot' } });
    expect(res.status()).toBe(200);
    expect(await res.json()).toEqual({ success: true, id: null });
  });

  test('pretends to succeed for a form sent too fast', async ({ request }) => {
    const res = await request.post('/api/contact', { headers: { 'x-forwarded-for': freshIp() }, data: { ...good, elapsed: 120 } });
    expect(res.status()).toBe(200);
    expect(await res.json()).toEqual({ success: true, id: null });
  });

  for (const [why, patch] of [
    ['a missing name', { name: '' }],
    ['a bad email', { email: 'nope' }],
    ['a message over 5000 characters', { message: 'x'.repeat(5001) }],
  ] as const) {
    test(`answers 400 for ${why}`, async ({ request }) => {
      const res = await request.post('/api/contact', { headers: { 'x-forwarded-for': freshIp() }, data: { ...good, ...patch } });
      expect(res.status()).toBe(400);
      expect(await res.json()).toEqual({ error: 'Name, a valid email, and a message are required' });
    });
  }

  test('limits one address to five requests in ten minutes', async ({ request }) => {
    const ip = freshIp();
    // Honeypot requests count against the limit but never reach Resend.
    for (let i = 0; i < 5; i++) {
      const ok = await request.post('/api/contact', { headers: { 'x-forwarded-for': ip }, data: { ...good, contact_ref: 'bot' } });
      expect(ok.status()).toBe(200);
    }
    const res = await request.post('/api/contact', { headers: { 'x-forwarded-for': ip }, data: { ...good, contact_ref: 'bot' } });
    expect(res.status()).toBe(429);
    expect(Number(res.headers()['retry-after'])).toBeGreaterThan(500);
    expect((await res.json()).error).toMatch(/Too many messages/);
    // Another address is unaffected.
    const other = await request.post('/api/contact', { headers: { 'x-forwarded-for': freshIp() }, data: { ...good, contact_ref: 'bot' } });
    expect(other.status()).toBe(200);
  });

  test('does not answer GET', async ({ request }) => {
    const res = await request.get('/api/contact');
    expect(res.status()).toBe(405);
  });
});

test.describe('feeds and crawler files', () => {
  test('RSS is served as RSS, with the channel and its self link', async ({ request }) => {
    const res = await request.get('/blog/rss.xml');
    expect(res.status()).toBe(200);
    expect(res.headers()['content-type']).toBe('application/rss+xml; charset=utf-8');
    const xml = await res.text();
    expect(xml).toMatch(/^<\?xml version="1.0" encoding="UTF-8"\?>/);
    expect(xml).toContain('<title>Mitchell Thomas — Blog</title>');
    expect(xml).toContain('<atom:link href="https://mitchell-codes.com/blog/rss.xml" rel="self"');
    expect(xml.trim().endsWith('</rss>')).toBe(true);
  });

  test('the sitemap lists every public page', async ({ request }) => {
    const res = await request.get('/sitemap.xml');
    expect(res.status()).toBe(200);
    const xml = await res.text();
    for (const path of ['', '/blog', '/now', '/work', '/work/pq-tracker', '/work/nightshift', '/work/datacentersnearme', '/work/grounded']) {
      expect(xml).toContain(`<loc>https://mitchell-codes.com${path}</loc>`);
    }
    expect(xml).not.toContain('coming-soon');
  });

  test('robots.txt allows the site, keeps crawlers off the API and names the sitemap', async ({ request }) => {
    const text = await (await request.get('/robots.txt')).text();
    expect(text).toContain('User-Agent: *');
    expect(text).toContain('Allow: /');
    expect(text).toContain('Disallow: /api/');
    expect(text).toContain('Sitemap: https://mitchell-codes.com/sitemap.xml');
  });

  for (const path of ['/opengraph-image', '/work/pq-tracker/opengraph-image', '/work/grounded/opengraph-image']) {
    test(`${path} is a PNG`, async ({ request }) => {
      const res = await request.get(path);
      expect(res.status()).toBe(200);
      expect(res.headers()['content-type']).toBe('image/png');
      const body = await res.body();
      expect(body.subarray(1, 4).toString()).toBe('PNG');
    });
  }

  for (const path of ['/favicon.ico', '/images/icon.svg', '/images/site.webmanifest']) {
    test(`${path} is served`, async ({ request }) => {
      expect((await request.get(path)).status()).toBe(200);
    });
  }

  test('unknown addresses answer 404', async ({ request }) => {
    for (const path of ['/nope', '/work/nope', '/blog/nope', '/api/nope']) {
      expect((await request.get(path)).status(), path).toBe(404);
    }
  });
});
