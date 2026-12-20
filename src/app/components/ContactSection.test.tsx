// @vitest-environment jsdom
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import ContactSection from './ContactSection';

// The form's clock is Date.now(): it starts when the form mounts.
let clock = 1_000_000;
let fetchMock: ReturnType<typeof vi.fn>;

beforeEach(() => {
  clock = 1_000_000;
  vi.spyOn(Date, 'now').mockImplementation(() => clock);
  fetchMock = vi.fn();
  vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

function fill({ name = 'Ada', email = 'ada@example.com', message = 'Hello' } = {}) {
  fireEvent.change(screen.getByLabelText('Name'), { target: { value: name } });
  fireEvent.change(screen.getByLabelText('Email'), { target: { value: email } });
  fireEvent.change(screen.getByLabelText('Message'), { target: { value: message } });
}

const send = () => screen.getByRole('button', { name: /Send message|Sending/ });
const status = () => screen.getByRole('status');

async function submitAfter(ms: number) {
  clock += ms;
  await act(async () => {
    fireEvent.submit(send().closest('form')!);
  });
}

describe('ContactSection', () => {
  it('has a labelled section, three required fields with limits, and a send button', () => {
    render(<ContactSection />);
    expect(screen.getByRole('region', { name: 'Get in touch' })).toBeInTheDocument();
    const name = screen.getByLabelText('Name');
    const email = screen.getByLabelText('Email');
    const message = screen.getByLabelText('Message');
    expect(name).toBeRequired();
    expect(name).toHaveAttribute('maxlength', '100');
    expect(name).toHaveAttribute('autocomplete', 'name');
    expect(email).toBeRequired();
    expect(email).toHaveAttribute('type', 'email');
    expect(email).toHaveAttribute('maxlength', '254');
    expect(message).toBeRequired();
    expect(message).toHaveAttribute('maxlength', '5000');
    expect(send()).toHaveAttribute('type', 'submit');
    expect(status()).toBeEmptyDOMElement();
  });

  it('hides the honeypot from people and from the tab order', () => {
    const { container } = render(<ContactSection />);
    const trap = container.querySelector<HTMLInputElement>('input[name="contact_ref"]')!;
    expect(trap).toHaveAttribute('tabindex', '-1');
    expect(trap.closest('[aria-hidden="true"]')).not.toBeNull();
    expect(trap.value).toBe('');
  });

  it('refuses to send in the first three seconds, without calling the server', async () => {
    render(<ContactSection />);
    fill();
    await submitAfter(2999);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(status()).toHaveTextContent('That was quick. Give it a couple of seconds and send again.');
  });

  it('posts the fields, how long the form was open and the empty honeypot as JSON', async () => {
    fetchMock.mockResolvedValue(json(200, { success: true, id: 'x' }));
    render(<ContactSection />);
    fill({ name: 'Ada', email: 'ada@example.com', message: 'Hi there' });
    await submitAfter(4500);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('/api/contact');
    expect(init.method).toBe('POST');
    expect(init.headers).toEqual({ 'Content-Type': 'application/json' });
    expect(JSON.parse(init.body)).toEqual({
      name: 'Ada',
      email: 'ada@example.com',
      message: 'Hi there',
      elapsed: 4500,
      contact_ref: '',
    });
  });

  it('sends whatever a bot typed into the honeypot, so the server can drop it', async () => {
    fetchMock.mockResolvedValue(json(200, { success: true, id: null }));
    const { container } = render(<ContactSection />);
    fill();
    fireEvent.change(container.querySelector('input[name="contact_ref"]')!, { target: { value: 'spam' } });
    await submitAfter(5000);
    expect(JSON.parse(fetchMock.mock.calls[0][1].body).contact_ref).toBe('spam');
  });

  it('shows Sending… and disables the button while the request is out', async () => {
    let finish!: (r: Response) => void;
    fetchMock.mockReturnValue(new Promise<Response>((r) => (finish = r)));
    render(<ContactSection />);
    fill();
    await submitAfter(5000);
    expect(send()).toBeDisabled();
    expect(send()).toHaveTextContent('Sending…');
    await act(async () => finish(json(200, { success: true })));
    expect(send()).toBeEnabled();
    expect(send()).toHaveTextContent('Send message');
  });

  it('confirms and clears the form when the message is sent', async () => {
    fetchMock.mockResolvedValue(json(200, { success: true, id: 'x' }));
    render(<ContactSection />);
    fill();
    await submitAfter(5000);
    expect(status()).toHaveTextContent("Message sent. I'll be in touch.");
    expect(screen.getByLabelText('Name')).toHaveValue('');
    expect(screen.getByLabelText('Email')).toHaveValue('');
    expect(screen.getByLabelText('Message')).toHaveValue('');
  });

  it.each([429, 400])('shows the server message for a %i', async (code) => {
    fetchMock.mockResolvedValue(json(code, { error: `Server says ${code}` }));
    render(<ContactSection />);
    fill();
    await submitAfter(5000);
    expect(status()).toHaveTextContent(`Server says ${code}`);
    // The typed message is kept so it can be sent again.
    expect(screen.getByLabelText('Message')).toHaveValue('Hello');
  });

  it.each([
    ['a 429 whose body is not JSON', () => new Response('nope', { status: 429 })],
    ['a 400 whose error is not text', () => json(400, { error: { code: 1 } })],
    ['a 500, even with a message', () => json(500, { error: 'internal detail' })],
    ['a 503', () => json(503, { error: 'Contact form is not configured' })],
  ])('shows the generic error for %s', async (_, response) => {
    fetchMock.mockResolvedValue(response());
    render(<ContactSection />);
    fill();
    await submitAfter(5000);
    expect(status()).toHaveTextContent('That did not send. Please try again.');
  });

  it('shows the generic error and logs when the network fails', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));
    render(<ContactSection />);
    fill();
    await submitAfter(5000);
    expect(status()).toHaveTextContent('That did not send. Please try again.');
    expect(log).toHaveBeenCalledWith('Error submitting form:', expect.any(TypeError));
  });

  it('can send again after an error, and the error clears', async () => {
    fetchMock.mockResolvedValueOnce(json(500, {})).mockResolvedValueOnce(json(200, { success: true }));
    render(<ContactSection />);
    fill();
    await submitAfter(5000);
    expect(status()).toHaveTextContent('That did not send.');
    await submitAfter(1000);
    expect(status()).toHaveTextContent('Message sent.');
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('marks the status as an error only while it shows one', async () => {
    fetchMock.mockResolvedValueOnce(json(500, {})).mockResolvedValueOnce(json(200, {}));
    render(<ContactSection />);
    fill();
    await submitAfter(5000);
    expect(status()).toHaveClass('statusError');
    await submitAfter(1000);
    expect(status()).not.toHaveClass('statusError');
  });
});
