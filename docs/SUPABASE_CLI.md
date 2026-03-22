# Automate migrations (Supabase CLI)

Already done in this repo:

- `npx supabase init` — created `supabase/config.toml` (CLI project file).

**You must run** the steps below on your machine — they need **your** Supabase account and **database password** (we cannot run them for you).

## 1. Log in to Supabase CLI

**Option A — browser (easiest)**

```powershell
cd "d:\Projects\Civic Pathway\civicpathway"
npx supabase login
```

Follow the browser flow.

**Option B — access token (CI / no browser)**

1. Supabase Dashboard → **Account** → **Access Tokens** → create a token.
2. Run:

```powershell
npx supabase login --token YOUR_ACCESS_TOKEN
```

## 2. Link this folder to your hosted project

Use your **Postgres password** (the one from project creation, or reset under **Project Settings → Database**).

```powershell
cd "d:\Projects\Civic Pathway\civicpathway"
npx supabase link --project-ref zaabfxwciwjkjytfvufg -p YOUR_DATABASE_PASSWORD
```

(Replace `YOUR_DATABASE_PASSWORD` with your real password.)

## 3. Push migrations

```powershell
npx supabase db push
```

Or from repo root:

```powershell
npm run db:push
```

That applies everything under `supabase/migrations/` (including `001_residents.sql`) to your remote database.

## One-liner summary

```powershell
cd "d:\Projects\Civic Pathway\civicpathway"
npx supabase login
npx supabase link --project-ref zaabfxwciwjkjytfvufg -p YOUR_DB_PASSWORD
npx supabase db push
```

## If `db push` says “already exists”

The migration may already have been applied via the SQL Editor. That’s OK — you can leave the DB as-is or use Supabase’s migration history to reconcile.
