import type { Page } from '@playwright/test';
import { expect, scrollsSideways, test } from './fixtures';

// The pages are tested against stand-ins for the two endpoints (page.route),
// so nothing is booked and no email is sent. The endpoints and the calendar
// script are covered by unit tests.

const JAN5 = '2027-01-05T18:00:00.000Z';
const JAN6 = '2027-01-06T19:30:00.000Z';
const ID = 'a'.repeat(32);
const call = { id: ID, start: JAN5, name: 'Ada', email: 'ada@example.com', meetingUrl: 'https://meet.google.com/abc-defg-hij' };

test.use({ timezoneId: 'America/Chicago' });

async function serve(page: Page, post: { status: number; body: unknown }) {
  const sent: Record<string, unknown>[] = [];
  await page.route('**/api/booking', async (route) => {
    if (route.request().method() === 'GET') return route.fulfill({ json: { times: [JAN5, JAN6] } });
    sent.push(route.request().postDataJSON());
    await route.fulfill({ status: post.status, json: post.body });
  });
  return sent;
}

test('the button on the home page leads to a booked call', async ({ page }) => {
  const sent = await serve(page, { status: 200, body: { booked: call } });
  await page.goto('/#consulting');
  await page.getByRole('link', { name: 'Book your free AI audit' }).click();
  await expect(page).toHaveURL('/book');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Book your free AI audit');

  await page.getByRole('button', { name: 'Wednesday, January 6, 1 open' }).click();
  await expect(page.getByRole('button', { name: /1:30 PM/ })).toBeVisible();
  await page.getByRole('button', { name: 'Tuesday, January 5, 1 open' }).click();
  await page.getByRole('button', { name: /12:00 PM\s*1:00 PM EST/ }).click();
  await page.getByLabel('Name').fill('Ada');
  await page.getByLabel('Email').fill('ada@example.com');
  await page.getByRole('button', { name: 'Book this time' }).click();

  await expect(page.getByRole('heading', { name: "You're booked, Ada" })).toBeFocused();
  await expect(page.getByText('12:00 PM CST, 30 minutes')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Join on Google Meet' })).toHaveAttribute('href', call.meetingUrl);
  await expect(page.getByRole('heading', { name: 'Have these ready' })).toBeVisible();
  expect(sent).toHaveLength(1);
  expect(sent[0]).toMatchObject({ start: JAN5, timeZone: 'America/Chicago', contact_ref: '' });
  expect(await scrollsSideways(page)).toBe(false);
});

test('a time that just went is not shown as booked', async ({ page, problems }) => {
  await serve(page, { status: 409, body: { error: 'Someone just took that time. Pick another one.', retime: true } });
  await page.goto('/book');
  await page.getByRole('button', { name: /12:00 PM/ }).click();
  await page.getByLabel('Name').fill('Ada');
  await page.getByLabel('Email').fill('ada@example.com');
  await page.getByRole('button', { name: 'Book this time' }).click();
  await expect(page.getByText('Someone just took that time. Pick another one.')).toBeVisible();
  await expect(page.getByRole('heading', { name: /You're booked/ })).toHaveCount(0);
  problems.list = problems.list.filter((p) => !/status of 409/.test(p));
});

test('the link in the email cancels the call after asking', async ({ page }) => {
  await serve(page, { status: 200, body: {} });
  await page.route('**/api/booking/change', (route) => {
    const { action } = route.request().postDataJSON();
    return route.fulfill({ json: action === 'cancel' ? { cancelled: true, emailed: true } : { booking: call } });
  });
  await page.goto(`/book/change#${ID}`);
  await expect(page.getByText('Tuesday, January 5', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Cancel the call' }).click();
  await page.getByRole('button', { name: 'Yes, cancel it' }).click();
  await expect(page.getByRole('heading', { name: 'Your call is cancelled' })).toBeVisible();
  await page.getByRole('link', { name: 'Book a new time' }).click();
  await expect(page).toHaveURL('/book');
});
