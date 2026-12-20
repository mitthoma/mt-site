import type { Page, Request } from '@playwright/test';
import { expect, test } from './fixtures';

// The form is tested against a stand-in for /api/contact (page.route), so no
// email is ever sent. The real route's checks are covered in api.spec.ts.

type Reply = { status: number; body?: unknown } | 'abort';

async function answerWith(page: Page, reply: Reply) {
  const seen: Request[] = [];
  await page.route('**/api/contact', async (route) => {
    seen.push(route.request());
    if (reply === 'abort') return route.abort('failed');
    await route.fulfill({ status: reply.status, contentType: 'application/json', body: JSON.stringify(reply.body ?? {}) });
  });
  return seen;
}

async function openForm(page: Page) {
  // A controllable clock: the form refuses sends in its first three seconds.
  await page.clock.install();
  await page.goto('/');
  const form = page.locator('#contact form');
  await form.scrollIntoViewIfNeeded();
  await expect(form).toBeVisible();
  return form;
}

async function fill(page: Page, { name = 'Ada Lovelace', email = 'ada@example.com', message = 'Hello from the tests.' } = {}) {
  await page.getByLabel('Name').fill(name);
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Message').fill(message);
}

const sendButton = (page: Page) => page.locator('#contact').getByRole('button', { name: /Send message|Sending/ });
const status = (page: Page) => page.locator('#contact [role="status"]');

test.describe('contact form', () => {
  test('sends the message and confirms, then clears the form', async ({ page }) => {
    const seen = await answerWith(page, { status: 200, body: { success: true, id: 'test' } });
    await openForm(page);
    await fill(page);
    await page.clock.fastForward(4000);
    await sendButton(page).click();
    await expect(status(page)).toHaveText("Message sent. I'll be in touch.");
    await expect(page.getByLabel('Name')).toHaveValue('');
    await expect(page.getByLabel('Email')).toHaveValue('');
    await expect(page.getByLabel('Message')).toHaveValue('');
    expect(seen).toHaveLength(1);
    expect(seen[0].method()).toBe('POST');
    expect(seen[0].headers()['content-type']).toBe('application/json');
    const body = seen[0].postDataJSON();
    expect(body).toMatchObject({ name: 'Ada Lovelace', email: 'ada@example.com', message: 'Hello from the tests.', contact_ref: '' });
    expect(body.elapsed).toBeGreaterThanOrEqual(3000);
  });

  test('shows Sending… and disables the button while the request is out', async ({ page }) => {
    let release!: () => void;
    const held = new Promise<void>((r) => (release = r));
    await page.route('**/api/contact', async (route) => {
      await held;
      await route.fulfill({ status: 200, contentType: 'application/json', body: '{"success":true}' });
    });
    await openForm(page);
    await fill(page);
    await page.clock.fastForward(4000);
    await sendButton(page).click();
    await expect(sendButton(page)).toBeDisabled();
    await expect(sendButton(page)).toHaveText(/Sending…/);
    release();
    await expect(status(page)).toHaveText(/Message sent/);
    await expect(sendButton(page)).toBeEnabled();
  });

  test('refuses to send in the first three seconds, without a request', async ({ page }) => {
    const seen = await answerWith(page, { status: 200, body: { success: true } });
    await openForm(page);
    await fill(page);
    await sendButton(page).click();
    await expect(status(page)).toHaveText('That was quick. Give it a couple of seconds and send again.');
    expect(seen).toHaveLength(0);
  });

  test('shows the rate-limit message from the server and keeps what was typed', async ({ page, problems }) => {
    await answerWith(page, { status: 429, body: { error: 'Too many messages from your connection. Give it a few minutes and try again.' } });
    await openForm(page);
    await fill(page);
    await page.clock.fastForward(4000);
    await sendButton(page).click();
    await expect(status(page)).toHaveText('Too many messages from your connection. Give it a few minutes and try again.');
    await expect(page.getByLabel('Message')).toHaveValue('Hello from the tests.');
    problems.list = problems.list.filter((p) => !/status of 429/.test(p));
  });

  test('shows the validation message from the server', async ({ page, problems }) => {
    await answerWith(page, { status: 400, body: { error: 'Name, a valid email, and a message are required' } });
    await openForm(page);
    await fill(page);
    await page.clock.fastForward(4000);
    await sendButton(page).click();
    await expect(status(page)).toHaveText('Name, a valid email, and a message are required');
    problems.list = problems.list.filter((p) => !/status of 400/.test(p));
  });

  for (const code of [500, 503]) {
    test(`shows a plain retry message for a ${code}, not the server's words`, async ({ page, problems }) => {
      await answerWith(page, { status: code, body: { error: 'internal detail' } });
      await openForm(page);
      await fill(page);
      await page.clock.fastForward(4000);
      await sendButton(page).click();
      await expect(status(page)).toHaveText('That did not send. Please try again.');
      problems.list = problems.list.filter((p) => !new RegExp(`status of ${code}`).test(p));
    });
  }

  test('shows a plain retry message when the network fails, and can send again', async ({ page, problems }) => {
    let fail = true;
    await page.route('**/api/contact', (route) =>
      fail ? route.abort('failed') : route.fulfill({ status: 200, contentType: 'application/json', body: '{"success":true}' })
    );
    await openForm(page);
    await fill(page);
    await page.clock.fastForward(4000);
    await sendButton(page).click();
    await expect(status(page)).toHaveText('That did not send. Please try again.');
    // The form logs the failure; the browser logs the failed request.
    expect(problems.list.some((p) => p.includes('Error submitting form'))).toBe(true);
    problems.list = [];
    fail = false;
    await sendButton(page).click();
    await expect(status(page)).toHaveText(/Message sent/);
  });

  test('the browser blocks an empty or malformed form before anything is sent', async ({ page }) => {
    const seen = await answerWith(page, { status: 200, body: { success: true } });
    await openForm(page);
    await page.clock.fastForward(4000);
    await sendButton(page).click();
    expect(await page.getByLabel('Name').evaluate((el) => (el as HTMLInputElement).validity.valueMissing)).toBe(true);
    await fill(page, { email: 'not-an-email' });
    await sendButton(page).click();
    expect(await page.getByLabel('Email').evaluate((el) => (el as HTMLInputElement).validity.typeMismatch)).toBe(true);
    await expect(status(page)).toBeEmpty();
    expect(seen).toHaveLength(0);
  });

  test('caps each field at the server limits', async ({ page }) => {
    await openForm(page);
    await page.getByLabel('Name').pressSequentially('n'.repeat(150));
    await expect(page.getByLabel('Name')).toHaveValue('n'.repeat(100));
    await expect(page.getByLabel('Email')).toHaveAttribute('maxlength', '254');
    await expect(page.getByLabel('Message')).toHaveAttribute('maxlength', '5000');
  });

  test('keeps the honeypot off screen and out of the tab order', async ({ page }) => {
    await openForm(page);
    const trap = page.locator('input[name="contact_ref"]');
    await expect(trap).toHaveAttribute('tabindex', '-1');
    const box = await trap.boundingBox();
    expect(box === null || box.x + box.width < 0).toBe(true);
    await page.getByLabel('Message').focus();
    await page.keyboard.press('Tab');
    await expect(sendButton(page)).toBeFocused();
  });

  test('can be filled and sent with the keyboard alone', async ({ page }) => {
    const seen = await answerWith(page, { status: 200, body: { success: true } });
    await openForm(page);
    await page.getByLabel('Name').focus();
    await page.keyboard.type('Grace');
    await page.keyboard.press('Tab');
    await page.keyboard.type('grace@example.com');
    await page.keyboard.press('Tab');
    await page.keyboard.type('Typed, not clicked.');
    await page.clock.fastForward(4000);
    await page.keyboard.press('Tab');
    await page.keyboard.press('Enter');
    await expect(status(page)).toHaveText(/Message sent/);
    expect(seen[0].postDataJSON()).toMatchObject({ name: 'Grace', email: 'grace@example.com', message: 'Typed, not clicked.' });
  });
});
