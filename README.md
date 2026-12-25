# Seekly 🔍

Independent, bilingual (AR/EN) web search engine built with **Next.js (Node.js)**, deployable 100% free.

## Features
- Web, Images, News and Videos search
- Autocomplete / suggestions (keyboard friendly)
- Pagination, instant answer box
- Arabic / English UI with automatic RTL / LTR
- Light / Dark / System theme (respects `prefers-color-scheme`)
- Responsive & cross-browser (Chrome, Brave, Firefox, Safari, Edge)
- Search history (localStorage; cloud sync with Supabase)
- Accounts (Email/Password + GitHub/Google OAuth via Supabase Auth)
- Fast caching (Upstash Redis when configured, in-memory fallback)
- Provider abstraction with automatic fallback chain — **works with zero API keys**

## Search provider chain (free-first)
1. **Brave Search API** (optional key; $5 free monthly credits, credit card required to activate)
2. **Public SearXNG instances** (keyless metasearch, auto-discovered from `searx.space`)
3. **Keyless dedicated sources**: Wikipedia, DuckDuckGo Instant Answer, Openverse, Wikimedia Commons, Google News RSS, GDELT

## Local development
```bash
npm install
cp .env.example .env.local   # optional, works without keys
npm run dev
```
Open http://localhost:3000

## Free deployment
See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) for step-by-step GitHub → Vercel → Supabase → Upstash setup.

## Attribution
If you activate Brave Search API, attribute "Search by Brave" in your site (required by Brave's free credit terms).
