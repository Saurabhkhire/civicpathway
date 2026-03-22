# Wipe all resident data (fresh demo each run)

## Option A — Auto-clear when the server starts (default in dev)

**Default behavior:** When **`NODE_ENV` is not `production`** (normal `npm run dev`), the server **automatically deletes** (in order) **`event_signups` → `events` → `residents`** on startup.

To **keep data** between restarts, add to **`server/.env`**:

```env
CLEAR_RESIDENTS_ON_START=false
```

**Production:** Auto-clear is **off** unless you explicitly set `CLEAR_RESIDENTS_ON_START=true` (not recommended unless you know why).

---

## Option B — Clear without restarting

1. In **`server/.env`** set a secret:

   ```env
   DEMO_RESET_SECRET=your-long-random-string
   ```

2. Call the API (PowerShell example):

   ```powershell
   Invoke-RestMethod -Uri "http://localhost:5000/api/dev/clear-residents" -Method POST -ContentType "application/json" -Body '{"secret":"your-long-random-string"}'
   ```

---

## If delete fails (Supabase RLS)

If you enabled **Row Level Security** on `residents` and did not add a **DELETE** policy for the anon key, clears will fail.

**Quick fix for local demo** (Supabase → SQL Editor):

```sql
-- Allow anon to delete rows (demo only — tighten for production)
create policy "demo_allow_all_delete"
on public.residents
for delete
to anon
using (true);
```

Or use the **service role** key only on the server (never in the browser) and swap the server Supabase client to use it — more secure for production patterns.

---

## Manual wipe (no code)

Supabase → **Table Editor** → `residents` → select all → delete rows (if UI allows).
