# Backlog: align product with problem statement

This backlog closes gaps between **“Civic Pathways”** as pitched (candidates, residents, bridge) and what the app does today. Order is **impact × feasibility** for a small team.

**Legend:** P0 = strongest proof for pitch/demo · P1 = solid v1 · P2 = scale / partnerships

---

## P0 — Demo-ready (show the story in the product)

| # | Item | Problem line it supports | Notes |
|---|------|--------------------------|--------|
| 1 | **Public “insights” page** (no PII) | Candidates need insight; real data | Route e.g. `/insights` or `/community-snapshot`: totals, top 3–5 issues, engagement mix, optional ZIP rollup (coarse). **Aggregate-only** — no names/emails. Backed by new read-only API or Supabase view + RLS-safe query. |
| 2 | **CSV export (admin)** | Real data for campaigns / organizers | `GET /api/residents/export` or button on Residents: columns you already store (issue, zip, urgency, engagement, pathway, status, created_at) — **exclude or hash email** if sharing externally; full export for trusted admins only behind future auth. |
| 3 | **Post-intake “next steps” screen** | Residents beyond voting | After submit, show 3–5 **static or config-driven** bullets: e.g. “We’ll email you,” “Follow us,” “Upcoming events” link to public calendar placeholder, “Volunteer toolkit” link. Optional: show org contact. No login required. |

---

## P1 — Makes the narrative true in daily use

| # | Item | Problem line it supports | Notes |
|---|------|--------------------------|--------|
| 4 | **Candidate / public API key or embed** | Real-time insight for candidates | Read-only token or signed URL for **aggregates only** (same as #1). Lets a campaign site embed a small widget or poll nightly. |
| 5 | **Auth for admin** | Safe to use with real residents | Supabase Auth or simple password gate for `/admin/*`. Required before wide CSV with PII. |
| 6 | **Email notifications (transactional)** | Connection after intake | On intake: optional thank-you + copy of submission to resident; optional notify coordinator (SendGrid/Resend). Env-gated. |
| 7 | **Time-based dashboard** | “Real-time” story | Filter stats by “last 7 / 30 / 90 days” using `created_at`. Makes trends legible without full analytics product. |

---

## P2 — Vision (“bridge” + scale)

| # | Item | Problem line it supports | Notes |
|---|------|--------------------------|--------|
| 8 | **Multi-tenant orgs** | Startups + local leaders | `organization_id` on residents/events; subdomain or org switcher. Big schema + UX lift. |
| 9 | **Resident portal (magic link)** | Ongoing participation | View “my submission,” update availability, sign up for events tied to email. |
| 10 | **Partner / startup sandbox** | Test tools in live environments | Separate API scope, synthetic org, or data-sharing agreements — mostly process + docs + #8. |

---

## Suggested build order (2–3 milestones)

1. **Milestone A (1–2 sprints):** **#3** next steps + **#1** public snapshot + **#2** admin CSV (with clear “internal only” warning).
2. **Milestone B:** **#5** admin auth, then **#6** email, then **#7** date filters.
3. **Milestone C:** **#4** public/embed API, then evaluate **#8–10** with a pilot partner.

---

## Out of scope (keep pitch honest unless you build them)

- Fully automated “routing” of residents into roles without coordinators.
- Endorsements or direct candidate↔resident messaging without compliance review.
- Replacing a full CRM or voter file tool.

---

## Traceability to original pitch

| Pitch phrase | Primary backlog items |
|--------------|------------------------|
| Real-time insight for **candidates** | #1, #4, #7 |
| **Residents** connected beyond voting | #3, #6, #9 |
| **Leadership pipeline** | Already: assignments + events; strengthen with #3, #6, #9 |
| **Real data for candidates** | #1, #2, #4 |
| **Tech + civic bridge** | #8, #10 (partners); #1–#4 as “show, don’t only tell” |

---

*Last updated: product planning doc — not a commitment; reorder as you learn from users.*
