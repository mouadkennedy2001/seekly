-- Seekly database schema (Supabase / PostgreSQL)
-- Run in Supabase SQL Editor.

create extension if not exists pgcrypto;
create extension if not exists pg_trgm;

create table if not exists public.seekly_search_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  query text not null check (char_length(query) between 1 and 200),
  locale text not null default 'en' check (locale in ('ar', 'en')),
  created_at timestamptz not null default now()
);

-- Indexes for fast per-user lookups and recency ordering
create index if not exists seekly_search_history_user_created_idx
  on public.seekly_search_history (user_id, created_at desc);

create index if not exists seekly_search_history_query_trgm_idx
  on public.seekly_search_history using gin (query gin_trgm_ops);

-- Enable RLS
alter table public.seekly_search_history enable row level security;

drop policy if exists "Users read own history" on public.seekly_search_history;
create policy "Users read own history"
  on public.seekly_search_history for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users insert own history" on public.seekly_search_history;
create policy "Users insert own history"
  on public.seekly_search_history for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users delete own history" on public.seekly_search_history;
create policy "Users delete own history"
  on public.seekly_search_history for delete
  to authenticated
  using (auth.uid() = user_id);
