# AGENTS.md — how this repo is maintained

This is the source for [mitchell-codes.com](https://mitchell-codes.com), Mitchell Thomas's personal site. It is maintained by Mitchell plus a nightly agent that audits the site, opens issues for real problems, and proposes changes as pull requests. This file is the contract for any agent (or human) working here.

## Stack

- Next.js 15.5 (App Router), React 18, TypeScript
- Tailwind and CSS modules; smooth scrolling with `lenis`
- MDX content (`src/content/`) for `/blog`, `/now` and the `/work` write-ups
- Contact form → `src/app/api/contact/route.ts` → Resend (`RESEND_API_KEY`); field limits, honeypot and time-to-submit check in `src/lib/contact.ts` (shared with the form) and an in-memory per-IP rate limit (`src/lib/rateLimit.ts`)
- Booking (`/book`) → `src/app/api/booking/` → `scripts/booking-calendar.gs`, a Google Apps Script on Mitchell's account that holds the bookings as events on his calendar, plus Resend for the emails. Rules in `src/lib/booking.ts`, setup in `docs/booking.md`. The script runs from a copy at script.google.com, so a change to the file does nothing until he pastes it there and deploys it
- Node 24 (`engines.node`, `.nvmrc`); deploys on Vercel from `main`

How the code is laid out, and which way imports go, is in `docs/architecture.md`. Keep it true when you move things.

## Commands

```bash
npm ci
npm run lint          # eslint (next lint)
npm run typecheck     # tsc --noEmit
npm test              # unit tests (vitest)
npm run test:coverage # unit tests with coverage
npm run test:e2e      # e2e (playwright) against the production build
npm run build         # must pass before any push
npm run dev           # http://localhost:3000
```

CI (`.github/workflows/ci.yml`) runs five jobs on every PR and on `main`: Lint, Typecheck, Unit tests, E2E, Build. All five are required checks on `main` (`.github/rulesets/main.json`). A sixth, `Dependency audit (prod)`, is advisory.

## Tests

- Unit tests are **vitest**. They live next to the code (`src/**/*.test.ts(x)`); shared helpers are in `test/`. Node is the default environment; a file that needs the DOM starts with `// @vitest-environment jsdom` and uses Testing Library.
- E2E tests are **Playwright**, in `e2e/`, run against `next build` + `next start` on desktop and phone viewports. Every test fails on any console error or uncaught page error.
- Every change needs tests: new behaviour gets unit tests, a new page or user flow gets an e2e spec. Do not skip or weaken a test to get green; fix the code or the test.
- Mock at the boundary: Resend is mocked in unit tests; e2e answers `/api/contact` with `page.route` and serves silent audio in place of the tracks. Nothing in the test suite sends email.
- Coverage thresholds in `vitest.config.ts` guard against regressions. Raise them when coverage goes up; do not lower them to pass.
- The visualizer's pieces are tested for running cleanly and drawing the same way every time, not for how they look. Visual changes still need the owner's eyes.

## Source of truth for copy

Headline, positioning, experience bullets, and metrics come from Mitchell's maintained resume, not from guesswork. Do not invent numbers, client names, or outcomes. If a claim needs a number that isn't on record, leave a `TODO(needs-number)` in the PR description rather than the page.

Positioning line used everywhere: **Senior Full-Stack & AI Engineer — agentic systems, LLM integration, regulated industries.**

## Design rules

- Dark, plain and matter-of-fact. The terminal touches stay small: the prompt in the header, the typed terminals on the project cards, the music player. Two moving objects stay, because the owner wants them: the lattice cube in the hero (`LatticeCube.tsx`) and the wireframe globe in About. Neither carries readouts. The faint cross-mark field behind every page (`Field.tsx`) stays too; it only brightens around the pointer.
- Color is amber (`--amber`) for what is current or lit and phosphor green (`--mint`) for terminal output. Tokens live at the top of `globals.css`; use them rather than new hex values.
- No space or mission wording (missions, fleet, flight data, launch, telemetry), no HUD readouts, and no numbered labels on things that are not a sequence. Say what the thing is.
- Modern means fewer gimmicks per viewport, fast first paint, and content that proves the headline. Prefer removing a flourish over adding one.
- The music visualizer (`src/app/components/visualizer/`) is the one place that is allowed to be a spectacle. It is opened on purpose from the music player, covers the page, and its drawing code is not fetched until then. Each song has its own piece in `pieces/`, which follows that song's loudness from `songs.ts` (written by `scripts/visualizer-songs.py`); the rules for each are in the comments at the top of its file. Do not simplify it away, and do not let its look leak onto the page.
- Mobile first: 16px side gutters, no horizontal scroll, every interactive element reachable by keyboard with a visible focus state and an accessible name.
- One concern per PR. Never mix content changes with changes to `src/app/layout.tsx`, `src/app/globals.css`, `next.config.mjs`, or `package.json`.

## Agent rules

- Branch from fresh `main` as `site-agent/<short-slug>`. Lint, typecheck, unit tests and build must pass locally before pushing.
- Open a PR for every change. Do not merge. Mitchell merges from his morning review. (Content-only PRs — MDX, copy, data files — may be set to auto-merge once CI is green, only when the maintainer has enabled that policy.)
- PR description: what changed, why (tie to a backlog item or an audit finding), how to verify, screenshot or preview note for anything visual, Lighthouse before/after when layout is touched.
- Labels: `site-agent` on every agent PR/issue; `content-only` when it only touches copy/MDX/data; `audit` for findings.
- At most one small styling/modernization PR per night. Never a redesign dump.
- Never: force-push, rewrite history, delete content without a replacement, touch secrets or env, change domain/DNS, add tracking beyond the existing GA tag, publish anything marked confidential.
- Commits end with a `Co-Authored-By: Claude …` trailer.
- GitHub access from agent sessions is REST-only: use `gh api repos/mitthoma/mt-site/...` (not `gh pr list`, which needs GraphQL).

## Content model

- `/blog` — MDX posts in `src/content/blog/`, with listing, RSS, and OG images. Weekly technical posts publish here first.
- `/work/<slug>` — one case-study page per shipped project (`src/content/work/`): problem, architecture, failure modes, numbers, repo link.
- `/now` — `src/content/now.mdx`, one paragraph each, updated weekly: building, learning, looking for.
- Pages that set their own `openGraph`/`twitter` metadata must include `SITE_IMAGE` from `src/lib/og.ts` (or have their own `opengraph-image.tsx`); Next replaces those keys rather than merging them.

## Known debt

- The contact rate limit is per serverless instance, not global. Move it to a shared store if the form gets real abuse.
