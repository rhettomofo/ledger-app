# Ledger

A personal budgeting app, now wired up to Supabase (database + login) so it can
be hosted for real and used by more than one person.

## What's included right now

- Email/password sign up and sign in (each user only ever sees their own data)
- **Forgot password** flow (emails a reset link) and **change password** from within the app
- **Overview** — total balance, this month's spending/income, spend by category
- **Accounts** — add, rename, edit balance, delete
- **Transactions** — add, search, delete
- **Budgets** — set a monthly limit per category, see progress
- **Import CSV** — drag-and-drop a bank/card export, with automatic column detection, automatic categorization (using your bank's own category if it provides one, otherwise a keyword guess), duplicate detection against your existing transactions, and a sign-flip option for credit card statements
- **Savings Goals** — set a target amount and date per goal, log contributions, track progress
- **Assets & Debts** — track what you own and what you owe, with a real Net Worth figure (cash + assets − debts) shown on Overview

## Notes

Everything above is fully wired to the real database — nothing left to build for the core feature set from the original prototype.

---

## 1. Create a free Supabase project

1. Go to [supabase.com](https://supabase.com), sign up, and create a new project (free tier).
2. Once it's ready, go to **SQL Editor** in the left sidebar.
3. Open `supabase/schema.sql` from this project, copy all of it, paste it into
   the SQL Editor, and click **Run**. This creates all the tables and locks
   them down so users can only see their own data.
4. Go to **Project Settings > API**. You'll need two values from this page:
   - **Project URL**
   - **anon / public key**

## 2. Configure your environment variables

1. In this project folder, copy `.env.local.example` to a new file named `.env.local`.
2. Paste in your Project URL and anon key from step 1.
3. Never commit `.env.local` — it's already in `.gitignore`.

## 3. Run it locally to test

```bash
npm install
npm run dev
```

Open http://localhost:3000, sign up with an email/password, and you should
land on the dashboard.

> Note: by default, Supabase requires confirming your email before you can
> sign in. For quick local testing, you can turn this off in
> **Authentication > Providers > Email > Confirm email** (toggle off).
> Leave it ON before real users start signing up.

> Also for the **"Forgot password" email link to work**, go to
> **Authentication > URL Configuration** in Supabase and add your app's URL
> (e.g. `http://localhost:3000` while testing, and your real domain once
> deployed) to the **Redirect URLs** list. Otherwise the reset link will be
> rejected.

## 4. Push this project to GitHub

```bash
git init
git add .
git commit -m "Initial commit"
```

Create a new repository on GitHub, then push this project to it (GitHub will
show you the exact commands after you create the repo).

## 5. Deploy to Vercel (free)

1. Go to [vercel.com](https://vercel.com) and sign up (you can sign in with GitHub).
2. Click **Add New > Project**, and import the GitHub repo you just pushed.
3. In the import screen, expand **Environment Variables** and add the same two
   values from your `.env.local`:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
4. Click **Deploy**. Vercel will build it and give you a live URL like
   `ledger-app.vercel.app`.

## 6. Point your own domain at it

1. In your Vercel project, go to **Settings > Domains** and add the domain you own.
2. Vercel will show you exactly which DNS record(s) to add at your domain
   registrar (usually a CNAME or A record).
3. Update that at wherever you bought the domain. It can take a few minutes
   to a few hours to fully take effect.
4. Vercel handles HTTPS/SSL automatically once the domain is verified.

---

## Notes on the free tier

- **Supabase free projects pause after a week of no activity.** If nobody
  visits the app for 7 days, it goes to sleep — the next visit will show an
  error until you click "restore" in the Supabase dashboard (takes under a
  minute). Fine for personal/family use; worth knowing.
- **Vercel's free tier** has no sleep behavior — the app itself is always
  reachable; it's specifically the database that can pause.
