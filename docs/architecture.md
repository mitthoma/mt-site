# Architecture

A Next.js 15 App Router site, statically rendered except for the API routes for the contact form and booking. There is no database and no CMS, and only the booking pages fetch data in the browser. Content is files in the repo; changing the site means a pull request.

## The parts

```
src/
  app/                  routes, layout, and the components they render
    page.tsx            home (a client component: it owns the mobile menu and the player's open state)
    work/ now/ blog/    server components; read content at build time
    book/               pick a time for the free call; book/change moves or cancels it
    api/contact/        the contact form's endpoint (POST, Resend)
    api/booking/        open times, booking, moving, cancelling; sample/ shows the emails on previews
    sitemap.ts robots.ts blog/rss.xml/   generated from the same content
    components/         page sections, the header, the music player
      playlist.ts       the tracks and the m:ss formatter
      visualizer/       the full-screen music visualizer (see below)
    hooks/useActive.ts  "is this on screen, in a visible tab, with motion allowed"
  content/              the words and data
    work/               one file per /work project, typed by work/types.ts
    workCards.ts        the home page's project cards
    consulting.ts       the consulting packages, prices and reasons
    booking.ts          the words on the confirmation and in the booking emails
    now.mdx  blog/      MDX with frontmatter
  lib/                  plain TypeScript: no React, no route handlers
    site.ts             SITE_URL and every outside profile link
    dates.ts            YYYY-MM-DD validation, midnight-UTC dates, "Oct 24, 2026"
    blog.ts now.ts      read and validate the MDX files (fs + gray-matter)
    mdx.tsx             compile MDX to a component
    og.ts               the shared share image and section-page metadata
    contact.ts          contact form rules, body check and email template (pure)
    booking.ts          when I take calls, how a time is written, body check (pure)
    bookingCalendar.ts  talks to the calendar script
    bookingEmail.ts ics.ts   the emails' look and the calendar file (pure)
    rateLimit.ts        in-memory fixed-window limiter and client IP
    motion.ts           the reduced-motion check
    comingSoon.ts       one flag that hides the site
  middleware.ts         acts only when COMING_SOON is on
scripts/booking-calendar.gs   runs in my Google account, not on the site (docs/booking.md)
scripts/visualizer-songs.py   writes visualizer/songs.ts from the audio files
public/audio/           the tracks
```

## Dependency direction

`app` imports from `content` and `lib`. `content` imports only types and `lib/site.ts`. `lib` imports nothing from `app` or `content`. Client components import only the `lib` modules that have no Node or server dependencies (`site`, `contact`, `booking`, `motion`, `comingSoon`); `blog.ts` and `now.ts` use `fs` and are only imported by server components, the sitemap and the RSS route.

The visualizer depends on `playlist.ts` (for the time format) and its own files. Nothing outside it imports from `visualizer/` except the player, which loads `Visualizer.tsx` with `next/dynamic` the first time it is opened.

## How data flows

- **Pages.** At build time, server components call `getAllPosts()`, `getNow()` and the `projects` list, render MDX with `renderMdx`, and Next writes static HTML. Bad frontmatter throws with the file name, so a broken post fails the build rather than the page.
- **Sitemap, robots, RSS.** Built from the same functions, so a post or project shows up in all three or none.
- **Contact form.** `ContactSection` posts JSON to `/api/contact`. The route rate-limits by IP, refuses with 503 if `RESEND_API_KEY` is missing, parses the body, and hands it to `checkContact()`. That returns `send`, `drop` (a bot: answer 200, send nothing), `reload` or `invalid`. Only `send` reaches Resend, with the email built by `contactEmail()`. The form reads its field limits and bot-check constants from the same module.
- **Booking.** `/book` asks `GET /api/booking` for the open times: the hours in `lib/booking.ts` minus whatever is on my Google Calendar. `POST /api/booking` checks the body, has the calendar script add the event and its Google Meet link, then emails me and the visitor. If any of those fails, the event comes off again and the page says nothing was booked. The event is the only record. Its random id is the secret in the link that moves or cancels the call, kept after the `#` so it stays out of logs. Two people cannot get one time, because the script takes a lock and checks again before it adds anything.
- **Music.** `MusicPlayer` plays `PLAYLIST` through one `<audio>` element. The visualizer reads that element's current time and draws the piece for the current title. It does not listen to the audio: each song's loudness was read ahead of time by `scripts/visualizer-songs.py` into `songs.ts` (`REACTS_TO_MUSIC` in `audio.ts` is off).

## Configuration

The secrets are `RESEND_API_KEY` and the three `BOOKING_*` settings (see the README). They are read in `api/contact/route.ts` and `api/booking/desk.ts` at request time, so the build needs none. Everything else is a constant in `lib/site.ts`, `lib/comingSoon.ts` or the content files. Google Analytics is a tag in `layout.tsx`.

## Tests

- **Unit (vitest).** Next to the code as `*.test.ts(x)`. Node by default; DOM tests opt into jsdom per file. Shared helpers in `test/`: a throwaway project root for the content readers (`fixtures.ts`), DOM mocks for matchMedia, IntersectionObserver and visibility (`dom.ts`), a recording canvas for the visualizer (`canvas.ts`), sample posts (`posts.ts`). Resend is mocked at the module boundary. The booking tests run the real `scripts/booking-calendar.gs` against an in-memory calendar (`googleCalendar.ts`). Coverage thresholds are in `vitest.config.ts`.
- **E2E (Playwright).** `e2e/`, against `next build` + `next start`, desktop and phone. A shared fixture fails any test that logs a console error, stubs analytics, and serves silent WAV in place of the tracks. The contact form's UI tests answer `/api/contact` in the browser; the API tests only take paths that stop before Resend.
- The visualizer is tested for running cleanly and drawing the same frames every time, not for how it looks.

## CI and merging

`.github/workflows/ci.yml` runs on every pull request and on `main`: Lint, Typecheck, Unit tests (with coverage), E2E, Build, and an advisory production `npm audit`. The `main` ruleset (`.github/rulesets/main.json`) requires a pull request and the five blocking checks, and forbids force-pushes and deletion. Vercel deploys `main`.
