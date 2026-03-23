# Civic Pathways — Architecture

> Reference for developers. Describes the full codebase, data flow, and integrations.

---

## Project Overview

**What it is:** A civic tech platform where residents submit community needs via a form, and coordinators manage, tag, assign, and track them through a live admin dashboard. AI assists with role suggestions, event ideas, theme clustering, and social outreach.

**Stack:** React 18 (Vite) · Node.js (Express) · **Supabase or local PostgreSQL** (`USE_SUPABASE` in `server/.env`) · Tailwind CSS · TypeScript · Gemini/OpenAI

**DB access:** `server/src/lib/db/residentsRepo.ts` and `eventsRepo.ts` use **Supabase JS** when `USE_SUPABASE=true`, else **`pg`** + `DATABASE_URL`. `GET /api/config` tells the client whether to use Supabase Realtime or polling.

---

## Tech Stack

```
# Frontend (client/)
react: 18.x
vite: 5.x
typescript: 5.x
react-router-dom: 6.x
supabase-js: 2.x
tailwindcss: 3.x

# Backend (server/)
node: 20.x
express: 4.x
typescript: 5.x
supabase-js: 2.x (when USE_SUPABASE=true)
pg: 8.x (when USE_SUPABASE=false)
@google-cloud/vertexai, @google/generative-ai (Gemini)
openai (fallback)
cors: 2.x
```

---

## Folder Structure

```
civicpathway/
├── client/
│   ├── src/
│   │   ├── components/
│   │   │   ├── intake/          IntakeForm
│   │   │   ├── dashboard/       StatsRow, IssueBarChart, EngagementChart, ZipChart, ClusteredThemesSection
│   │   │   ├── residents/       ResidentTable, ResidentDrawer, StatusBadge, TagInput
│   │   │   ├── assignments/     AssignmentPanel, RoleSuggestionsBox
│   │   │   └── ui/              Sidebar
│   │   ├── hooks/               useResidents
│   │   ├── lib/                 supabase, api, types, constants
│   │   ├── pages/               IntakePage, DashboardPage, ResidentsPage, ResidentDetailPage,
│   │   │                        AssignmentsPage, EventsPage, SocialOutreachPage
│   │   ├── layouts/             MainLayout, AdminLayout
│   │   ├── App.tsx
│   │   └── main.tsx
│   ├── vite.config.ts
│   └── package.json
│
├── server/
│   ├── src/
│   │   ├── routes/
│   │   │   ├── intake.ts        POST /api/intake
│   │   │   ├── residents.ts     GET/PATCH /api/residents
│   │   │   ├── events.ts        CRUD events, signups
│   │   │   ├── ai.ts            enrich, suggest-events, suggest-for-roles, cluster-themes, social-posts
│   │   │   └── dev.ts           clear-residents (with secret)
│   │   ├── lib/
│   │   │   ├── db/              pgPool, residentsRepo, eventsRepo (local PG)
│   │   │   ├── supabase.ts      getAnonSupabase, getServerSupabase (Supabase mode)
│   │   │   ├── useSupabase.ts   USE_SUPABASE env
│   │   │   ├── clearAllResidents.ts
│   │   │   ├── ai/
│   │   │   │   ├── geminiClient.ts   Gemini + OpenAI fallback, all AI prompts
│   │   │   │   └── types.ts
│   │   │   ├── types.ts
│   │   │   └── constants.ts
│   │   └── index.ts             Express app, auto-clear on dev start
│   ├── scripts/
│   │   ├── seed-intake.ts       Bulk synthetic residents
│   │   ├── wipe-data.ts         Delete all demo data
│   │   ├── apply-local-schema.ts
│   │   └── run-events-migration.ts
│   ├── tsconfig.json
│   └── package.json
│
├── local-db/
│   ├── schema.sql               Postgres schema (no Supabase publication)
│   ├── docker-compose.yml
│   └── README.md
│
├── supabase/migrations/
│   ├── 001_residents.sql
│   └── 002_events.sql
│
├── docs/
│   ├── PITCH_DEEP_DIVE_JUDGES_INVESTORS.md
│   ├── BACKLOG_PROBLEM_ALIGNMENT.md
│   ├── DEMO_DATA_RESET.md
│   └── GEMINI_VERTEX.md
│
├── ARCHITECTURE.md
└── README.md
```

---

## Database Schema

### `residents`

| Column | Type | Notes |
|--------|------|-------|
| id | uuid | PK |
| name, email, phone, zip | text | Required: name, email, zip |
| issue, issue_detail | text | Issue category + free text |
| urgency | int 1–5 | Default 3 |
| engagement_types | text[] | Volunteer, Events, Outreach, Organizer |
| availability, skills | text / text[] | |
| pathway | text | volunteer, advocate, leader, exploring |
| status | text | new, contacted, active |
| assigned_role | text | From ROLES constant |
| tags | text[] | Coordinator-added |
| notes | text | |
| created_at, updated_at | timestamptz | |

### `events`

| Column | Type | Notes |
|--------|------|-------|
| id | uuid | PK |
| title, description | text | |
| status | text | draft, scheduled, completed, cancelled |
| event_starts_at, location, zip | | Optional |
| ai_suggested | boolean | From AI suggestions |
| source_resident_id | uuid | FK residents |
| created_at, updated_at | timestamptz | |

### `event_signups`

| Column | Type | Notes |
|--------|------|-------|
| id | uuid | PK |
| event_id | uuid | FK events CASCADE |
| resident_id | uuid | FK residents CASCADE |
| role | text | organizer, volunteer |
| created_at | timestamptz | Unique (event_id, resident_id) |

---

## API Routes

| Method | Path | Purpose |
|--------|------|---------|
| GET | /api/config | `{ useSupabaseRealtime, database }` for client Realtime vs polling |

### Intake & Residents

| Method | Path | Purpose |
|--------|------|---------|
| POST | /api/intake | Create resident from public form |
| GET | /api/residents | List with filters (status, issue, engagement, search) |
| GET | /api/residents/:id | Single resident |
| PATCH | /api/residents/:id | Update status, role, tags, notes |

### Events

| Method | Path | Purpose |
|--------|------|---------|
| GET | /api/events | List events with signups |
| POST | /api/events | Create event |
| PATCH | /api/events/:id | Update event |
| POST | /api/events/:id/signups | Assign resident as organizer/volunteer |
| DELETE | /api/events/:id/signups/:residentId | Remove signup |

### AI

| Method | Path | Purpose |
|--------|------|---------|
| POST | /api/ai/enrich/:id | Tags, role, events suggestion for one resident |
| POST | /api/ai/suggest-events | Event ideas with suggested organizers/volunteers |
| POST | /api/ai/suggest-for-roles | Top 3 per role / issue / issue+role (10+ unassigned) |
| GET | /api/ai/cluster-themes | Common themes from issue_detail (?zip= optional) |
| POST | /api/ai/social-posts | Social media posts per theme |

### Dev

| Method | Path | Purpose |
|--------|------|---------|
| POST | /api/dev/clear-residents | Wipe all data (requires DEMO_RESET_SECRET) |

---

## AI Layer

- **Primary:** Gemini (Vertex AI or Google AI Studio)
- **Fallback:** OpenAI when Gemini fails (if `OPENAI_API_KEY` set)
- **Provider:** `GEMINI_PROVIDER=vertex|studio` or auto-detect from env

**Functions in `geminiClient.ts`:**

- `enrichResidentWithGemini` — tags, suggested_role, suggested_events
- `suggestCommunityEventsWithGemini` — events + suggested_organizers, suggested_volunteers
- `suggestTopCandidatesForRoles` — mode: role | issue | issue_role
- `clusterIssuesIntoThemes` — group by issue, cluster issue_detail
- `suggestSocialPostsForThemes` — social posts per theme

---

## Client Routes

| Path | Page | Description |
|------|------|-------------|
| /intake | IntakePage | 4-step public form |
| /admin/dashboard | DashboardPage | Stats, charts, common themes, role hint |
| /admin/residents | ResidentsPage | Table, filters, status cycle, edit drawer |
| /admin/residents/:id | ResidentDetailPage | Full resident edit |
| /admin/assignments | AssignmentsPage | Assigned by role, unassigned, AI role suggestions |
| /admin/events | EventsPage | AI event ideas, create draft, assign organizers/volunteers |
| /admin/social | SocialOutreachPage | AI social posts per theme |

---

## Key Behaviors

**Realtime:** Supabase subscription in `useResidents` updates UI without refresh.

**Wipe on start:** **Local** (`USE_SUPABASE=false`): wipes by default each boot; set `CLEAR_RESIDENTS_ON_START=false` to keep data. **Supabase:** keeps data by default; set `CLEAR_RESIDENTS_ON_START=true` to wipe each boot. Use `SUPABASE_SERVICE_ROLE_KEY` if Supabase RLS blocks deletes.

**Port 5000:** `npm run dev` runs `predev` first, which kills any process on port 5000 to avoid "address in use" on restart. Manual: `npm run stop`.

**Wipe script:** `npm run wipe` from server/ deletes all demo data.

**Seed script:** `npm run seed:intake` inserts 50 synthetic residents (SEED_COUNT, SEED_EMAIL_TAG env).

---

## Environment Variables

**server/.env**

- `USE_SUPABASE` — `true` (default) or `false` (local Postgres via `DATABASE_URL`)
- `DATABASE_URL` — required when `USE_SUPABASE=false`
- `SUPABASE_URL`, `SUPABASE_ANON_KEY` — required when `USE_SUPABASE=true`
- `SUPABASE_SERVICE_ROLE_KEY` — recommended when using Supabase (RLS / wipe)
- `PORT` — default 5000
- `CLEAR_RESIDENTS_ON_START` — explicit `true`/`false` overrides defaults (local: default wipe; Supabase: default keep)
- `DEMO_RESET_SECRET` — for POST /api/dev/clear-residents
- Gemini: `GOOGLE_CLOUD_PROJECT`, `GEMINI_API_KEY`, or `GOOGLE_API_KEY`
- OpenAI fallback: `OPENAI_API_KEY`, `OPENAI_MODEL`

**client/.env**

- `VITE_API_URL` — leave empty for proxy
- `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` — for Realtime when server uses Supabase; optional for local DB (polling)
- `VITE_USE_SUPABASE=false` — force polling even if server is on Supabase

---

## Constants (lib/constants.ts)

- **ISSUES:** Affordable Housing, Public Safety, Education, Transit, Climate, Healthcare, Jobs, Parks, Other
- **ENGAGEMENTS:** Volunteer, Events, Outreach, Organizer
- **ROLES:** Community Organizer, Outreach Lead, Event Coordinator, Canvasser, Data Analyst, Social Media Lead, Block Captain
- **SKILLS, AVAILABILITIES** — used in intake and AI prompts
