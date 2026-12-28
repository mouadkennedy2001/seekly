# Seekly 🔍

Independent, bilingual (AR/EN) search engine built with **Express + React + Vite + GSAP**. Private by design, deployable on free tiers, and works with **zero API keys**.

Visual identity combines [DESIGN.md](DESIGN.md) (Plain botanical: parchment cream, forest ink, vivid green) with the official `DESIGN logos` brand assets served from `client/public/brand/`.

## Features
- Web, Images, News and Videos search
- Autocomplete / suggestions (keyboard friendly; local history merged on-device only)
- Pagination with official Seekly brand marks, instant answer box
- Arabic / English UI with automatic RTL / LTR
- Light / Dark / System theme (respects `prefers-color-scheme`)
- GSAP animations that respect `prefers-reduced-motion`
- Responsive & cross-browser (Chrome, Brave, Firefox, Safari, Edge)
- Search history (localStorage by default; optional cloud sync with Supabase)
- Optional accounts (Email/Password + GitHub/Google OAuth via Supabase Auth)
- Fast caching (Upstash Redis when configured, in-memory fallback)
- Provider abstraction with automatic fallback chain — **works with zero API keys**
- Privacy & security hardening: strict CSP, `Referrer-Policy: no-referrer`, self-hosted fonts, no analytics or trackers, SSRF-safe upstream fetches, salted-hash in-memory rate limiting, zero query logging

## Search provider chain (free-first)
1. **Brave Search API** (optional key; $5 free monthly credits, credit card required to activate)
2. **Public SearXNG instances** (keyless metasearch, auto-discovered from `searx.space`)
3. **Keyless dedicated sources**: Wikipedia, DuckDuckGo Instant Answer, Openverse, Wikimedia Commons, Google News RSS, GDELT, Internet Archive

## Project structure
```text
client/   React 19 + Vite + Tailwind + GSAP frontend (self-hosted fonts, DESIGN logos assets)
server/   Express 5 + TypeScript API, static client hosting, security headers, meta endpoints
supabase/ schema.sql for optional cloud history with Row Level Security
docs/     Deployment, Privacy and Security documentation
```

## Local development
```bash
npm install
cp .env.example .env   # optional; works without any keys
npm run dev
```
- Client: http://localhost:5173 (Vite proxies `/api` to the Express server)
- Server: http://localhost:3000
- Production build + single-process run:
  ```bash
  npm run build
  npm start
  ```
- Type checking: `npm run typecheck`

## Environment variables
See [.env.example](.env.example). All are optional:
- `PORT`, `HOST`, `TRUST_PROXY`, `PUBLIC_ORIGIN`, `RATE_LIMIT_*`
- `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` (or `SUPABASE_URL` / `SUPABASE_ANON_KEY` on the server)
- `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`
- `BRAVE_SEARCH_API_KEY`

## Free deployment
See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) for step-by-step GitHub → Render/Fly/Railway → Supabase → Upstash setup.

## Privacy & security
- [docs/PRIVACY.md](docs/PRIVACY.md)
- [docs/SECURITY.md](docs/SECURITY.md)

## Attribution
If you activate Brave Search API, attribute "Search by Brave" in your site (required by Brave's free credit terms). Seekly displays this automatically when Brave is the active provider.
