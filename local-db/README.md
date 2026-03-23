# Local PostgreSQL (no Supabase)

1. Start Postgres, e.g. with Docker:

   ```bash
   docker compose -f local-db/docker-compose.yml up -d
   ```

2. In `server/.env`:

   ```env
   USE_SUPABASE=false
   DATABASE_URL=postgresql://civic:civic@localhost:5432/civicpathway
   ```

3. Apply schema (once):

   ```bash
   cd server && npm run db:local:apply
   ```

4. **Wipe on restart (default for local):** Each `npm run dev` clears `event_signups`, `events`, and `residents`. To **keep** data between restarts, set:

   ```env
   CLEAR_RESIDENTS_ON_START=false
   ```

5. **Load 50 demo residents** after the server is running:

   ```bash
   cd server && npm run seed:local
   ```

   Same as `npm run seed:intake`. Use `SEED_COUNT=100` to change count.

6. Optional: leave `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` empty in `client/.env` — the admin UI polls the API instead of Supabase Realtime.

7. Run server + client: `npm run dev` in `server/` and `client/`.
