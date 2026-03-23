# Wipe all resident data (fresh demo each run)

## Option A — Auto-clear when the server starts

**Local file store (`USE_SUPABASE=false`):** The server **wipes** the JSON file (residents, events, signups) on **every** start by default (empty store after each `npm run dev`). To **keep** data between restarts:

```env
CLEAR_RESIDENTS_ON_START=false
```

**Supabase (`USE_SUPABASE=true`):** Wipe on start is **off** by default. To wipe every start:

```env
CLEAR_RESIDENTS_ON_START=true
```

**Synthetic rows:** With **local JSON** (`USE_SUPABASE=false`), the server **auto-seeds 50** after each wipe on start (`AUTO_SEED_DEMO=false` to disable). You can still run **`npm run seed:intake`** / **`seed:local`**. For **Supabase**, run the seed script manually after a wipe.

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

With **`USE_SUPABASE=true`**, uses Supabase keys from `server/.env`. With **`USE_SUPABASE=false`**, clears the local JSON store.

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
