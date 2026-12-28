# Seekly Security

Practical safeguards baked into the Express + React stack.

## Transport & browser headers
- TLS/HSTS in production (`NODE_ENV=production`), plus `upgrade-insecure-requests` in the CSP.
- Strict Content-Security-Policy: `default-src 'self'`, `script-src 'self'`, `font-src 'self'`, `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`, `frame-ancestors 'none'` (with `img-src 'self' https: data: blob:` for public search thumbnails and `style-src 'self' 'unsafe-inline'` for React/GSAP inline styles).
- `Referrer-Policy: no-referrer`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Cross-Origin-Opener-Policy: same-origin`, `Cross-Origin-Resource-Policy: same-origin`, `Permissions-Policy` denying camera, microphone, geolocation, payment, USB and interest-cohort.
- `X-Powered-By` disabled; error responses are generic (no stack traces, query strings or internal paths).

## Server-side validation
- Search inputs are sanitized, length-bounded and category/page values are validated against allowlists.
- Upstream fetches validate destination hosts and every redirect hop to prevent SSRF, cap response sizes and enforce timeouts (see `server/src/lib/urlSafety.ts`).
- Result URLs are filtered to public `http(s)` links; private/loopback/link-local hosts and credential-bearing URLs are rejected. The client applies the same `safeHref` check as defense-in-depth.
- JSON body limit: 16kb. `express.json({ strict: true })` accepts objects/arrays only.

## Abuse protection
- In-memory rate limiting keyed by short-lived salted SHA-256 hashes of the client IP (`RATE_LIMIT_WINDOW_MS`, `RATE_LIMIT_MAX`, `RATE_LIMIT_HISTORY_MAX`). The salt rotates with the window and no raw IP is stored or logged.
- Set `TRUST_PROXY` to the exact number of reverse proxies in front of Express (default `1`, max `5`) so rate limiting cannot be bypassed with `X-Forwarded-For`.

## Accounts & data
- Supabase Auth JWTs are verified on `/api/history`; the user ID is always taken from the verified token, never from request input.
- `seekly_search_history` enforces RLS for select/insert/delete by `auth.uid() = user_id`.

## Reporting a vulnerability
Please report security issues privately to **mouad.kennedy.2001@gmail.com**. See `/.well-known/security.txt` for machine-readable contact details.
