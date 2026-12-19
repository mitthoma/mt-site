# AGENTS.md — how this repo is maintained

This is the source for [mitchell-codes.com](https://mitchell-codes.com), Mitchell Thomas's personal site. It is maintained by Mitchell plus a nightly agent that audits the site, opens issues for real problems, and proposes changes as pull requests. This file is the contract for any agent (or human) working here.

## Stack

- Next.js 14 (App Router), React 18, TypeScript
- Tailwind + a few `styled-components`; custom motion with `animejs` and `lenis`
- Contact form → `src/app/api/contact/route.ts` → Resend (`RESEND_API_KEY`)
- Node 24 (`engines.node`, `.nvmrc`); deploys on Vercel from `main`

## Commands

```bash
npm ci
npm run lint          # eslint (next lint)
npx tsc --noEmit      # typecheck
npm run build         # must pass before any push
npm run dev           # http://localhost:3000
```

CI (`.github/workflows/ci.yml`) runs lint → typecheck → build on every PR and on `main`.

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

- Branch from fresh `main` as `site-agent/<short-slug>`. Build must pass locally before pushing.
- Open a PR for every change. Do not merge. Mitchell merges from his morning review. (Content-only PRs — MDX, copy, data files — may be set to auto-merge once CI is green, only when the maintainer has enabled that policy.)
- PR description: what changed, why (tie to a backlog item or an audit finding), how to verify, screenshot or preview note for anything visual, Lighthouse before/after when layout is touched.
- Labels: `site-agent` on every agent PR/issue; `content-only` when it only touches copy/MDX/data; `audit` for findings.
- At most one small styling/modernization PR per night. Never a redesign dump.
- Never: force-push, rewrite history, delete content without a replacement, touch secrets or env, change domain/DNS, add tracking beyond the existing GA tag, publish anything marked confidential.
- Commits end with a `Co-Authored-By: Claude …` trailer.
- GitHub access from agent sessions is REST-only: use `gh api repos/mitthoma/mt-site/...` (not `gh pr list`, which needs GraphQL).

## Content model (being added)

- `/blog` — MDX posts in `src/content/blog/`, with listing, RSS, and OG images. Weekly technical posts publish here first.
- `/work/<slug>` — one case-study page per shipped project: problem, architecture, failure modes, numbers, repo link.
- `/now` — one paragraph, updated weekly: building, learning, looking for.

## Known debt (tracked as issues)

- Dependency vulnerabilities on Next 14.2.5; upgrade path to 14.2.x latest → 15.
- `public/fonts` (37 MB) is unreferenced and includes trial/personal-use licensed files; `public/audio` ships 9 tracks, 4 are used.
- Contact route has no rate limiting or bot protection.
- Hero has no `<h1>`; metadata lacks OG/Twitter/canonical/sitemap/robots/structured data.
