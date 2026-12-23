import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeGoogleCalendar } from '../../../../test/googleCalendar';

// Resend is mocked at the module boundary and Google at fetch: nothing here
// sends email or leaves the machine.
const { send } = vi.hoisted(() => ({ send: vi.fn() }));
vi.mock('resend', () => ({ Resend: class { emails = { send }; } }));

let google: ReturnType<typeof fakeGoogleCalendar>;
let book: typeof import('./route');
let change: typeof import('./change/route');
let sample: typeof import('./sample/route');

const FIRST = '2027-01-05T18:00:00.000Z';
const SECOND = '2027-01-05T18:30:00.000Z';
const SETTINGS = ['RESEND_API_KEY', 'BOOKING_NOTIFY_EMAIL', 'BOOKING_CALENDAR_URL', 'BOOKING_CALENDAR_SECRET'];
const good = { start: FIRST, name: 'Ada', email: 'ada@example.com', notes: 'Quotes', timeZone: 'America/Chicago', elapsed: 9000, contact_ref: '' };

let ip = 0;
const post = (body: unknown, from: string, path = '/api/booking') =>
  new Request(`https://preview.test${path}`, { method: 'POST', headers: { 'x-forwarded-for': from }, body: typeof body === 'string' ? body : JSON.stringify(body) });
const get = (path = '/api/booking', from = '203.0.113.1') => new Request(`https://preview.test${path}`, { headers: { 'x-forwarded-for': from } });
const mails = () => send.mock.calls.map(([mail]) => mail);
const mailTo = (address: string) => mails().find((m) => m.to[0] === address);
const calendarFileIn = (mail: { attachments: { content: string }[] }) => Buffer.from(mail.attachments[0].content, 'base64').toString().replace(/\r\n /g, '');
const failFor = (address: string) => send.mockImplementation(async (mail: { to: string[] }) => ({ error: mail.to[0] === address ? { message: 'refused' } : null }));

beforeEach(async () => {
  vi.useFakeTimers({ now: Date.parse('2026-12-23T23:00:00Z'), toFake: ['Date'] });
  google = fakeGoogleCalendar();
  vi.stubEnv('VERCEL_ENV', 'production');
  vi.stubEnv('RESEND_API_KEY', 're_test');
  vi.stubEnv('BOOKING_NOTIFY_EMAIL', 'me@example.com');
  vi.stubEnv('BOOKING_CALENDAR_URL', google.url);
  vi.stubEnv('BOOKING_CALENDAR_SECRET', google.secret);
  send.mockReset().mockResolvedValue({ data: { id: 'e' }, error: null });
  vi.spyOn(console, 'error').mockImplementation(() => {});
  vi.resetModules();
  [book, change, sample] = await Promise.all([import('./route'), import('./change/route'), import('./sample/route')]);
});

afterEach(() => {
  vi.useRealTimers();
});

const reserve = async (patch = {}, from = `198.51.100.${++ip % 250}`) => {
  const res = await book.POST(post({ ...good, ...patch }, from));
  return { status: res.status, body: await res.json() };
};
const alter = async (body: Record<string, unknown>) => {
  const res = await change.POST(post(body, '203.0.113.9', '/api/booking/change'));
  return { status: res.status, body: await res.json() };
};
const firstOpen = async () => (await (await book.GET(get())).json()).times[0];

describe('GET /api/booking', () => {
  it('lists the open times, without what is booked or already on my calendar', async () => {
    expect(await firstOpen()).toBe(FIRST);
    await reserve();
    expect(await firstOpen()).toBe(SECOND);
    google.add('dentist', SECOND, '2027-01-05T19:15:00.000Z');
    expect(await firstOpen()).toBe('2027-01-05T19:30:00.000Z');
  });

  it('answers 502 when the calendar is down', async () => {
    google.state.down = true;
    expect((await book.GET(get())).status).toBe(502);
  });

  it('answers 503 on the live site when a setting is missing, naming it only in the log', async () => {
    vi.stubEnv('BOOKING_CALENDAR_URL', 'https://example.com/nope');
    const res = await book.GET(get());
    expect(res.status).toBe(503);
    expect(JSON.stringify(await res.json())).not.toContain('BOOKING_');
    expect(console.error).toHaveBeenCalledWith('Booking: missing settings:', 'BOOKING_CALENDAR_URL');
  });

  it('limits one address', async () => {
    for (let i = 0; i < 60; i++) await book.GET(get('/api/booking', '192.0.2.1'));
    const res = await book.GET(get('/api/booking', '192.0.2.1'));
    expect(res.status).toBe(429);
    expect(Number(res.headers.get('Retry-After'))).toBeGreaterThan(0);
  });
});

describe('POST /api/booking', () => {
  it('puts the call on my calendar and emails both of us', async () => {
    const { status, body } = await reserve();
    expect(status).toBe(200);
    expect(body.booked).toMatchObject({ start: FIRST, name: 'Ada', meetingUrl: expect.stringMatching(/^https:\/\/meet\.google\.com\//) });

    const [event] = google.active();
    expect(event).toMatchObject({ summary: 'Free AI audit: Ada', start: { dateTime: FIRST }, end: { dateTime: SECOND } });
    expect(event.description).toContain('Notes: Quotes');

    const [mine, theirs] = mails();
    expect(mine).toMatchObject({ to: ['me@example.com'], replyTo: 'ada@example.com', from: 'mitchell-codes.com <bookings@mitchell-codes.com>' });
    expect(theirs).toMatchObject({ to: ['ada@example.com'], replyTo: 'me@example.com', from: 'Mitchell Thomas <bookings@mitchell-codes.com>' });
    for (const mail of [mine, theirs]) expect(mail.text).toContain(body.booked.meetingUrl);
    expect(theirs.text).toContain(`https://mitchell-codes.com/book/change#${body.booked.id}`);
    expect(theirs.attachments[0]).toMatchObject({ filename: 'invite.ics', contentType: 'text/calendar; charset=utf-8; method=REQUEST' });
    expect(calendarFileIn(theirs)).toContain('DTSTART:20270105T180000Z');
    expect(calendarFileIn(theirs)).not.toContain(`UID:${body.booked.id}`);
  });

  it('gives a time to one person when two ask at once', async () => {
    const both = await Promise.all([reserve(), reserve({ email: 'grace@example.com' })]);
    expect(both.map((r) => r.status).sort()).toEqual([200, 409]);
    expect(both.find((r) => r.status === 409)!.body).toMatchObject({ retime: true, error: expect.stringMatching(/just took/) });
    expect(google.active()).toHaveLength(1);
  });

  it('refuses a second call for the same email address', async () => {
    await reserve();
    expect(await reserve({ start: SECOND })).toMatchObject({ status: 409, body: { error: expect.stringMatching(/already has a call/) } });
  });

  it('stops a flood of new bookings', async () => {
    const times = (await (await book.GET(get())).json()).times;
    for (let i = 0; i < 20; i++) await reserve({ start: times[i], email: `a${i}@example.com` });
    expect(await reserve({ start: times[20] })).toMatchObject({ status: 409, body: { error: expect.stringMatching(/today/) } });
    for (let i = 0; i < 10; i++) await reserve({ email: '' }, '192.0.2.7');
    expect((await reserve({}, '192.0.2.7')).status).toBe(429);
  });

  it.each([
    ['a Friday', '2027-01-08T18:00:00.000Z'],
    ['before January 5', '2027-01-04T18:00:00.000Z'],
    ['5 PM', '2027-01-05T22:00:00.000Z'],
    ['a quarter past', '2027-01-05T18:15:00.000Z'],
    ['nonsense', 'tomorrow'],
  ])('refuses %s', async (_, start) => {
    expect(await reserve({ start })).toMatchObject({ status: 409, body: { retime: true } });
    expect(google.active()).toEqual([]);
  });

  it('answers 400 for a bad form or a stale page', async () => {
    expect((await reserve({ email: 'nope' })).status).toBe(400);
    expect((await reserve({ elapsed: undefined })).status).toBe(400);
    expect((await book.POST(post('not json', '192.0.2.3'))).status).toBe(400);
  });

  it('answers a bot as if nothing were wrong, and books nothing', async () => {
    expect(await reserve({ contact_ref: 'spam' })).toEqual({ status: 200, body: { dropped: true } });
    expect(google.fetchMock).not.toHaveBeenCalled();
    expect(send).not.toHaveBeenCalled();
  });

  it('retries an email that threw, under the same key', async () => {
    send.mockRejectedValueOnce(new Error('network'));
    expect((await reserve()).status).toBe(200);
    expect(send.mock.calls[0][1]).toEqual(send.mock.calls[1][1]);
  });

  it('answers 503 on the live site when a setting is missing', async () => {
    vi.stubEnv('BOOKING_CALENDAR_SECRET', '');
    expect((await reserve()).status).toBe(503);
  });
});

describe('a booking never looks confirmed when part of it failed', () => {
  it('the email to me: takes the call off again and never writes to the visitor', async () => {
    failFor('me@example.com');
    expect(await reserve()).toMatchObject({ status: 502, body: { error: expect.stringMatching(/nothing was booked/) } });
    expect(google.active()).toEqual([]);
    expect(mailTo('ada@example.com')).toBeUndefined();
  });

  it('the email to the visitor: takes the call off again and tells me why', async () => {
    failFor('ada@example.com');
    expect(await reserve()).toMatchObject({ status: 502, body: { error: expect.stringMatching(/could not send a confirmation to ada@example\.com, so nothing was booked/) } });
    expect(google.active()).toEqual([]);
    expect(mails().at(-1)).toMatchObject({ to: ['me@example.com'], subject: expect.stringMatching(/not booked/) });
  });

  it('the Meet link: takes the call off again and emails nobody', async () => {
    google.state.meetAfter = 99;
    expect((await reserve()).status).toBe(502);
    expect(google.active()).toEqual([]);
    expect(send).not.toHaveBeenCalled();
  });

  it('a reply that got lost after the call was added: takes the call off again', async () => {
    google.state.loseReply = true;
    expect(await reserve()).toMatchObject({ status: 502, body: { error: expect.stringMatching(/don't count on it/) } });
    expect(google.active()).toEqual([]);
    expect(send).not.toHaveBeenCalled();
  });

  it('the calendar: says so, even when the clean-up fails too', async () => {
    google.state.down = true;
    expect((await reserve()).status).toBe(502);
    expect(console.error).toHaveBeenCalledWith('Booking: clean-up failed:', expect.any(Error));
  });
});

describe('on a preview', () => {
  beforeEach(() => vi.stubEnv('VERCEL_ENV', 'preview'));

  it('shows the times and the confirmation before the settings are in, and does nothing', async () => {
    for (const name of SETTINGS) vi.stubEnv(name, '');
    const listed = await (await book.GET(get())).json();
    expect(listed.times[0]).toBe(FIRST);
    expect(listed.missing).toEqual(SETTINGS);
    expect((await reserve()).body).toMatchObject({ booked: { start: FIRST }, missing: SETTINGS });
    expect(send).not.toHaveBeenCalled();
    expect(google.fetchMock).not.toHaveBeenCalled();
  });

  it('marks its bookings as tests and links back to itself', async () => {
    await reserve();
    expect(google.active()[0].summary).toBe('[Test] Free AI audit: Ada');
    expect(mailTo('ada@example.com').text).toContain('https://preview.test/book/change#');
  });

  it('shows each email in the browser', async () => {
    for (const event of ['booked', 'moved', 'cancelled']) {
      for (const to of ['visitor', 'owner']) {
        const res = await sample.GET(get(`/api/booking/sample?event=${event}&to=${to}`));
        expect(res.headers.get('content-type')).toMatch(/text\/html/);
        expect(await res.text()).toContain('Ada Lovelace');
      }
    }
  });
});

it('hides the sample emails on the live site', async () => {
  expect((await sample.GET(get('/api/booking/sample'))).status).toBe(404);
});

describe('POST /api/booking/change', () => {
  let id: string;
  beforeEach(async () => {
    id = (await reserve()).body.booked.id;
    send.mockClear();
  });

  it('shows the call to whoever has the link', async () => {
    const { body } = await alter({ action: 'look', id });
    expect(body.booking).toEqual({ id, start: FIRST, name: 'Ada', email: 'ada@example.com', meetingUrl: expect.any(String) });
  });

  it('answers 404 for a wrong, malformed or missing link', async () => {
    for (const bad of ['0'.repeat(32), 'x', undefined]) expect((await alter({ action: 'look', id: bad })).status).toBe(404);
    expect((await change.POST(post('not json', '192.0.2.4'))).status).toBe(404);
  });

  it('cancels once, frees the time and tells both of us', async () => {
    expect(await alter({ action: 'cancel', id })).toEqual({ status: 200, body: { cancelled: true, emailed: true } });
    expect(mails().map((m) => m.to[0]).sort()).toEqual(['ada@example.com', 'me@example.com']);
    expect(calendarFileIn(mailTo('ada@example.com'))).toMatch(/METHOD:CANCEL[\s\S]*SEQUENCE:1/);
    expect((await alter({ action: 'cancel', id })).status).toBe(404);
    expect(await firstOpen()).toBe(FIRST);
  });

  it('moves the call and updates the same calendar entries', async () => {
    const { status, body } = await alter({ action: 'move', id, start: SECOND });
    expect(status).toBe(200);
    expect(body).toMatchObject({ emailed: true, booking: { id, start: SECOND } });
    expect(google.active()).toHaveLength(1);
    const file = calendarFileIn(mailTo('ada@example.com'));
    expect(file).toContain(`UID:${id.slice(0, 16)}@mitchell-codes.com`);
    expect(file).toContain('SEQUENCE:1');
    expect(mailTo('ada@example.com').text).toContain('from Tuesday, January 5, 12:00 PM CST');
  });

  it('says so when the change went through but the email did not', async () => {
    failFor('ada@example.com');
    expect(await alter({ action: 'cancel', id })).toMatchObject({ body: { cancelled: true, emailed: false } });
  });

  it('refuses to move to a time that is taken or not offered', async () => {
    await reserve({ start: SECOND, email: 'grace@example.com' });
    expect(await alter({ action: 'move', id, start: SECOND })).toMatchObject({ status: 409, body: { retime: true } });
    expect(await alter({ action: 'move', id, start: '2027-01-08T18:00:00.000Z' })).toMatchObject({ status: 409 });
  });

  it('answers 404 once the call has started, 400 for anything else, and 502 when the calendar is down', async () => {
    expect((await alter({ action: 'dance', id })).status).toBe(400);
    vi.setSystemTime(Date.parse('2027-01-05T18:01:00Z'));
    expect((await alter({ action: 'look', id })).status).toBe(404);
    google.state.down = true;
    expect((await alter({ action: 'look', id })).status).toBe(502);
  });

  it('needs the settings, and limits one address', async () => {
    vi.stubEnv('RESEND_API_KEY', '');
    expect((await alter({ action: 'look', id })).status).toBe(503);
    for (let i = 0; i < 30; i++) await alter({ action: 'look', id });
    expect((await alter({ action: 'look', id })).status).toBe(429);
  });
});
