-- Migration: adds running-balance support to accounts.
-- Run this once in Supabase: Dashboard > SQL Editor > New query > paste > Run.
-- Safe to run even though your accounts table already has data — this only
-- adds a new column, it doesn't touch your existing rows' name/type/balance.

alter table accounts
  add column if not exists balance_as_of date not null default current_date;

-- After running this, go to the Accounts tab in the app and, for each
-- account, click the "as of" date and set it to whatever date your current
-- "balance" figure actually reflects (e.g. Jan 1, or whenever you last
-- checked your real bank balance). From then on, the app will automatically
-- add every transaction dated on or after that date to compute your live
-- balance, instead of you needing to update the number by hand.
