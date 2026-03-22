# Civic Pathways — Architecture Spec
> Feed this file to Cursor. It contains every decision needed to generate the full codebase.

---

## Project Overview

**What it is:** A civic tech platform where residents submit community needs via a form, and coordinators manage, tag, assign, and track those residents through a live admin dashboard.

**Demo goal:** Submit form → resident appears in dashboard instantly → coordinator tags + assigns role → status updates in one click.

**Stack:** React 18 (Vite) · Node.js (Express) · Supabase (Postgres + Realtime) · Tailwind CSS · TypeScript

---

## Tech Stack — Exact Versions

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
supabase-js: 2.x
cors: 2.x
```

No authentication needed for MVP. No Redux. No Zustand. State lives in a custom hook + Supabase realtime.

---

## Folder Structure

```
civicpathway/
├── client/                          # React (Vite) frontend — port 3000
│   ├── src/
│   │   ├── components/
│   │   │   ├── intake/
│   │   │   │   └── IntakeForm.tsx
│   │   │   ├── dashboard/
│   │   │   │   ├── StatsRow.tsx
│   │   │   │   ├── IssueBarChart.tsx
│   │   │   │   ├── EngagementChart.tsx
│   │   │   │   └── ZipChart.tsx
│   │   │   ├── residents/
│   │   │   │   ├── ResidentTable.tsx
│   │   │   │   ├── ResidentDrawer.tsx
│   │   │   │   ├── StatusBadge.tsx
│   │   │   │   └── TagInput.tsx
│   │   │   ├── assignments/
│   │   │   │   └── AssignmentPanel.tsx
│   │   │   └── ui/
│   │   │       └── Sidebar.tsx
│   │   ├── hooks/
│   │   │   └── useResidents.ts
│   │   ├── lib/
│   │   │   ├── supabase.ts          # Browser Supabase client (realtime)
│   │   │   ├── api.ts               # fetch wrapper for Node API
│   │   │   ├── types.ts
│   │   │   └── constants.ts
│   │   ├── pages/
│   │   │   ├── IntakePage.tsx
│   │   │   ├── DashboardPage.tsx
│   │   │   ├── ResidentsPage.tsx
│   │   │   ├── ResidentDetailPage.tsx
│   │   │   └── AssignmentsPage.tsx
│   │   ├── layouts/
│   │   │   ├── MainLayout.tsx
│   │   │   └── AdminLayout.tsx
│   │   ├── App.tsx
│   │   └── main.tsx
│   ├── index.html
│   ├── vite.config.ts
│   └── package.json
│
├── server/                          # Node.js (Express) backend — port 5000
│   ├── src/
│   │   ├── routes/
│   │   │   ├── intake.ts            # POST /api/intake
│   │   │   └── residents.ts         # GET /api/residents, PATCH /api/residents/:id
│   │   ├── lib/
│   │   │   ├── supabase.ts          # Server Supabase client
│   │   │   ├── types.ts
│   │   │   └── constants.ts
│   │   └── index.ts                 # Express app, CORS, routes
│   ├── tsconfig.json
│   └── package.json
│
├── supabase/
│   └── migrations/
│       └── 001_residents.sql
│
├── ARCHITECTURE.md
└── CURSOR_PROMPT.md
```

---

## Database Schema

### Single table: `residents`

```sql
create table residents (
  id              uuid primary key default gen_random_uuid(),
  name            text not null,
  email           text not null,
  phone           text,
  zip             text not null,
  issue           text,
  issue_detail    text,
  urgency         integer default 3 check (urgency between 1 and 5),
  engagement_types text[],
  availability    text,
  skills          text[],
  pathway         text,
  status          text default 'new' check (status in ('new','contacted','active')),
  assigned_role   text,
  tags            text[],
  notes           text,
  created_at      timestamptz default now(),
  updated_at      timestamptz default now()
);

create or replace function update_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger residents_updated_at
  before update on residents
  for each row execute function update_updated_at();

alter publication supabase_realtime add table residents;
```

### Enums (enforced in app)

| Field | Values |
|---|---|
| `status` | `new` · `contacted` · `active` |
| `pathway` | `volunteer` · `advocate` · `leader` · `exploring` |
| `assigned_role` | `Community Organizer` · `Outreach Lead` · `Event Coordinator` · `Canvasser` · `Data Analyst` · `Social Media Lead` · `Block Captain` |
| `issue` | `Affordable Housing` · `Public Safety` · `Education` · `Transit` · `Climate` · `Healthcare` · `Jobs` · `Parks` · `Other` |
| `engagement_types` | `Volunteer` · `Events` · `Outreach` · `Organizer` |

---

## TypeScript Types

Shared between client and server. Define in both `client/src/lib/types.ts` and `server/src/lib/types.ts` (or use a shared package — for MVP, duplicate is fine).

```typescript
export type ResidentStatus = 'new' | 'contacted' | 'active'
export type ResidentPathway = 'volunteer' | 'advocate' | 'leader' | 'exploring'

export interface Resident {
  id: string
  name: string
  email: string
  phone?: string
  zip: string
  issue?: string
  issue_detail?: string
  urgency: number
  engagement_types: string[]
  availability?: string
  skills: string[]
  pathway?: ResidentPathway
  status: ResidentStatus
  assigned_role?: string
  tags: string[]
  notes?: string
  created_at: string
  updated_at: string
}

export interface ResidentCreateInput {
  name: string
  email: string
  phone?: string
  zip: string
  issue?: string
  issue_detail?: string
  urgency: number
  engagement_types: string[]
  availability?: string
  skills: string[]
  pathway?: ResidentPathway
}

export interface ResidentUpdateInput {
  status?: ResidentStatus
  assigned_role?: string | null
  tags?: string[]
  notes?: string
  pathway?: ResidentPathway
}

export interface DashboardStats {
  total: number
  active: number
  assigned: number
  byIssue: { label: string; count: number }[]
  byEngagement: { label: string; count: number }[]
  byZip: { label: string; count: number }[]
  byStatus: { label: string; count: number }[]
  topIssue: string
}
```

---

## API Routes (Express)

Base URL: `http://localhost:5000` (or `VITE_API_URL` in client env)

### `POST /api/intake`

**Purpose:** Create a new resident from the public intake form.

**Request body:** `ResidentCreateInput` (JSON)

**Logic:**
1. Validate: `name`, `email`, `zip` required
2. Insert into `residents` with `status = 'new'`
3. Return `{ id, created_at }`

**Response:** `201` with `{ id, created_at }` or `400` with `{ error: string }`

---

### `GET /api/residents`

**Purpose:** List residents with optional filters.

**Query params:**
```
status?:     'new' | 'contacted' | 'active'
issue?:      string
engagement?: string
search?:     string  (matches name or email, case-insensitive)
```

**Logic:**
1. Build Supabase query with filters
2. Order by `created_at DESC`
3. Return `Resident[]`

---

### `PATCH /api/residents/:id`

**Purpose:** Update coordinator-editable fields.

**Request body:** `ResidentUpdateInput` (JSON)

**Logic:**
1. Validate `id` is UUID
2. Partial update
3. Return updated `Resident`

---

## Client API Helper — `client/src/lib/api.ts`

```typescript
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000'

export async function createResident(data: ResidentCreateInput) {
  const res = await fetch(`${API_URL}/api/intake`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.error || 'Failed to create resident')
  }
  return res.json()
}

export async function getResidents(params?: { status?: string; issue?: string; engagement?: string; search?: string }) {
  const q = new URLSearchParams(params as Record<string, string>).toString()
  const res = await fetch(`${API_URL}/api/residents${q ? '?' + q : ''}`)
  if (!res.ok) throw new Error('Failed to fetch residents')
  return res.json()
}

export async function updateResident(id: string, data: ResidentUpdateInput) {
  const res = await fetch(`${API_URL}/api/residents/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.error || 'Failed to update resident')
  }
  return res.json()
}
```

---

## Custom Hook — `client/src/hooks/useResidents.ts`

```typescript
interface UseResidentsReturn {
  residents: Resident[]
  loading: boolean
  error: string | null
  createResident: (data: ResidentCreateInput) => Promise<{ id: string }>
  updateResident: (id: string, data: ResidentUpdateInput) => Promise<void>
  stats: DashboardStats
}
```

**Implementation:**
- Fetch residents via `getResidents()` on mount
- Subscribe to Supabase realtime on `residents` table
- On INSERT: prepend to state
- On UPDATE: replace in state by id
- Compute `stats` from residents array
- `updateResident` calls API, updates state optimistically

---

## Routing (React Router)

```
/                    → redirect to /intake
/intake              → IntakePage (IntakeForm)
/admin               → AdminLayout wrapper
/admin/dashboard     → DashboardPage
/admin/residents     → ResidentsPage
/admin/residents/:id → ResidentDetailPage
/admin/assignments   → AssignmentsPage
```

---

## Pages — Detailed Spec

### `/intake` — Public intake form

**Component:** `IntakeForm.tsx` — 4-step wizard with progress bar.

**Step 1:** name, email, phone, zip  
**Step 2:** issue, issue_detail, urgency (1–5)  
**Step 3:** engagement_types, skills, availability  
**Step 4:** pathway (4 radio cards)

**On submit:** `createResident()` via API → success state.

---

### `/admin/dashboard`

StatsRow + IssueBarChart + EngagementChart + ZipChart. Stats from `useResidents().stats`. Realtime via Supabase subscription.

---

### `/admin/residents`

Filter row + ResidentTable. Columns: avatar, name, email, issue, urgency, engagement, status (click to cycle), role, tags, date, Edit → ResidentDrawer.

---

### `/admin/residents/:id`

Same as ResidentDrawer content as full page. Fetches single resident by id.

---

### `/admin/assignments`

Two columns: Assigned by role (grouped cards) | Unassigned residents (quick-assign buttons).

---

## Admin Layout — `AdminLayout.tsx`

Fixed sidebar (220px, dark). Nav: Dashboard, Residents, Assignments. Bottom: live count. Topbar: title, date.

---

## Server Setup — `server/src/index.ts`

```typescript
import express from 'express'
import cors from 'cors'
import intakeRouter from './routes/intake'
import residentsRouter from './routes/residents'

const app = express()
app.use(cors({ origin: ['http://localhost:3000', 'http://127.0.0.1:3000'] }))
app.use(express.json())
app.use('/api/intake', intakeRouter)
app.use('/api/residents', residentsRouter)

const PORT = process.env.PORT || 5000
app.listen(PORT, () => console.log(`Server on port ${PORT}`))
```

---

## Environment Variables

**server/.env**
```
SUPABASE_URL=your_supabase_project_url
SUPABASE_ANON_KEY=your_supabase_anon_key
PORT=5000
```

**client/.env**
```
VITE_API_URL=http://localhost:5000
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

---

## Constants — `lib/constants.ts`

```typescript
export const ISSUES = [
  'Affordable Housing', 'Public Safety', 'Education',
  'Transit', 'Climate', 'Healthcare', 'Jobs', 'Parks', 'Other'
]

export const ENGAGEMENTS = ['Volunteer', 'Events', 'Outreach', 'Organizer']

export const AVAILABILITIES = [
  'A few hours/month', 'Several hours/week',
  'Part-time', 'Full-time', 'One-off'
]

export const ROLES = [
  'Community Organizer', 'Outreach Lead', 'Event Coordinator',
  'Canvasser', 'Data Analyst', 'Social Media Lead', 'Block Captain'
]

export const SKILLS = [
  'organizing', 'data', 'tech', 'comms', 'legal',
  'teaching', 'translation', 'fundraising', 'events',
  'social', 'spanish', 'canvassing', 'research'
]

export const STATUS_OPTIONS = ['new', 'contacted', 'active'] as const
```

---

## Styling — Tailwind

Color palette: green (primary), blue (info), amber (warnings), purple (roles), teal (skills), gray (neutrals).

---

## Build Order

1. Supabase project + run `001_residents.sql` + env vars
2. `server/src/lib/supabase.ts`, `types.ts`, `constants.ts`
3. `server/src/index.ts` + CORS
4. `POST /api/intake` route
5. `client/` — Vite + React + React Router + Tailwind setup
6. `client/src/lib/api.ts`, `types.ts`, `constants.ts`, `supabase.ts`
7. `IntakeForm.tsx` (full 4-step) wired to API
8. `GET /api/residents` route
9. `useResidents.ts` hook + realtime
10. `StatsRow` + `IssueBarChart` + dashboard page
11. `AdminLayout` + `Sidebar`
12. `ResidentTable` + `StatusBadge`
13. `PATCH /api/residents/:id` route
14. `ResidentDrawer` + `TagInput`
15. `AssignmentPanel`

---

## Key Behaviors

**Realtime:** Supabase subscription in `useResidents` updates UI without refresh.

**Status cycling:** Click badge → cycle new→contacted→active→new, fire PATCH immediately, optimistic.

**Tag input:** Type + Enter/comma = chip. × removes. Save sends full tags array.

**Charts:** Pure CSS bars, `width` percentage, `transition: width 0.6s ease`.

**Optimistic assignment:** Click role → move to assigned column, PATCH in background.

---

## What NOT to Build for MVP

- No authentication
- No email sending
- No AI classification
- No pagination
- No mobile responsive
- No unit tests
- No deployment/CI
