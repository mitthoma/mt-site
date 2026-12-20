import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// Resend is mocked at the module boundary: nothing here sends email.
const { send, ctor } = vi.hoisted(() => {
  const send = vi.fn();
  const ctor = vi.fn();
  return { send, ctor };
});

vi.mock('resend', () => ({
  Resend: class {
    emails = { send };
    constructor(key: string) {
      ctor(key);
    }
  },
}));

type Route = typeof import('./route');
let POST: Route['POST'];

const good = { name: 'Ada Lovelace', email: 'ada@example.com', message: 'Hello there.', elapsed: 5000, contact_ref: '' };

function req(body: unknown, { ip = '203.0.113.1', raw }: { ip?: string; raw?: string } = {}) {
  return new Request('http://localhost/api/contact', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-forwarded-for': ip },
    body: raw ?? JSON.stringify(body),
  });
}

beforeEach(async () => {
  vi.stubEnv('RESEND_API_KEY', 're_test_key');
  send.mockReset().mockResolvedValue({ data: { id: 'email_123' }, error: null });
  ctor.mockReset();
  vi.spyOn(console, 'error').mockImplementation(() => {});
  // A fresh module per test gives a fresh rate limiter.
  vi.resetModules();
  ({ POST } = await import('./route'));
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('POST /api/contact — success', () => {
  it('sends one email through Resend and answers with its id', async () => {
    const res = await POST(req(good));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ success: true, id: 'email_123' });
    expect(ctor).toHaveBeenCalledWith('re_test_key');
    expect(send).toHaveBeenCalledTimes(1);
    const mail = send.mock.calls[0][0];
    expect(mail).toMatchObject({
      from: 'Portfolio Contact <onboarding@resend.dev>',
      to: ['mitthoma@gmail.com'],
      replyTo: 'ada@example.com',
      subject: 'Portfolio Contact from Ada Lovelace',
    });
    expect(mail.html).toContain('<strong>From:</strong> Ada Lovelace');
    expect(mail.html).toContain('<strong>Email:</strong> ada@example.com');
    expect(mail.html).toContain('Hello there.');
  });

  it('answers id null when Resend returns no data', async () => {
    send.mockResolvedValue({ data: null, error: null });
    const res = await POST(req(good));
    expect(await res.json()).toEqual({ success: true, id: null });
  });

  it('trims the name and message before sending', async () => {
    await POST(req({ ...good, name: '  Ada  ', message: '\n hi \n' }));
    const mail = send.mock.calls[0][0];
    expect(mail.subject).toBe('Portfolio Contact from Ada');
    expect(mail.html).toContain('<strong>From:</strong> Ada</p>');
    expect(mail.html).toMatch(/white-space: pre-wrap;">hi<\/p>/);
  });

  it('rejects an email with spaces around it (the form\'s email field strips them before sending)', async () => {
    const res = await POST(req({ ...good, email: ' ada@example.com ' }));
    expect(res.status).toBe(400);
    expect(send).not.toHaveBeenCalled();
  });

  it('escapes HTML in every field so a message cannot inject markup', async () => {
    await POST(req({ ...good, name: `<b>"Bob" & 'Co'</b>`, message: '<script>alert(1)</script>' }));
    const { html } = send.mock.calls[0][0];
    expect(html).toContain('&lt;b&gt;&quot;Bob&quot; &amp; &#39;Co&#39;&lt;/b&gt;');
    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
    expect(html).not.toContain('<script>');
  });

  it('cuts the subject line to 80 characters of the name', async () => {
    const name = 'N'.repeat(100);
    await POST(req({ ...good, name }));
    expect(send.mock.calls[0][0].subject).toBe(`Portfolio Contact from ${'N'.repeat(80)}`);
  });

  it('accepts fields exactly at their length limits', async () => {
    const email = `${'e'.repeat(254 - '@example.com'.length)}@example.com`;
    const res = await POST(req({ ...good, name: 'n'.repeat(100), email, message: 'm'.repeat(5000) }));
    expect(res.status).toBe(200);
  });

  it('accepts the form when it was open exactly three seconds', async () => {
    const res = await POST(req({ ...good, elapsed: 3000 }));
    expect(await res.json()).toEqual({ success: true, id: 'email_123' });
    expect(send).toHaveBeenCalled();
  });

  it('treats a whitespace-only honeypot as empty', async () => {
    const res = await POST(req({ ...good, contact_ref: '   ' }));
    expect(res.status).toBe(200);
    expect(send).toHaveBeenCalled();
  });
});

describe('POST /api/contact — bots', () => {
  it('pretends to succeed and sends nothing when the honeypot is filled', async () => {
    const res = await POST(req({ ...good, contact_ref: 'https://spam.example' }));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ success: true, id: null });
    expect(send).not.toHaveBeenCalled();
  });

  it('checks the honeypot before anything else in the body', async () => {
    const res = await POST(req({ contact_ref: 'x' }));
    expect(await res.json()).toEqual({ success: true, id: null });
  });

  it('pretends to succeed and sends nothing when the form was sent too fast', async () => {
    const res = await POST(req({ ...good, elapsed: 2999 }));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ success: true, id: null });
    expect(send).not.toHaveBeenCalled();
  });

  it.each([
    ['missing', undefined],
    ['a string', '5000'],
    ['NaN (sent as null by JSON)', null],
  ])('asks for a reload when elapsed is %s', async (_, elapsed) => {
    const res = await POST(req({ ...good, elapsed }));
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: 'Please reload the page and try again.' });
    expect(send).not.toHaveBeenCalled();
  });
});

describe('POST /api/contact — validation', () => {
  const invalid: [string, Record<string, unknown>][] = [
    ['name missing', { name: undefined }],
    ['email missing', { email: undefined }],
    ['message missing', { message: undefined }],
    ['name blank', { name: '   ' }],
    ['email blank', { email: ' ' }],
    ['message blank', { message: '\n\t' }],
    ['name not a string', { name: 42 }],
    ['email not a string', { email: ['a@b.co'] }],
    ['message not a string', { message: { text: 'hi' } }],
    ['name too long', { name: 'n'.repeat(101) }],
    ['email too long', { email: `${'e'.repeat(250)}@x.co` }],
    ['message too long', { message: 'm'.repeat(5001) }],
    ['email without @', { email: 'ada.example.com' }],
    ['email without a dot in the domain', { email: 'ada@example' }],
    ['email with a space', { email: 'ada @example.com' }],
  ];

  it.each(invalid)('answers 400 and sends nothing when %s', async (_, patch) => {
    const res = await POST(req({ ...good, ...patch }));
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: 'Name, a valid email, and a message are required' });
    expect(send).not.toHaveBeenCalled();
  });

  it('answers 400 for a body that is not JSON', async () => {
    const res = await POST(req(null, { raw: 'name=Ada' }));
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: 'Invalid request body' });
  });

  it('treats a JSON null body as empty and asks for a reload', async () => {
    const res = await POST(req(null, { raw: 'null' }));
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: 'Please reload the page and try again.' });
  });
});

describe('POST /api/contact — configuration and failures', () => {
  it('answers 503 and logs when RESEND_API_KEY is not set', async () => {
    vi.stubEnv('RESEND_API_KEY', '');
    const res = await POST(req(good));
    expect(res.status).toBe(503);
    expect(await res.json()).toEqual({ error: 'Contact form is not configured' });
    expect(console.error).toHaveBeenCalledWith('Contact form: RESEND_API_KEY is not set');
    expect(ctor).not.toHaveBeenCalled();
  });

  it('answers 500 when Resend reports an error, without leaking it', async () => {
    send.mockResolvedValue({ data: null, error: { name: 'validation_error', message: 'secret detail' } });
    const res = await POST(req(good));
    expect(res.status).toBe(500);
    expect(await res.json()).toEqual({ error: 'Failed to send email' });
    expect(console.error).toHaveBeenCalledWith('Resend error:', expect.objectContaining({ message: 'secret detail' }));
  });

  it('answers 500 when the Resend call throws', async () => {
    send.mockRejectedValue(new Error('network down'));
    const res = await POST(req(good));
    expect(res.status).toBe(500);
    expect(await res.json()).toEqual({ error: 'Failed to send email' });
    expect(console.error).toHaveBeenCalledWith('API error:', expect.any(Error));
  });
});

describe('POST /api/contact — rate limit', () => {
  it('allows five requests per address in ten minutes, then answers 429 with Retry-After', async () => {
    for (let i = 0; i < 5; i++) expect((await POST(req(good, { ip: '198.51.100.5' }))).status).toBe(200);
    const res = await POST(req(good, { ip: '198.51.100.5' }));
    expect(res.status).toBe(429);
    expect(Number(res.headers.get('Retry-After'))).toBeGreaterThan(590);
    expect(Number(res.headers.get('Retry-After'))).toBeLessThanOrEqual(600);
    expect((await res.json()).error).toMatch(/Too many messages/);
    expect(send).toHaveBeenCalledTimes(5);
  });

  it('counts requests that fail validation too, so probing is limited', async () => {
    for (let i = 0; i < 5; i++) await POST(req({}, { ip: '198.51.100.6' }));
    expect((await POST(req(good, { ip: '198.51.100.6' }))).status).toBe(429);
  });

  it('limits each address on its own', async () => {
    for (let i = 0; i < 5; i++) await POST(req(good, { ip: '198.51.100.7' }));
    expect((await POST(req(good, { ip: '198.51.100.7' }))).status).toBe(429);
    expect((await POST(req(good, { ip: '198.51.100.8' }))).status).toBe(200);
  });

  it('checks the limit before the configuration', async () => {
    vi.stubEnv('RESEND_API_KEY', '');
    for (let i = 0; i < 5; i++) expect((await POST(req(good, { ip: '198.51.100.9' }))).status).toBe(503);
    expect((await POST(req(good, { ip: '198.51.100.9' }))).status).toBe(429);
  });
});
