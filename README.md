# elcore. — Geuel John Rivera Portfolio

Personal developer portfolio showcasing AI/ML & Computer Vision research, custom systems/languages, and full-stack web applications.

## Tech Stack

- **Framework:** Next.js 16 (App Router, Turbopack) + React 19 + TypeScript
- **Styling:** Tailwind CSS v4 + `next-themes` (dark forest default / light sunset mode)
- **Visuals & Interactive Art:** HTML5 Canvas interactive ASCII art + Three.js (`@react-three/fiber`)
- **Analytics & Hosting:** `@vercel/analytics` on Vercel

## Local Development

```bash
# Install dependencies
pnpm install

# Start dev server (http://localhost:3000)
pnpm dev

# Type-check & production build
pnpm exec tsc --noEmit
pnpm build

# Lint
pnpm lint
```

## Environment Variables

| Variable | Required | Default | Purpose |
| :--- | :---: | :--- | :--- |
| `NEXT_PUBLIC_SITE_URL` | Optional | `https://elcore.vercel.app` | Base URL used for Open Graph, `robots.txt`, and `sitemap.xml` |

## Project Structure

- `app/` — App Router pages (`/`, `/about`, `/projects`, `/projects/[slug]`, `/play/[slug]`, `/not-found`, `opengraph-image.tsx`, `robots.ts`, `sitemap.ts`)
- `components/` — Interactive ASCII canvases, navigation, project explorer, gallery lightbox, and UI primitives
- `lib/projects.ts` — Single source of truth for all portfolio project metadata, highlights, media paths, and links
- `public/projects/` — Lightweight SVGs, compressed `.mp4` demos, and diagrams
- `.starter-brain.md` — Multi-agent project decision ledger and handoff state

## Deployment

Deployed automatically on Vercel from the primary branch. Set `NEXT_PUBLIC_SITE_URL` in Vercel Project Settings once a custom domain is attached.
