# Civic Pathways

A civic tech platform where residents submit community needs via a form, and coordinators manage, tag, assign, and track those residents through a live admin dashboard.

## Stack

- **Frontend:** React 18 (Vite) + TypeScript + Tailwind CSS
- **Backend:** Node.js (Express) + TypeScript
- **Database:** Supabase (PostgreSQL + Realtime)

## Setup

### 1. Supabase

1. Create a [Supabase](https://supabase.com) project
2. Run migrations in Supabase → **SQL Editor** (in order):
   - `supabase/migrations/001_residents.sql`
   - `supabase/migrations/002_events.sql` (events + organizer/volunteer signups)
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

**Demo data:** On each `npm run dev` start, **event signups, events, and residents** are **cleared automatically** (non-production). To keep data between restarts, set `CLEAR_RESIDENTS_ON_START=false` in `server/.env`. See `docs/DEMO_DATA_RESET.md`.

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

## Routes

| Path | Description |
|------|-------------|
| `/intake` | Public form for residents to submit |
| `/admin/dashboard` | Stats and charts |
| `/admin/residents` | Resident table with filters |
| `/admin/residents/:id` | Single resident edit |
| `/admin/assignments` | Role assignment panel |
| `/admin/events` | Events: AI suggestions, drafts, schedule, assign organizers/volunteers |

## Project Structure

```
civicpathway/
├── client/     # React frontend (Vite)
├── server/     # Node.js API (Express)
├── supabase/   # Database migrations
└── ARCHITECTURE.md
```
# civicpathway
