# Wipe all resident data (fresh demo each run)

## Option A — Auto-clear when the server starts (always in dev)

**Behavior:** When **`NODE_ENV` is not `production`** (normal `npm run dev`), the server **always** deletes (in order) **`event_signups` → `events` → `residents`** on startup — **no opt-out**, so every run is a **fresh database** for that stack.

**Production:** Auto-clear is **off** unless you explicitly set `CLEAR_RESIDENTS_ON_START=true` (rare; only if you intend to wipe on deploy).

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

## Option C — Wipe via npm script (no server needed)

From **`server/`**:

```bash
npm run wipe
```

Uses Supabase credentials from `server/.env`. Skips tables that don't exist.

---

## If delete fails (Supabase RLS)

If RLS blocks deletes with the anon key, clears will fail and you’ll see data persist across restarts.

**Recommended fix:** Add **`SUPABASE_SERVICE_ROLE_KEY`** to `server/.env` (Supabase → Settings → API → `service_role` secret). The clear logic uses this when set and bypasses RLS. **Never expose this key to the browser.**

**Alternative** (allow anon deletes — demo only, Supabase → SQL Editor):

```sql
create policy "demo_allow_all_delete" on public.residents for delete to anon using (true);
create policy "demo_allow_all_delete_events" on public.events for delete to anon using (true);
create policy "demo_allow_all_delete_signups" on public.event_signups for delete to anon using (true);
```

---

## Manual wipe (no code)

Supabase → **Table Editor** → `residents` → select all → delete rows (if UI allows).
