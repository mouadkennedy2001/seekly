# Seekly Privacy Policy

Plain language, no legal fog. This is what happens when you use Seekly.

## What we collect
By default, **nothing that identifies you**. Your language, theme preference and recent searches are stored only in your browser's `localStorage` under `seekly:*` keys. They never leave your device unless you explicitly sign in to sync history. You can erase everything with one click on `/privacy` ("Clear all local data").

## What we never do
- No analytics, advertising pixels, session recording, fingerprinting or third-party scripts.
- Fonts (`Inter`, `Tajawal`, `JetBrains Mono`) and brand assets are self-hosted — zero third-party requests from the site itself.
- No logging of search queries or IP addresses on the server.
- No sale or sharing of personal data.
- `/api/suggest` receives only the text prefix you are typing. Local search history is merged **on-device** and is never transmitted.

## When you sign in (optional)
Authentication is handled by Supabase Auth. If you choose to sync history, queries are stored in `public.seekly_search_history`, protected by Row Level Security (`auth.uid() = user_id`) so only your account can read or delete them. Deleting your account removes them via `on delete cascade`. The server verifies the Supabase JWT and always derives `user_id` from the verified token.

## External results
Results come from public search providers. Clicking a result takes you to that site under its own privacy policy. Seekly sends `Referrer-Policy: no-referrer` and sets `rel="noopener noreferrer"` on outbound links so external sites do not receive your query as a referrer.

## Caching and rate limiting
Search results and suggestions are cached by a hash of the query, category, page and language — never by user or IP. Rate limiting uses short-lived salted hashes of IP addresses in memory only; nothing is written to disk or a database.

## Contact
Privacy questions: mouad.kennedy.2001@gmail.com
