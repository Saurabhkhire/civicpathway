# Civic Pathways — Deep dive for you, judges & investors

This document explains **what actually happens** in the product, with **concrete examples** (names, numbers, screens). Use it to prepare Q&A, demo scripts, and one-pagers.

---

## 1. The real problem (why this exists)

**Who hurts:** Neighborhood groups, campaigns, mutual aid hubs, and city-adjacent nonprofits.

**What breaks today:**
- Interest comes in through **forms, DMs, paper sign-ups, and events** — data is **messy and scattered**.
- **One or two coordinators** try to track everyone in **spreadsheets** or email threads.
- **Follow-up is uneven**: some people get called quickly, others slip through for weeks.
- **Matching people to roles** (canvasser vs organizer vs events) is **manual guesswork**.

**Cost of the problem:** Lost volunteers, burned-out organizers, weaker civic outcomes — not because people don’t care, but because **intake and routing don’t scale**.

---

## 2. What Civic Pathways is (one sentence)

**A working system where residents submit structured intake, data lands in one live database, coordinators see everyone on a dashboard, and AI suggests tags and roles — humans always approve before anything is finalized.**

It is **not** “a chatbot that talks about civic engagement.” It is **operations software** with an **AI assist** for triage.

---

## 3. End-to-end flow — detailed example

### Actors
- **Jordan** — resident who wants to get involved.
- **Sam** — volunteer coordinator (uses the admin app).

### Step A — Jordan fills the public intake (`/intake`)

Jordan goes through **4 steps** (this is real UI behavior):

1. **Contact:** Name `Jordan Rivera`, email `jordan.r@email.test`, ZIP `94110`.
2. **Issue:** Selects **Affordable Housing**, writes a short detail: *“Rent spike in our building; we want to organize.”* Sets **urgency 5/5**.
3. **Engagement & skills:** Picks **Organizer** + **Volunteer**, skills **organizing** + **comms**, availability **Several hours/week**.
4. **Pathway:** Chooses **advocate** (“issue advocate”).

Jordan clicks **Submit**. The app calls the **API**, which **inserts a row** into Supabase table `residents` with `status = new`.

**What judges/investors should hear:** *“Every submission becomes a structured record in Postgres — not a lost form entry.”*

---

### Step B — Sam sees it live (`/admin/dashboard` or `/admin/residents`)

Without refreshing, Sam can see:
- **Total residents** count went up.
- **Charts** (by issue, engagement, ZIP) reflect the new submission if **realtime** is on.
- In the **Residents table**, Jordan appears with **issue, urgency dots, engagement chips, status `new`**.

**What judges/investors should hear:** *“One source of truth; the coordinator view updates as intakes arrive.”*

---

### Step C — Sam uses AI to speed triage (optional but differentiating)

Sam opens **Edit** on Jordan’s row and clicks **Get AI suggestions** (Gemini via **Vertex AI** or **Google AI Studio**, server-side only).

The model returns **structured JSON**, for example:
- `suggested_tags`: `["housing", "organizing", "tenant"]`
- `suggested_role`: **Community Organizer**
- `rationale`: *“High urgency housing issue with organizer engagement and advocate pathway.”*
- `priority_note`: *“Consider outreach within 48 hours given urgency 5.”*

Sam clicks **Apply … to form** — fields **pre-fill**; Sam can **change anything**, then **Save**. That issues a **PATCH** to the API and updates the row.

**Critical line for judges:** *“AI proposes; the coordinator disposes. Nothing auto-assigns without human action.”*

**Critical line for investors:** *“This is workflow automation with a human gate — auditable and trustable for real orgs.”*

---

### Step D — Sam assigns and tracks (`/admin/assignments`, status clicks)

- On **Assignments**, unassigned residents appear with **quick-assign** buttons. Sam assigns **Community Organizer** — the row moves to the **assigned** column (optimistic UI + API).
- In the table, Sam **clicks the status badge** to cycle **new → contacted → active** as real work happens.

**What judges/investors should hear:** *“The product supports the actual coordinator job: triage, assignment, and pipeline state — not just a form thank-you page.”*

---

## 4. What “working prototype” means in your stack (technical clarity)

| Piece | What it does in practice |
|--------|---------------------------|
| **React + Vite (client)** | Public intake + admin UI; calls your API; subscribes to Supabase **realtime** for live updates. |
| **Node + Express (server)** | Validates and writes intake; lists/filters residents; PATCH updates; **optional** Gemini enrichment route. |
| **Supabase (Postgres)** | Durable storage; **realtime** publication on `residents` so dashboards don’t go stale. |
| **Gemini (Google)** | Suggests tags/role/rationale from **structured fields** — outputs JSON your app parses. |

**Investor-safe framing:** *“Boring, reliable data layer + focused UX + optional AI layer that doesn’t bypass human judgment.”*

---

## 5. Differentiation (vs generic “AI for good” apps)

| Generic pitch | Your concrete difference |
|---------------|---------------------------|
| “We use AI to help communities” | **Structured intake → DB → coordinator tools → optional AI suggestions → explicit save.** |
| “Chat with our assistant” | **No dependency on chat** for core value; AI is **one button** in an **edit workflow**. |
| “We might integrate later” | **Working paths:** create, list, filter, update, assign, **enrich** (if keys configured). |

---

## 6. Who pays / who uses (investor angle — honest stage)

**Early users:** Hyperlocal orgs, campaign field offices, university civic labs, hackathon partners.

**Revenue paths (hypothetical, not built in repo):** per-seat admin, hosted “civic CRM,” or white-label for cities/unions — **only after** proven retention with real orgs.

**What you can claim today:** *“We have a demonstrable workflow on real persistence; next step is pilot users and policy templates per vertical.”*

---

## 7. Risks & mitigations (judges and investors will ask)

| Risk | Your answer |
|------|-------------|
| **Privacy / PII** | Data is **yours** in **your** Supabase project; AI runs **server-side**; no need to put keys in the browser; production needs RLS and retention policy. |
| **AI wrong or biased** | **Human approval**; suggestions are **editable**; you can log model version later for audit. |
| **“Why not Google Forms?”** | Forms don’t give **live coordinator dashboard**, **status pipeline**, **assignment view**, or **structured AI on the same row**. |

---

## 8. Demo script (3 minutes) — example beats abstract

1. **10 sec — Problem:** *“Coordinators drown in intakes; people fall through the cracks.”*  
2. **45 sec — Intake:** Submit as **Jordan** (example above).  
3. **45 sec — Admin:** Show row + chart bump + **realtime** (second tab optional).  
4. **45 sec — AI:** **Get AI suggestions** → show rationale → **Apply** → **Save**.  
5. **30 sec — Assignments:** Quick-assign a role.  
6. **15 sec — Close:** *“Structured civic ops + Google Gemini + human gate; built for real coordinators.”*

---

## 9. One-line takeaways

- **For you:** It’s a **full loop**: intake → storage → admin → optional AI → assignment → status.  
- **For judges:** **Real workflow**, **real persistence**, **meaningful AI** (not a wrapper chatbot).  
- **For investors:** **Narrow wedge** (civic intake + routing) with a path to **expand into vertical CRM** after pilots.

---

*File location: `docs/PITCH_DEEP_DIVE_JUDGES_INVESTORS.md` — copy sections into slides or speaker notes as needed.*
