/**
 * The contact form's rules and the email it produces. Shared by the form
 * (src/app/components/ContactSection.tsx) and the endpoint
 * (src/app/api/contact/route.ts), so the two cannot drift apart. No I/O here:
 * the route does the rate limit, reads the key and talks to Resend.
 */

/** Longest accepted value per field. The form sets the same maxLength. */
export const CONTACT_MAX = { name: 100, email: 254, message: 5000 } as const;

/** Bot check: a form sent sooner than this after it appeared is dropped. */
export const MIN_ELAPSED_MS = 3000;

/** Bot check: the name of the field people never see and bots fill in. */
export const HONEYPOT_FIELD = 'contact_ref';

export const CONTACT_FROM = 'Portfolio Contact <onboarding@resend.dev>'; // Resend verified domain
export const CONTACT_TO = 'mitthoma@gmail.com';

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export interface ContactMessage {
  name: string;
  email: string;
  message: string;
}

/**
 * What to do with a submitted body:
 *  - `send`: a valid message, trimmed;
 *  - `drop`: a bot (honeypot filled, or sent too fast). Answer as if it
 *    worked so it has nothing to tune against, and send nothing;
 *  - `reload`: the form's timing is missing, so the page is stale or forged;
 *  - `invalid`: a field is missing, blank, too long, or not an email.
 */
export type ContactCheck =
  | { kind: 'send'; message: ContactMessage }
  | { kind: 'drop' }
  | { kind: 'reload' }
  | { kind: 'invalid' };

/** Checks a parsed JSON body, in this order: honeypot, timing, fields. */
export function checkContact(body: unknown): ContactCheck {
  const fields = (body ?? {}) as Record<string, unknown>;
  const { name, email, message, elapsed } = fields;

  const trap = fields[HONEYPOT_FIELD];
  if (typeof trap === 'string' && trap.trim() !== '') return { kind: 'drop' };
  if (typeof elapsed !== 'number' || !Number.isFinite(elapsed)) return { kind: 'reload' };
  if (elapsed < MIN_ELAPSED_MS) return { kind: 'drop' };

  if (
    typeof name !== 'string' || typeof email !== 'string' || typeof message !== 'string' ||
    !name.trim() || !email.trim() || !message.trim() ||
    name.length > CONTACT_MAX.name || email.length > CONTACT_MAX.email || message.length > CONTACT_MAX.message ||
    !EMAIL_RE.test(email)
  ) {
    return { kind: 'invalid' };
  }

  return { kind: 'send', message: { name: name.trim(), email: email.trim(), message: message.trim() } };
}

export function escapeHtml(s: string) {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** The email Resend sends for one message. Every field is escaped in the HTML. */
export function contactEmail({ name, email, message }: ContactMessage) {
  return {
    from: CONTACT_FROM,
    to: [CONTACT_TO],
    replyTo: email,
    subject: `Portfolio Contact from ${name.slice(0, 80)}`,
    html: `
        <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #70e6ff; border-bottom: 2px solid #70e6ff; padding-bottom: 10px;">
            New Contact Form Submission
          </h2>

          <div style="margin: 20px 0;">
            <p style="margin: 10px 0;"><strong>From:</strong> ${escapeHtml(name)}</p>
            <p style="margin: 10px 0;"><strong>Email:</strong> ${escapeHtml(email)}</p>
          </div>

          <div style="background: #f5f5f5; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <p style="margin: 0;"><strong>Message:</strong></p>
            <p style="margin: 10px 0; white-space: pre-wrap;">${escapeHtml(message)}</p>
          </div>

          <hr style="border: none; border-top: 1px solid #ddd; margin: 20px 0;" />

          <p style="color: #666; font-size: 14px;">
            This message was sent from your portfolio contact form.
          </p>
        </div>
      `,
  };
}
