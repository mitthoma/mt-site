import { test as base, expect, type Page } from '@playwright/test';

/** Silent 8 kHz mono WAV, served in place of the real tracks. */
export function silentWav(seconds: number): Buffer {
  const rate = 8000;
  const data = rate * seconds * 2;
  const b = Buffer.alloc(44 + data);
  b.write('RIFF', 0);
  b.writeUInt32LE(36 + data, 4);
  b.write('WAVE', 8);
  b.write('fmt ', 12);
  b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20); // PCM
  b.writeUInt16LE(1, 22); // mono
  b.writeUInt32LE(rate, 24);
  b.writeUInt32LE(rate * 2, 28);
  b.writeUInt16LE(2, 32);
  b.writeUInt16LE(16, 34);
  b.write('data', 36);
  b.writeUInt32LE(data, 40);
  return b;
}

const WAV = silentWav(20);

export interface Problems {
  /** console.error messages and uncaught page errors seen during the test */
  list: string[];
}

/**
 * Every test gets:
 *  - Google Analytics answered with an empty script, so tests never depend on
 *    a third party or send it hits;
 *  - the music files answered with twenty seconds of silence (17 MB of real audio
 *    is not needed to test the player, and every browser can play WAV);
 *  - a check, after the test, that the page logged no console errors and
 *    threw nothing. A test that expects an error can clear `problems.list`.
 */
export const test = base.extend<{ problems: Problems }>({
  page: async ({ page }, use) => {
    await page.route(/googletagmanager\.com|google-analytics\.com/, (route) =>
      route.fulfill({ status: 200, contentType: 'application/javascript', body: '' })
    );
    await page.route('**/audio/*', (route) =>
      route.fulfill({ status: 200, contentType: 'audio/wav', body: WAV, headers: { 'accept-ranges': 'none' } })
    );
    await use(page);
  },
  problems: [
    async ({ page }, use) => {
      const problems: Problems = { list: [] };
      page.on('console', (msg) => {
        if (msg.type() === 'error') problems.list.push(`console: ${msg.text()}`);
      });
      page.on('pageerror', (err) => problems.list.push(`pageerror: ${err.message}`));
      await use(problems);
      expect(problems.list, 'console errors or uncaught errors on the page').toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };

/** Every page the site serves, with what its h1 says. */
export const PAGES: { path: string; h1: RegExp }[] = [
  { path: '/', h1: /^Mitchell Thomas$/ },
  { path: '/work', h1: /^Work$/ },
  { path: '/work/pq-tracker', h1: /^Post-Quantum Tracker$/ },
  { path: '/work/nightshift', h1: /^nightshift$/ },
  { path: '/work/datacentersnearme', h1: /^Data Centers Near Me$/ },
  { path: '/work/grounded', h1: /^Grounded$/ },
  { path: '/now', h1: /^Now$/ },
  { path: '/book', h1: /^Book your free AI audit$/ },
  { path: '/book/change', h1: /^Your call$/ },
  { path: '/blog', h1: /^Blog$/ },
  { path: '/coming-soon', h1: /^Coming soon\.$/ },
];

export const WORK = PAGES.filter((p) => p.path.startsWith('/work/'));

/** True when the page scrolls sideways, which it never should. */
export async function scrollsSideways(page: Page): Promise<boolean> {
  return page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
}
