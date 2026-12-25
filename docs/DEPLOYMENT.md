# Seekly — Free Deployment Guide

Everything below can be done on free tiers.

## 1. GitHub
```bash
git init
git add .
git commit -m "Initial Seekly MVP"
git branch -M main
git remote add origin https://github.com/<your-user>/seekly.git
git push -u origin main
```
> Make sure `docs/SEEKLY_CONTEXT.md` is in `.gitignore` and is **not** committed.

## 2. Vercel (Frontend + Node API routes — free Hobby plan)
1. Sign in at https://vercel.com with GitHub.
2. **Add New → Project → Import** your `seekly` repo.
3. Leave defaults (Next.js), click **Deploy**.
4. Add environment variables (optional) under **Settings → Environment Variables** and redeploy.

## 3. Supabase (Postgres + Auth — free plan)
1. Create a project at https://supabase.com (free).
2. **SQL Editor → New query** → paste `supabase/schema.sql` → Run.
3. **Project Settings → API**: copy `Project URL` and `anon public` key into Vercel env vars:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
4. **Authentication → Providers**: enable Email (and GitHub / Google OAuth if desired, with callback URL `https://<your-vercel-domain>/auth/v1/callback`).

## 4. Upstash Redis (Cache — free plan)
1. Create a Redis database at https://upstash.com (free).
2. Copy `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` into Vercel env vars.
3. Redeploy. Without these, Seekly automatically uses an in-memory cache.

## 5. Optional: Brave Search API (higher result quality)
1. Sign up at https://api-dashboard.search.brave.com
2. Activate the **Search** plan: $5/month free credits, no charge if prepay is set to $0 (credit card verification required).
3. Create an API key and add `BRAVE_SEARCH_API_KEY` to Vercel.
4. Attribute "Search by Brave" in your About/footer page.

## 6. Verify
- `https://<your-domain>/` — home page
- `https://<your-domain>/api/search?q=nextjs&lang=en` — JSON search results
- `https://<your-domain>/api/suggest?q=next&lang=en` — suggestions
