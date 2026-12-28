# Seekly — Free Deployment Guide

Everything below can be done on free tiers. Seekly runs as a **single Express process** serving both the built React client and the `/api` endpoints (no Next.js, no serverless functions required).

## 0. Build locally
```bash
npm install
npm run build
npm start          # listens on PORT (default 3000)
```
Verify locally:
- `http://localhost:3000/`
- `http://localhost:3000/api/health`
- `http://localhost:3000/api/search?q=openverse&lang=en`
- `http://localhost:3000/api/suggest?q=open&lang=en`

## 1. GitHub
```bash
git init
git add .
git commit -m "Migrate Seekly to Express + React + GSAP"
git branch -M main
git remote add origin https://github.com/<your-user>/seekly.git
git push -u origin main
```
> Make sure `docs/SEEKLY_CONTEXT.md`, `.env` and `client/dist` are in `.gitignore` and are **not** committed.

## 2. Node host (free tier)
Any host that runs Node 20+ works — **Render** (free web service), **Fly.io**, **Railway**, or a free VPS.

Example for Render:
1. **New → Web Service → Connect** your GitHub repository.
2. Runtime: **Node**, Build Command: `npm ci && npm run build`, Start Command: `npm start`.
3. Add environment variables (all optional) from `.env.example`:
   - `NODE_ENV=production`
   - `PUBLIC_ORIGIN=https://<your-domain>` (no trailing slash — used for sitemap and canonical links)
   - `TRUST_PROXY=1`
   - Optional: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`, `BRAVE_SEARCH_API_KEY`
4. **Health Check Path**: `/api/health`.
5. Deploy. On free tiers the service sleeps when idle; the first request may take a few seconds.

> Render free plan uses HTTP by default but provides TLS on its `onrender.com` domain. Always serve over HTTPS in production so HSTS and `upgrade-insecure-requests` apply.

## 3. Supabase (Postgres + Auth — free plan, optional)
1. Create a project at https://supabase.com (free).
2. **SQL Editor → New query** → paste `supabase/schema.sql` → Run (creates `seekly_search_history` with RLS).
3. **Project Settings → API**: copy `Project URL` and `anon public` key into your host's env vars:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
   - (The server also reads `SUPABASE_URL` / `SUPABASE_ANON_KEY` as aliases; keep the anon key only, never the service-role key.)
4. **Authentication → Providers**: enable Email, and GitHub / Google OAuth if desired. Set the redirect URL to `https://<your-domain>/**` and the Supabase callback URL to `https://<your-supabase-project>.supabase.co/auth/v1/callback`.
5. Rebuild after setting `VITE_*` variables: Vite embeds them at build time.

## 4. Upstash Redis (Cache — free plan, optional)
1. Create a Redis database at https://upstash.com (free).
2. Copy `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` into your host's env vars.
3. Redeploy. Without these, Seekly automatically uses an in-memory cache.

## 5. Optional: Brave Search API (higher result quality)
1. Sign up at https://api-dashboard.search.brave.com
2. Activate the **Search** plan: $5/month free credits, no charge if prepay is set to $0 (credit card verification required).
3. Create an API key and add `BRAVE_SEARCH_API_KEY` to your host.
4. Attribute "Search by Brave" in your About/footer page. Seekly displays this automatically when Brave is the active provider.

## 6. Verify
- `https://<your-domain>/` — home page
- `https://<your-domain>/about`, `/privacy`, `/security` — info pages
- `https://<your-domain>/api/health` — status, cache backend and cloud-sync flag
- `https://<your-domain>/api/search?q=seekly&t=web&p=1&lang=en` — JSON search results
- `https://<your-domain>/api/suggest?q=seek&lang=en` — suggestions
- `https://<your-domain>/robots.txt`, `/sitemap.xml`, `/.well-known/security.txt` — meta endpoints
- Check response headers for `Content-Security-Policy`, `Referrer-Policy: no-referrer`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`.

## 7. Rate limiting
Defaults: 180 requests/minute per IP for search/suggest, 30 requests/minute for history. Tune with `RATE_LIMIT_WINDOW_MS`, `RATE_LIMIT_MAX`, `RATE_LIMIT_HISTORY_MAX`. Keys are salted hashes held in memory only (see [SECURITY.md](SECURITY.md)).
