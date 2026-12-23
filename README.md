# mt-site

Source for [mitchell-codes.com](https://mitchell-codes.com). A personal site: who I am, what I'm building, a blog, a /now page, and a music player for my own songs. It deploys to Vercel from `main`.

## Stack

- Next.js 15.5 (App Router), React 18, TypeScript
- Tailwind and CSS modules
- MDX for the blog and /now (`@mdx-js/mdx`, `gray-matter`, `remark-gfm`)
- Resend for the contact form
- Node 24 (see `.nvmrc`)

## Development

Node 24 (`.nvmrc`). Then:

```bash
npm ci                    # install
npm run dev               # http://localhost:3000
npm run lint              # eslint (next lint)
npm run typecheck         # tsc --noEmit
npm test                  # unit tests (vitest), once
npm run test:watch        # unit tests, re-run on save
npm run test:coverage     # unit tests with coverage, report in coverage/
npm run test:e2e:install  # once: the Chromium that Playwright drives
npm run test:e2e          # e2e (playwright): builds, starts the production server, runs e2e/
npm run build             # production build
```

`npm run test:e2e` builds first. If you already have a build, `E2E_SKIP_BUILD=1 npm run test:e2e` skips that step. A server already running on port 3100 gets reused.

Unit tests sit next to the code they test (`*.test.ts(x)` in `src/`), with shared helpers in `test/`. E2E specs are in `e2e/`. The e2e tests never send email: the form's tests answer `/api/contact` in the browser, and the API tests only take paths that stop before Resend.

CI (`.github/workflows/ci.yml`) runs Lint, Typecheck, Unit tests, E2E and Build on every pull request and on `main`, plus an advisory `npm audit` of production dependencies. The branch rules for `main` are in `.github/rulesets/main.json`.

## Environment

| Name | Used by | If missing |
| --- | --- | --- |
| `RESEND_API_KEY` | the contact form and booking | Both answer 503. Everything else works. |
| `BOOKING_NOTIFY_EMAIL` | booking: where emails about bookings go | Booking answers 503. |
| `BOOKING_CALENDAR_URL` | booking: the calendar script's web address | Booking answers 503. |
| `BOOKING_CALENDAR_SECRET` | booking: the calendar script's secret | Booking answers 503. |

Locally, put them in `.env.local`. How to get the booking ones is in `docs/booking.md`. Nothing else is read from the environment, apart from `VERCEL_ENV`, which Vercel sets.

## Where things are

- `src/app/` — pages and routes. `/work`, `/blog`, `/now`, plus `/book`, with the endpoints at `api/contact` and `api/booking`.
- `src/content/` — the words: project write-ups (`work/`), blog posts (`blog/`), and `now.mdx`.
- `src/app/components/` — page sections. `MusicPlayer.tsx` is the music player; it plays local files from `public/audio/`, listed in `playlist.ts`.
- `src/app/components/visualizer/` — the full-screen music visualizer the player opens. One piece per song in `pieces/`. Each follows its song's loudness from `songs.ts`, which `scripts/visualizer-songs.py` generates (needs Python, numpy and ffmpeg; rerun it when a track changes).
- `src/lib/comingSoon.ts` — one switch that hides the whole site behind a coming-soon page.
- `src/lib/` — plain TypeScript the pages share: site addresses, date helpers, the content readers, the contact form's rules.

`docs/architecture.md` has the longer version: the parts, how data moves, what may import what, and how it's tested.

## Contributing

It's a personal site, so outside pull requests probably won't be merged. Issues are fine. If you're an agent working here, read `AGENTS.md` first.
