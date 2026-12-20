import { describe, expect, it } from 'vitest';
import { CONTACT_MAX, HONEYPOT_FIELD, MIN_ELAPSED_MS, checkContact, contactEmail } from './contact';

const good = { name: 'Ada Lovelace', email: 'ada@example.com', message: 'Hello there.', elapsed: 5000, contact_ref: '' };

describe('checkContact', () => {
  it('passes a good message through, trimmed', () => {
    expect(checkContact({ ...good, name: '  Ada ', message: '\n hi \n' })).toEqual({
      kind: 'send',
      message: { name: 'Ada', email: 'ada@example.com', message: 'hi' },
    });
  });

  it('drops a filled honeypot before looking at anything else', () => {
    expect(checkContact({ [HONEYPOT_FIELD]: 'x' })).toEqual({ kind: 'drop' });
  });

  it('ignores a whitespace-only honeypot', () => {
    expect(checkContact({ ...good, contact_ref: '  ' }).kind).toBe('send');
  });

  it('drops a form sent sooner than the minimum, and sends one at exactly the minimum', () => {
    expect(checkContact({ ...good, elapsed: MIN_ELAPSED_MS - 1 })).toEqual({ kind: 'drop' });
    expect(checkContact({ ...good, elapsed: MIN_ELAPSED_MS }).kind).toBe('send');
  });

  it.each([
    ['missing', undefined],
    ['a string', '5000'],
    ['null', null],
    ['infinite', Infinity],
  ])('asks for a reload when elapsed is %s', (_, elapsed) => {
    expect(checkContact({ ...good, elapsed })).toEqual({ kind: 'reload' });
  });

  it('treats a null or missing body as empty', () => {
    expect(checkContact(null)).toEqual({ kind: 'reload' });
    expect(checkContact(undefined)).toEqual({ kind: 'reload' });
  });

  it.each([
    ['name blank', { name: ' ' }],
    ['email not a string', { email: 1 }],
    ['message missing', { message: undefined }],
    ['name too long', { name: 'n'.repeat(CONTACT_MAX.name + 1) }],
    ['message too long', { message: 'm'.repeat(CONTACT_MAX.message + 1) }],
    ['email too long', { email: `${'e'.repeat(CONTACT_MAX.email)}@x.co` }],
    ['email with spaces around it', { email: ' ada@example.com ' }],
    ['email without a domain dot', { email: 'ada@example' }],
  ])('refuses a message with %s', (_, patch) => {
    expect(checkContact({ ...good, ...patch })).toEqual({ kind: 'invalid' });
  });

  it('accepts fields exactly at their limits', () => {
    const email = `${'e'.repeat(CONTACT_MAX.email - '@example.com'.length)}@example.com`;
    const check = checkContact({ ...good, name: 'n'.repeat(CONTACT_MAX.name), email, message: 'm'.repeat(CONTACT_MAX.message) });
    expect(check.kind).toBe('send');
  });
});

describe('contactEmail', () => {
  const msg = { name: 'Ada', email: 'ada@example.com', message: 'Hi.' };

  it('goes to the owner from the Resend sender, with replies to the person who wrote', () => {
    expect(contactEmail(msg)).toMatchObject({
      from: 'Portfolio Contact <onboarding@resend.dev>',
      to: ['mitthoma@gmail.com'],
      replyTo: 'ada@example.com',
      subject: 'Portfolio Contact from Ada',
    });
  });

  it('cuts the subject to 80 characters of the name', () => {
    expect(contactEmail({ ...msg, name: 'N'.repeat(100) }).subject).toBe(`Portfolio Contact from ${'N'.repeat(80)}`);
  });

  it('escapes every field in the HTML', () => {
    const { html } = contactEmail({ name: `<b>"Bob" & 'Co'</b>`, email: 'a&b@example.com', message: '<script>x</script>' });
    expect(html).toContain('<strong>From:</strong> &lt;b&gt;&quot;Bob&quot; &amp; &#39;Co&#39;&lt;/b&gt;');
    expect(html).toContain('<strong>Email:</strong> a&amp;b@example.com');
    expect(html).toContain('&lt;script&gt;x&lt;/script&gt;');
    expect(html).not.toContain('<script>');
  });
});
