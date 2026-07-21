-- Migration: adds a user_settings table for toggleable feature preferences
-- (starting with "suggest applying category changes to matching transactions").
-- Run this once in Supabase: Dashboard > SQL Editor > New query > paste > Run.

create table if not exists user_settings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  suggest_bulk_categorize boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id)
);

alter table user_settings enable row level security;

create policy "select own rows" on user_settings
  for select using (auth.uid() = user_id);
create policy "insert own rows" on user_settings
  for insert with check (auth.uid() = user_id);
create policy "update own rows" on user_settings
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "delete own rows" on user_settings
  for delete using (auth.uid() = user_id);
