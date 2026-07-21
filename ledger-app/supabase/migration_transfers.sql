-- Migration: adds transfer support to transactions.
-- Run this once in Supabase: Dashboard > SQL Editor > New query > paste > Run.
-- Safe to run even though your transactions table already has data — this
-- only adds two new columns, it doesn't touch any existing rows.

alter table transactions
  add column if not exists is_transfer boolean not null default false;

alter table transactions
  add column if not exists transfer_group_id uuid;

-- What these do:
--   is_transfer: marks a row as "money moving between your own accounts"
--     (e.g. paying your credit card from checking), so it's correctly
--     excluded from your spending and income totals instead of being
--     double-counted or showing up as fake "income."
--   transfer_group_id: links the two rows a transfer creates (the money
--     leaving one account and arriving in another) so they can be deleted
--     together as a pair.
