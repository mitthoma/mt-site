import { defineConfig, devices } from '@playwright/test';

const PORT = Number(process.env.E2E_PORT ?? 3100);
const baseURL = `http://127.0.0.1:${PORT}`;

/**
 * End-to-end tests against the production build (`next build` + `next start`).
 * In CI the build is its own step, so the server here only starts it. Locally
 * it builds first unless E2E_SKIP_BUILD=1.
 *
 * Nothing here sends email: the contact form's UI tests answer /api/contact
 * from the browser (page.route), and the API tests only take paths that stop
 * before Resend. RESEND_API_KEY is a placeholder so the route is "configured".
 */
export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : undefined,
  timeout: 30_000,
  expect: { timeout: 7_000 },
  reporter: process.env.CI ? [['github'], ['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'desktop',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } },
    },
    {
      name: 'mobile',
      use: { ...devices['Pixel 7'] },
      // The API tests do not depend on the viewport; run them once.
      testIgnore: /api\.spec\.ts/,
    },
  ],
  webServer: {
    command:
      process.env.CI || process.env.E2E_SKIP_BUILD
        ? `npm run start -- --port ${PORT} --hostname 127.0.0.1`
        : `npm run build && npm run start -- --port ${PORT} --hostname 127.0.0.1`,
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
    env: {
      RESEND_API_KEY: 're_e2e_placeholder_never_sends',
      // Without the booking settings, a preview still lists times and books nothing.
      VERCEL_ENV: 'preview',
      NEXT_TELEMETRY_DISABLED: '1',
    },
  },
});
