// @vitest-environment jsdom
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { haveReady } from '@/content/booking';
import { formatTime, HOURS } from '@/lib/booking';
import BookingForm from './BookingForm';
import ChangeBooking from './change/ChangeBooking';
import ChangeBookingPage, { metadata as changeMeta } from './change/page';
import BookPage, { metadata as bookMeta } from './page';

const JAN5 = '2027-01-05T18:00:00.000Z';
const JAN5B = '2027-01-05T18:30:00.000Z';
const JAN6 = '2027-01-06T18:00:00.000Z';
const FEB1 = '2027-02-01T18:00:00.000Z';
const ID = 'a'.repeat(32);
const call = { id: ID, start: JAN5, name: 'Ada', email: 'ada@example.com', meetingUrl: 'https://meet.google.com/abc' };

let clock = 1_000_000;
let zone: string = HOURS.timeZone;
/** answers by "METHOD path", or "action" for the change endpoint; the last one repeats */
let replies: Record<string, { status?: number; body: unknown }[]>;
const requests: { url: string; body: Record<string, unknown> | null }[] = [];

beforeEach(() => {
  clock = 1_000_000;
  zone = HOURS.timeZone;
  requests.length = 0;
  replies = { 'GET /api/booking': [{ body: { times: [JAN5, JAN5B, JAN6, FEB1] } }] };
  vi.spyOn(Date, 'now').mockImplementation(() => clock);
  const real = Intl.DateTimeFormat.prototype.resolvedOptions;
  vi.spyOn(Intl.DateTimeFormat.prototype, 'resolvedOptions').mockImplementation(function (this: Intl.DateTimeFormat) {
    return { ...real.call(this), timeZone: zone };
  });
  vi.stubGlobal('fetch', vi.fn(async (url: string, init?: RequestInit) => {
    const body = init?.body ? (JSON.parse(String(init.body)) as Record<string, unknown>) : null;
    requests.push({ url, body });
    const queue = replies[(body?.action as string) ?? `${init?.method ?? 'GET'} ${url}`];
    if (!queue) throw new TypeError('Failed to fetch');
    const { status = 200, body: reply } = queue.length > 1 ? queue.shift()! : queue[0];
    return new Response(typeof reply === 'string' ? reply : JSON.stringify(reply), { status });
  }));
});

afterEach(() => {
  window.location.hash = '';
});

const click = async (name: string | RegExp) => {
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name }));
  });
};
const type = (label: string | RegExp, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });

async function pickAndFill() {
  render(<BookingForm />);
  await screen.findByRole('group', { name: 'January 2027' });
  await click('1:00 PM');
  type('Name', 'Ada');
  type('Email', 'ada@example.com');
  type(/What eats your time/, 'Quotes');
  clock += 9000;
}
const submit = async () => {
  await act(async () => {
    fireEvent.submit(screen.getByRole('form', { name: 'Your details' }));
  });
};

describe('picking a time', () => {
  it('shows the first open day, and only open days can be picked', async () => {
    render(<BookingForm />);
    expect(screen.getByText('Loading open times…')).toBeInTheDocument();
    const month = await screen.findByRole('group', { name: 'January 2027' });
    const days = within(month).getAllByRole('button', { name: /open$/ });
    expect(days.map((d) => d.getAttribute('aria-label'))).toEqual(['Tuesday, January 5, 2 open', 'Wednesday, January 6, 1 open']);
    expect(days[0]).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('group', { name: 'Times on Tuesday, January 5' })).toHaveTextContent('1:00 PM1:30 PM');
    expect(screen.getByText('Eastern time, same as yours.')).toBeInTheDocument();
    expect(screen.queryByRole('form')).not.toBeInTheDocument();
  });

  it('changes the day and the month, and stops at the ends', async () => {
    render(<BookingForm />);
    await screen.findByRole('group', { name: 'January 2027' });
    await click(/January 6/);
    expect(screen.getByRole('group', { name: 'Times on Wednesday, January 6' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Earlier month' })).toBeDisabled();
    await click('Later month');
    expect(screen.getByRole('group', { name: 'February 2027' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Later month' })).toBeDisabled();
    await click(/February 1/);
    expect(screen.getByRole('group', { name: 'Times on Monday, February 1' })).toBeInTheDocument();
  });

  it("shows the visitor's own time with mine under it, on their own day", async () => {
    zone = 'Asia/Tokyo';
    render(<BookingForm />);
    const times = await screen.findByRole('group', { name: 'Times on Wednesday, January 6' });
    expect(within(times).getAllByRole('button')[0]).toHaveTextContent(`${formatTime(JAN5, zone)}1:00 PM EST`);
    expect(times).toHaveTextContent('Your time (Asia/Tokyo), with mine under it.');
  });

  it.each([
    ['the server error', { status: 503, body: { error: 'Booking is not set up yet.' } }, 'Booking is not set up yet.'],
    ['a plain message when there is none', { status: 500, body: 'oops' }, 'The calendar did not load.'],
  ])('shows %s, a way to write to me, and tries again', async (_, reply, text) => {
    replies['GET /api/booking'].unshift(reply);
    render(<BookingForm />);
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent(text);
    expect(within(alert).getByRole('link')).toHaveAttribute('href', '/#contact');
    await click('Try again');
    expect(await screen.findByRole('group', { name: 'January 2027' })).toBeInTheDocument();
  });

  it('says when the network fails, and when every time is taken', async () => {
    const saved = replies;
    replies = {};
    const { unmount } = render(<BookingForm />);
    expect(await screen.findByRole('alert')).toHaveTextContent('The calendar did not load.');
    unmount();
    replies = { ...saved, 'GET /api/booking': [{ body: { times: [] } }] };
    render(<BookingForm />);
    expect(await screen.findByText(/Every time in the next few weeks is taken/)).toBeInTheDocument();
  });
});

describe('booking', () => {
  it('sends the time, the details and the bot checks, then confirms with everything they need', async () => {
    zone = 'America/Chicago';
    replies['POST /api/booking'] = [{ body: { booked: call } }];
    render(<BookingForm />);
    await screen.findByRole('group', { name: 'January 2027' });
    await click(/12:00 PM/);
    type('Name', 'Ada');
    type('Email', 'ada@example.com');
    clock += 9000;
    await submit();

    expect(requests.at(-1)!.body).toEqual({ start: JAN5, name: 'Ada', email: 'ada@example.com', notes: '', timeZone: zone, elapsed: 9000, contact_ref: '' });
    const done = screen.getByRole('region', { name: "You're booked, Ada" });
    expect(screen.getByRole('heading', { name: "You're booked, Ada" })).toHaveFocus();
    for (const text of ['Tuesday, January 5', '12:00 PM CST, 30 minutes', '1:00 PM EST', 'Google Meet', 'ada@example.com', ...haveReady.items, haveReady.note]) expect(done).toHaveTextContent(text);
    expect(within(done).getByRole('link', { name: 'Join on Google Meet' })).toHaveAttribute('href', call.meetingUrl);
    expect(within(done).getByRole('link', { name: 'Move or cancel the call' })).toHaveAttribute('href', `/book/change#${ID}`);
  });

  it('shows Booking… and cannot be sent twice while the request is out', async () => {
    await pickAndFill();
    let finish!: (r: Response) => void;
    vi.mocked(fetch).mockReturnValueOnce(new Promise<Response>((r) => (finish = r)));
    await submit();
    expect(screen.getByRole('button', { name: /Booking…/ })).toBeDisabled();
    const count = vi.mocked(fetch).mock.calls.length;
    await submit();
    expect(vi.mocked(fetch).mock.calls).toHaveLength(count);
    await act(async () => finish(new Response(JSON.stringify({ booked: call }))));
    expect(screen.getByRole('heading', { name: "You're booked, Ada" })).toBeInTheDocument();
  });

  it('asks for another time when someone was faster, with fresh times and the details kept', async () => {
    await pickAndFill();
    replies['POST /api/booking'] = [{ status: 409, body: { error: 'Someone just took that time. Pick another one.', retime: true } }];
    replies['GET /api/booking'] = [{ body: { times: [JAN5B, JAN6] } }];
    await submit();
    expect(screen.getByText('Someone just took that time. Pick another one.')).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole('button', { name: '1:00 PM' })).not.toBeInTheDocument());
    await click('1:30 PM');
    expect(screen.queryByText(/Someone just took/)).not.toBeInTheDocument();
    expect(screen.getByLabelText('Name')).toHaveValue('Ada');
  });

  it.each([
    ['an error from the server', [{ status: 502, body: { error: 'Nothing was booked.' } }], 'Nothing was booked.'],
    ['a broken reply', [{ status: 200, body: 'hm' }], /please don't count on it/],
    ['no reply', undefined, /please don't count on it/],
    ['a dropped bot', [{ body: { dropped: true } }], /please don't count on it/],
  ])('never looks booked after %s', async (_, reply, text) => {
    await pickAndFill();
    if (reply) replies['POST /api/booking'] = reply;
    await submit();
    expect(screen.getByText(text)).toBeInTheDocument();
    expect(screen.queryByText(/You're booked/)).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Book this time' })).toBeEnabled();
  });

  it('says it is only a preview while settings are missing', async () => {
    replies['GET /api/booking'] = [{ body: { times: [JAN5], missing: ['RESEND_API_KEY'] } }];
    replies['POST /api/booking'] = [{ body: { booked: call, missing: ['RESEND_API_KEY'] } }];
    await pickAndFill();
    expect(screen.getByText(/nothing here is booked for real.*RESEND_API_KEY/)).toBeInTheDocument();
    await submit();
    expect(screen.getByText(/nothing was booked and no email went out/)).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Move or cancel the call' })).not.toBeInTheDocument();
  });
});

describe('moving or cancelling', () => {
  const open = async () => {
    window.location.hash = ID;
    replies.look ??= [{ body: { booking: call } }];
    await act(async () => {
      render(<ChangeBooking />);
    });
  };

  it('needs the link from the email', async () => {
    await act(async () => {
      render(<ChangeBooking />);
    });
    expect(screen.getByRole('alert')).toHaveTextContent('Open this page from the link in your confirmation email.');
  });

  it('says when the link is dead or the server cannot be reached', async () => {
    replies.look = [{ status: 404, body: { error: 'This link no longer matches a booking.' } }];
    await open();
    expect(screen.getByRole('alert')).toHaveTextContent('no longer matches');
    replies.look = [{ status: 500, body: 'x' }];
    await act(async () => {
      window.dispatchEvent(new Event('hashchange'));
    });
    expect(screen.getByRole('alert')).toHaveTextContent('That did not go through.');
  });

  it('asks before it cancels, and can keep the call', async () => {
    replies.cancel = [{ body: { cancelled: true, emailed: true } }];
    await open();
    await click('Cancel the call');
    await click('Keep it');
    expect(requests.some((r) => r.body?.action === 'cancel')).toBe(false);
    await click('Cancel the call');
    await click('Yes, cancel it');
    expect(requests.at(-1)!.body).toEqual({ action: 'cancel', id: ID });
    expect(screen.getByRole('heading', { name: 'Your call is cancelled' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Book a new time' })).toHaveAttribute('href', '/book');
  });

  it('is honest when the cancel worked but its email did not', async () => {
    replies.cancel = [{ body: { cancelled: true, emailed: false } }];
    await open();
    await click('Cancel the call');
    await click('Yes, cancel it');
    expect(screen.getByText(/did not send, so take it off your calendar yourself/)).toBeInTheDocument();
  });

  it('moves the call to a new time', async () => {
    replies.move = [{ body: { booking: { ...call, start: JAN6 }, emailed: false } }];
    await open();
    await click('Pick a new time');
    await click(/January 6/);
    await click('1:00 PM');
    await click(/Move it to Wednesday, January 6, 1:00 PM EST/);
    expect(requests.at(-1)!.body).toEqual({ action: 'move', id: ID, start: JAN6 });
    expect(screen.getByRole('heading', { name: 'Your call has a new time' })).toBeInTheDocument();
    expect(screen.getByText(/the email to ada@example.com did not send/)).toBeInTheDocument();
  });

  it('keeps the call and asks for another time when the new one is gone', async () => {
    replies.move = [{ status: 409, body: { error: 'Someone just took that time.', retime: true } }];
    await open();
    await click('Pick a new time');
    await click('1:30 PM');
    await click(/^Move it to/);
    expect(screen.getByText('Someone just took that time.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Move it to/ })).not.toBeInTheDocument();
    await click('Keep the time I have');
    expect(screen.getByRole('button', { name: 'Pick a new time' })).toBeInTheDocument();
  });

  it('shows a plain error when the request fails', async () => {
    await open();
    await click('Cancel the call');
    await click('Yes, cancel it');
    expect(screen.getByText('That did not go through. Please try again.')).toBeInTheDocument();
  });
});

describe('the pages', () => {
  it('have their heading, and only the booking page is for search engines', async () => {
    await act(async () => {
      render(<BookPage />);
    });
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Book your free AI audit');
    expect(bookMeta.alternates?.canonical).toBe('/book');
    expect(changeMeta.robots).toEqual({ index: false, follow: false });
  });

  it('show the change page', async () => {
    await act(async () => {
      render(<ChangeBookingPage />);
    });
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Your call');
  });
});
