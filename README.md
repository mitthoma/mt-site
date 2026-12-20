# mt-site

Source for [mitchell-codes.com](https://mitchell-codes.com). A personal site: who I am, what I'm building, a blog, a /now page, and a music player for my own songs. It deploys to Vercel from `main`.

## Stack

- Next.js 15.5 (App Router), React 18, TypeScript
- Tailwind and CSS modules
- MDX for the blog and /now (`@mdx-js/mdx`, `gray-matter`, `remark-gfm`)
- Resend for the contact form
- Node 24 (see `.nvmrc`)

## Running it

```bash
npm ci
npm run dev       # http://localhost:3000
npm run lint
npx tsc --noEmit
npm run build
```

CI runs lint, typecheck and build on every pull request.

## Environment

| Name | Used by | If missing |
| --- | --- | --- |
| `RESEND_API_KEY` | `src/app/api/contact/route.ts` | The contact form answers 503. Everything else works. |

Locally, put it in `.env.local`. Nothing else is read from the environment.

## Where things are

- `src/app/` — pages and routes. `/work`, `/blog`, `/now`, plus the contact endpoint at `api/contact`.
- `src/content/` — the words: project write-ups (`work/`), blog posts (`blog/`), and `now.mdx`.
- `src/app/components/` — page sections. `SpotifyPlayer.tsx` is the music player; despite the name it plays local files from `public/audio/`.
- `src/app/components/visualizer/` — the full-screen music visualizer the player opens. One piece per song in `pieces/`. Each follows its song's loudness from `songs.ts`, which `scripts/visualizer-songs.py` generates (needs Python, numpy and ffmpeg; rerun it when a track changes).
- `src/lib/comingSoon.ts` — one switch that hides the whole site behind a coming-soon page.

## Contributing

It's a personal site, so outside pull requests probably won't be merged. Issues are fine. If you're an agent working here, read `AGENTS.md` first.
