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
- **Database:** Supabase (PostgreSQL + Realtime)
- **AI:** Gemini (Vertex or AI Studio) with OpenAI fallback

## Setup

### 1. Supabase

1. Create a [Supabase](https://supabase.com) project
2. Run migrations in Supabase → **SQL Editor** (in order):
   - `supabase/migrations/001_residents.sql`
   - `supabase/migrations/002_events.sql` (events + event_signups — required for Events page)

   If you see "Could not find the table 'public.events' in the schema cache", run `002_events.sql` and wait a few seconds for the schema cache to refresh (or run `NOTIFY pgrst, 'reload schema'` in SQL Editor).
3. Copy your project URL and anon key from Settings → API

### 2. Server

```bash
cd server
cp .env.example .env
# Edit .env with your SUPABASE_URL and SUPABASE_ANON_KEY
npm install
npm run dev
```

Server runs at **http://localhost:5000**

**Demo data:** On each `npm run dev` start, **event signups, events, and residents** are cleared. To wipe manually: from `server/` run **`npm run wipe`**. If data persists (RLS blocking deletes), add **`SUPABASE_SERVICE_ROLE_KEY`** to `server/.env` (Supabase → Settings → API). See `docs/DEMO_DATA_RESET.md`. After startup, run `npm run seed:intake` for synthetic rows.

**Bulk test intakes (optional):** From `server/`, with `.env` configured, run **`npm run seed:intake`** to insert **50** synthetic residents (varied issues/details, like real form submissions). Only runs when you execute it — never on server start. Override count: `SEED_COUNT=100 npm run seed:intake`. Optional: `SEED_EMAIL_TAG=mydemo` to group emails. Use fake `@intake.test` addresses so you won’t collide with real users.

### 3. Client

```bash
cd client
cp .env.example .env
# Edit .env:
# VITE_API_URL=          (leave empty to use Vite proxy)
# VITE_SUPABASE_URL=     your Supabase project URL
# VITE_SUPABASE_ANON_KEY= your Supabase anon key
npm install
npm run dev
```

Client runs at **http://localhost:3000**

The Vite dev server proxies `/api` to the backend, so both must be running for full functionality.

### 4. AI (optional)

For role suggestions, event ideas, theme clustering, and social posts:

- **Gemini:** `GOOGLE_CLOUD_PROJECT` + Vertex config, or `GEMINI_API_KEY` / `GOOGLE_API_KEY` for AI Studio. See `docs/GEMINI_VERTEX.md`.
- **OpenAI fallback:** Set `OPENAI_API_KEY` in `server/.env`; used when Gemini fails.
- If neither is configured, AI features are skipped.

### Scripts

| Command | Where | Purpose |
|---------|-------|---------|
| `npm run dev` | `server/` | Starts server (kills any process on port 5000 first) |
| `npm run stop` | `server/` | Kill process on port 5000 |
| `npm run wipe` | `server/` | Delete all demo data (residents, events, signups) |
| `npm run seed:intake` | `server/` | Insert 50 synthetic residents (`SEED_COUNT=100` to override) |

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
