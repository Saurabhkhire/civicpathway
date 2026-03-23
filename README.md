# Civic Pathways

A civic tech platform where residents submit community needs via a form, and coordinators manage, tag, assign, and track them through a live admin dashboard. AI assists with role suggestions, event ideas, theme clustering, and social outreach.

## Features

- **Intake form** — 4-step public form (issue, engagement, skills, availability)
- **Resident dashboard** — Stats, charts, common themes, live updates
- **Assignments** — Assign roles, AI-suggested top candidates per role/issue
- **Events** — AI event suggestions with organizers/volunteers, create drafts, assign people
- **Social outreach** — AI-generated social posts per theme

## Stack

- **Frontend:** React 18 (Vite) + TypeScript + Tailwind CSS
- **Backend:** Node.js (Express) + TypeScript
- **Database:** Supabase **or** local JSON file (`USE_SUPABASE=false` in `server/.env` — no Postgres)
- **AI:** Gemini (Vertex or AI Studio) with OpenAI fallback

## Setup

### 1. Supabase

1. Create a [Supabase](https://supabase.com) project
2. Run migrations in Supabase → **SQL Editor** (in order):
   - `supabase/migrations/001_residents.sql`
   - `supabase/migrations/002_events.sql` (events + event_signups — required for Events page)
   - `supabase/migrations/003_rls_policies.sql` (optional — fixes empty API when RLS is on and there are no policies)

   If you see "Could not find the table 'public.events' in the schema cache", run `002_events.sql` and wait a few seconds for the schema cache to refresh (or run `NOTIFY pgrst, 'reload schema'` in SQL Editor).
3. Copy your project URL and anon key from Settings → API

### 1b. Local mode (no Supabase, no Postgres)

Set in **`server/.env`**:

```env
USE_SUPABASE=false
```

Data is stored in **`server/data/local-store.json`** (gitignored). Override with **`LOCAL_DB_PATH`** (path relative to `server/` unless absolute).

The admin UI calls **`GET /api/config`** and **polls** residents (no browser Realtime). You can leave **`VITE_SUPABASE_*`** empty.

**Local defaults:** Each server start **wipes** the JSON store (set **`CLEAR_RESIDENTS_ON_START=false`** to keep data). The API then **auto-seeds 50** demo residents (`AUTO_SEED_DEMO=false` to skip; **`SEED_COUNT`** to change). You can still run **`npm run seed:local`** manually.

**Dev tip:** `tsx watch` **ignores `server/data/`** so writing `local-store.json` no longer restarts the server and clears your data right after seeding.

Optional: **`local-db/README.md`** documents Docker Postgres for advanced use; the app does not require it when **`USE_SUPABASE=false`**.

### 2. Server (and full stack)

**Easiest — one command from the repo root** (starts API **:5000** + Vite **:3000**):

```bash
# From civicpathway/ (not server/): install deps in server/ and client/ first if you haven’t
npm run dev
```

**Or run them separately:**

```bash
cd server
cp .env.example .env
# Edit .env: USE_SUPABASE=true + SUPABASE_* OR USE_SUPABASE=false (local JSON file)
npm install
npm run dev
```

Server runs at **http://localhost:5000**

**Data / wipe on start:**

| Mode | Default on `npm run dev` | To change |
|------|---------------------------|-----------|
| **Local** (`USE_SUPABASE=false`) | Wipes JSON file store each start | `CLEAR_RESIDENTS_ON_START=false` to keep data |
| **Supabase** (`USE_SUPABASE=true`) | Keeps data | `CLEAR_RESIDENTS_ON_START=true` to wipe each start |

Manual wipe once: **`npm run wipe`** from `server/`. Supabase: add **`SUPABASE_SERVICE_ROLE_KEY`** if RLS blocks deletes. See **`docs/DEMO_DATA_RESET.md`**.

**50 demo residents:** from **`server/`** run **`npm run seed:intake`** or **`npm run seed:local`** (same script; use after the server is up, especially after a local wipe). Override: `SEED_COUNT=100 npm run seed:local`. Optional: `SEED_EMAIL_TAG=mydemo`. Emails use `@intake.test`.

### 3. Client

If you used **`npm run dev` at the repo root**, the client is already starting with the server.

**Or only the frontend:**

```bash
cd client
cp .env.example .env
# Edit .env:
# VITE_API_URL=          (leave empty in dev → calls http://127.0.0.1:5000 directly)
# VITE_SUPABASE_URL=     your Supabase project URL
# VITE_SUPABASE_ANON_KEY= your Supabase anon key
npm install
npm run dev
```

Client runs at **http://localhost:3000**

In **development**, with **`VITE_API_URL` empty**, the UI calls the API at **`http://127.0.0.1:5000`** directly (CORS is open). The backend must be running (root **`npm run dev`** or **`cd server && npm run dev`**).

**“Cannot reach the API”** — check:

1. Server terminal shows **`Civic Pathways server on port 5000`**. If not, fix **`server/.env`** (e.g. copy from **`.env.example`**) — missing env can exit before listen.
2. In a browser open **`http://127.0.0.1:5000/api/config`** — you should see JSON. If that fails, it’s firewall/antivirus or the server isn’t bound to port 5000.
3. **`client/.env`**: remove any wrong **`VITE_API_URL`** line, or set **`VITE_API_URL=http://127.0.0.1:5000`** explicitly.
4. Run the client with **`npm run dev`** (port **3000**), not opening `index.html` as a file.

### 4. AI (optional)

For role suggestions, event ideas, theme clustering, and social posts:

- **Gemini:** `GOOGLE_CLOUD_PROJECT` + Vertex config, or `GEMINI_API_KEY` / `GOOGLE_API_KEY` for AI Studio. See `docs/GEMINI_VERTEX.md`.
- **OpenAI fallback:** Set `OPENAI_API_KEY` in `server/.env`; used when Gemini fails.
- If neither is configured, AI features are skipped.

### Scripts

| Command | Where | Purpose |
|---------|-------|---------|
| `npm run dev` | **repo root** | Starts **server** (:5000) and **client** (:3000) together (`concurrently`) |
| `npm run dev` | `server/` | API only (**predev** frees **5000**, **3000**, **5173** if something is listening) |
| `npm run dev` | `client/` | Vite only — same **predev** port cleanup |
| `npm run ports:free` | repo root or `server/` | Kill listeners on **5000** (API), **3000** / **5173** (Vite) |
| `npm run stop` | `server/` | Same as `ports:free` |
| `npm run wipe` | `server/` | Delete all demo data (residents, events, signups) |
| `npm run seed:intake` | `server/` | Insert 50 synthetic residents (Supabase or local) |
| `npm run seed:local` | `server/` | Same as `seed:intake` — writes to local JSON when **`USE_SUPABASE=false`** |
| `npm run migrate:events` | `server/` | Apply `002_events.sql` to **Supabase** (not used for local file mode) |
| `npm run db:local:apply` | `server/` | No-op message: local file mode has no SQL schema (legacy script) |

**`migrate:events`:** Add **`DATABASE_PASSWORD`** (Supabase → Settings → Database) next to **`SUPABASE_URL`** in `server/.env`. The script tries the **session pooler** first (works on IPv4 / when `db.*.supabase.co` does not resolve), then **direct**, then **`DATABASE_URL`** if set. Plain-text `DATABASE_PASSWORD` avoids URL-encoding issues.

## Routes

| Path | Description |
|------|-------------|
| `/intake` | Public form for residents to submit |
| `/admin/dashboard` | Stats and charts |
| `/admin/residents` | Resident table with filters |
| `/admin/residents/:id` | Single resident edit |
| `/admin/assignments` | Role assignment panel |
| `/admin/events` | Events: AI suggestions (with suggested organizers/volunteers), drafts, assign |
| `/admin/social` | Social outreach: AI-generated posts per theme for social media |

## Documentation

- **`ARCHITECTURE.md`** — Full architecture, API routes, schema, AI layer
- `docs/PITCH_DEEP_DIVE_JUDGES_INVESTORS.md` — narrative for judges & investors
- `docs/BACKLOG_PROBLEM_ALIGNMENT.md` — prioritized backlog vs problem statement
- `docs/GEMINI_VERTEX.md` — Gemini/Vertex setup
- `docs/DEMO_DATA_RESET.md` — demo wipe behavior

## Project Structure

```
civicpathway/
├── client/       # React frontend (Vite)
├── server/       # Node.js API (Express), AI routes, scripts
├── supabase/     # Migrations (residents, events, event_signups)
└── docs/         # PITCH, BACKLOG, GEMINI, DEMO_DATA_RESET
```
