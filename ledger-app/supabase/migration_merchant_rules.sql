-- Migration: adds "merchant memory" — remembers a vendor's category the
-- way QuickBooks Online does, so it's applied automatically next time.
-- Run this once in Supabase: Dashboard > SQL Editor > New query > paste > Run.

create table if not exists merchant_rules (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  merchant_key text not null,
  category text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, merchant_key)
);

alter table merchant_rules enable row level security;

create policy "select own rows" on merchant_rules
  for select using (auth.uid() = user_id);
create policy "insert own rows" on merchant_rules
  for insert with check (auth.uid() = user_id);
create policy "update own rows" on merchant_rules
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "delete own rows" on merchant_rules
  for delete using (auth.uid() = user_id);
