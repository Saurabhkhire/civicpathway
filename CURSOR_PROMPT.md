# Cursor Prompt — Civic Pathways (React + Node.js)

Paste this into Cursor chat after attaching ARCHITECTURE.md.

---

## The Prompt

```
I'm building Civic Pathways — a civic tech platform for a hackathon.

I've attached ARCHITECTURE.md which contains the complete spec:
- Full folder structure (React frontend + Node.js backend)
- Database schema (Supabase)
- All TypeScript types
- Every API route with request/response shapes
- Every page and component with exact behavior
- The custom hook for state + realtime
- Build order (follow this exactly)

Please build this step by step following the build order in the spec.

Stack: React 18 (Vite) + Node.js (Express) + TypeScript + Tailwind CSS + Supabase.

Start with steps 1–4:
1. Create server/src/lib/supabase.ts, server/src/types.ts, server/src/constants.ts
2. Create the Supabase migration file at supabase/migrations/001_residents.sql
3. Create POST /api/intake in server
4. Create the IntakeForm component (all 4 steps) in client

Use React Router for routing. Do not install chart libraries — use pure CSS bars.
Do not add authentication.
After each file, confirm what was created and ask before moving to the next step.
```

---

## Quick Reference — Project Structure

```
civicpathway/
├── client/          # React (Vite) frontend — port 3000
├── server/          # Node.js (Express) backend — port 5000
├── supabase/        # Migrations
├── ARCHITECTURE.md  # Full spec
└── CURSOR_PROMPT.md # This file
```

---

## After Each Step — Say This

```
Good. Now build steps 5 and 6:
5. GET /api/residents route with filter support (server)
6. client/src/hooks/useResidents.ts with Supabase realtime subscription
```

Then:

```
Now build steps 7 and 8 — the dashboard charts and admin layout shell.
```

Then:

```
Now build steps 9–11 — ResidentTable, status cycling, PATCH route, and ResidentDrawer with TagInput.
```

Finally:

```
Now build step 12 — the AssignmentPanel two-column layout with quick-assign buttons.
```

---

## If Cursor Goes Off Track

```
Stop. Refer back to ARCHITECTURE.md.
The [component/route/type] should match exactly what's in the spec.
Do not add features not listed. Do not change the folder structure.
Use React + Node.js as specified — no Next.js.
```

---

## To Run Locally After Build

```bash
# 1. Install dependencies
cd client && npm install
cd ../server && npm install

# 2. Add .env to server/ with Supabase credentials
# SUPABASE_URL=...
# SUPABASE_ANON_KEY=...
# Run migrations in Supabase dashboard (paste supabase/migrations/001_residents.sql)

# 3. Add .env to client/ for API base URL
# VITE_API_URL=http://localhost:5000

# 4. Start backend
cd server && npm run dev

# 5. Start frontend (new terminal)
cd client && npm run dev

# 6. Open http://localhost:3000/intake — submit the form
# 7. Open http://localhost:3000/admin/dashboard — watch it appear
```

---

## One-Line Context for Cursor

```
Civic Pathways: React (Vite) + Node.js (Express) + Supabase. See ARCHITECTURE.md for full spec.
```
