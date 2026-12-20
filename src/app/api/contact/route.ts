import { NextResponse } from 'next/server';
import { Resend } from 'resend';
import { checkContact, contactEmail } from '@/lib/contact';
import { clientIp, createRateLimiter } from '@/lib/rateLimit';

// The rules for what gets sent are in src/lib/contact.ts. This file is the
// I/O around them: the rate limit, the API key, the request and Resend.

// 5 sends per IP per 10 minutes, per serverless instance (see rateLimit.ts).
const limited = createRateLimiter(5, 10 * 60 * 1000);

// Resend is constructed per request so the build does not require RESEND_API_KEY
// (page-data collection imports this module at build time).
function getResend() {
  const key = process.env.RESEND_API_KEY;
  if (!key) return null;
  return new Resend(key);
}

export async function POST(request: Request) {
  const rate = limited(clientIp(request.headers));
  if (!rate.ok) {
    return NextResponse.json(
      { error: 'Too many messages from your connection. Give it a few minutes and try again.' },
      { status: 429, headers: { 'Retry-After': String(rate.retryAfter) } }
    );
  }

  const resend = getResend();
  if (!resend) {
    console.error('Contact form: RESEND_API_KEY is not set');
    return NextResponse.json({ error: 'Contact form is not configured' }, { status: 503 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
  }

  const check = checkContact(body);
  switch (check.kind) {
    case 'drop':
      return NextResponse.json({ success: true, id: null });
    case 'reload':
      return NextResponse.json({ error: 'Please reload the page and try again.' }, { status: 400 });
    case 'invalid':
      return NextResponse.json({ error: 'Name, a valid email, and a message are required' }, { status: 400 });
  }

  try {
    const { data, error } = await resend.emails.send(contactEmail(check.message));

    if (error) {
      console.error('Resend error:', error);
      return NextResponse.json({ error: 'Failed to send email' }, { status: 500 });
    }

    return NextResponse.json({ success: true, id: data?.id ?? null });
  } catch (err) {
    console.error('API error:', err);
    return NextResponse.json({ error: 'Failed to send email' }, { status: 500 });
  }
}
