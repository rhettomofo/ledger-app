-- Ledger app database schema.
-- Run this once in your Supabase project: Dashboard > SQL Editor > New query > paste all > Run.
--
-- Every table has a `user_id` column tied to Supabase's built-in auth.users,
-- and Row Level Security (RLS) policies that only allow a user to see or
-- change their OWN rows. This is what makes it safe for multiple people to
-- use the same app and database without ever seeing each other's data.

-- ACCOUNTS -------------------------------------------------------------
create table if not exists accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  name text not null,
  type text not null,
  balance numeric not null default 0,
  balance_as_of date not null default current_date,
  created_at timestamptz not null default now()
);

-- CATEGORIES -------------------------------------------------------------
create table if not exists categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  name text not null,
  color text not null default '#93A398',
  created_at timestamptz not null default now(),
  unique (user_id, name)
);

-- MERCHANT RULES (remembers "this vendor = this category" like QBO's memory) --
create table if not exists merchant_rules (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  merchant_key text not null,
  category text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, merchant_key)
);

-- USER SETTINGS (one row per user; toggleable app preferences) --
create table if not exists user_settings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  suggest_bulk_categorize boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id)
);

-- BUDGETS (one row per user per category = the monthly limit) -----------
create table if not exists budgets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  category text not null,
  monthly_limit numeric not null default 0,
  created_at timestamptz not null default now(),
  unique (user_id, category)
);

-- TRANSACTIONS -------------------------------------------------------------
create table if not exists transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  date date not null,
  description text not null,
  category text not null,
  amount numeric not null,
  account text not null,
  is_transfer boolean not null default false,
  transfer_group_id uuid,
  created_at timestamptz not null default now()
);

-- SAVINGS GOALS -------------------------------------------------------------
create table if not exists goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  name text not null,
  icon text not null default 'Target',
  target numeric not null,
  current numeric not null default 0,
  target_date date,
  created_at timestamptz not null default now()
);

-- ASSETS -------------------------------------------------------------
create table if not exists assets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  name text not null,
  category text not null,
  value numeric not null default 0,
  created_at timestamptz not null default now()
);

-- LIABILITIES (debts) -------------------------------------------------------------
create table if not exists liabilities (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  name text not null,
  category text not null,
  value numeric not null default 0,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Row Level Security: turn it on, then add "only your own rows" rules
-- to every table above. Without this, ANY logged-in user could read or
-- edit ANY other user's data through the API.
-- ---------------------------------------------------------------------

alter table accounts enable row level security;
alter table categories enable row level security;
alter table budgets enable row level security;
alter table transactions enable row level security;
alter table goals enable row level security;
alter table assets enable row level security;
alter table liabilities enable row level security;
alter table merchant_rules enable row level security;
alter table user_settings enable row level security;

do $$
declare
  t text;
begin
  foreach t in array array['accounts','categories','budgets','transactions','goals','assets','liabilities','merchant_rules','user_settings']
  loop
    execute format('
      create policy "select own rows" on %I
        for select using (auth.uid() = user_id);
    ', t);
    execute format('
      create policy "insert own rows" on %I
        for insert with check (auth.uid() = user_id);
    ', t);
    execute format('
      create policy "update own rows" on %I
        for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
    ', t);
    execute format('
      create policy "delete own rows" on %I
        for delete using (auth.uid() = user_id);
    ', t);
  end loop;
end $$;
