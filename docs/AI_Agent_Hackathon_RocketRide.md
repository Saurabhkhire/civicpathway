# Civic Pathways: AI Agent, Hackathon Fit & RocketRide Strategy

**Document purpose:** How the platform can work with AI agents, how to deepen it, how it maps to the hackathon brief, and how to align with the RocketRide Contributor Challenge.  
**Note:** Open this file in Microsoft Word → *File → Save As → Word Document (.docx)* if you need a `.docx` file.

---

## Part 1 — How this works with an AI agent

### Current state (without AI)
- Residents submit structured data via the intake form.
- Data is stored in Supabase; coordinators use the admin UI (dashboard, table, assignments).
- **No AI** is in the loop today — routing, tagging, and prioritization are manual.

### With an AI agent (conceptual flow)
1. **After intake (or during assist mode):** An agent reads `issue_detail`, `urgency`, `zip`, `skills`, and `pathway`.
2. **Outputs (structured, not only chat):**
   - Suggested **tags** (e.g., “housing coalition”, “school board”).
   - **Priority / triage score** or bucket (e.g., follow-up within 48h).
   - **Suggested assigned_role** or team (Outreach vs Organizer) with short **rationale** (for coordinator review).
   - Optional **draft email or SMS snippet** for first contact (human approves before send).
3. **Human in the loop:** Coordinators **accept, edit, or reject** suggestions — the UI already supports tags, roles, and notes; you’d add an “AI suggestions” panel or pre-fill PATCH payloads.

### Why this is “agentic” and not a generic chatbot
- The agent is tied to **your schema** (`Resident`, `ResidentUpdateInput`) and **workflows** (intake → triage → assignment).
- It produces **actions** (proposed field updates, tasks) rather than only conversational text.
- It can be triggered by **events** (new row in `residents`) or by **RocketRide workflow nodes** (see Part 4).

---

## Part 2 — More advanced directions & ideas

| Idea | What it adds | Hackathon “systems/workflows” angle |
|------|----------------|-------------------------------------|
| **Triage agent** | Classify urgency + issue themes; flag duplicates (same email/zip/issue cluster). | Reduces coordinator overload — **real pain** in civic orgs. |
| **Assignment recommender** | Match skills, availability, pathway to roles and capacity. | Turns “spreadsheet chaos” into **repeatable workflow**. |
| **Multilingual intake** | Voice or text in another language → structured English fields + original preserved. | **Access** for diverse communities. |
| **Policy / resource linker** | Given issue + zip, suggest relevant local resources (curated KB, not hallucinated law). | **Grounded** outputs with citations from your KB. |
| **Simulation / “what-if”** | “If we assign 3 more canvassers to ZIP X, projected coverage.” | Light analytics — still prototype-friendly. |
| **Observability for AI** | Log prompts, model version, confidence, human overrides for audit. | **Trust** and **maintainability** for real deployments. |

**Principle:** Prefer **structured outputs** (JSON matching your API), **guardrails** (no auto-send without approval), and **evaluation** (even a small set of labeled examples).

---

## Part 3 — Main hackathon challenge — how Civic Pathways fits

**Hackathon ask:** AI that **meaningfully** improves how people live/work/interact; **real** problem; **not** only a generic chatbot; **working prototype**; **impact** not novelty.

| Criterion | How Civic Pathways + AI addresses it |
|-----------|--------------------------------------|
| **Clear real-world pain** | Civic groups drown in unstructured interest forms; coordinators lose time on triage and assignment; residents wait for follow-up. |
| **Beyond generic chatbot** | AI sits inside **intake → database → coordinator workflow**, producing **structured updates** and **suggestions** tied to your data model. |
| **Working prototype** | You already have: real DB, API, admin UI, realtime. Add: one **Gemini** (or other) call on new resident + UI to apply suggestions. |
| **Meaningful impact** | Faster, fairer routing; less admin burnout; clearer path from “I care” to “I’m involved.” |
| **Systems / workflows** | Event-driven or step-based pipeline: **Ingest → Enrich (AI) → Review (human) → Assign → Track**. |
| **Real users** | Pitch to **neighborhood associations, campaigns, mutual aid** — not abstract “users.” |

**One-line pitch:** *“We turn resident voice into coordinated civic action — AI accelerates triage and matching; humans stay in charge.”*

---

## Part 4 — RocketRide Contributor Challenge — critical honesty & path to win

### Important
**The codebase as delivered (React + Node + Supabase) does not use RocketRide.**  
RocketRide judging requires **meaningful use of RocketRide (extension + workflow)** and a **contribution** others can build on (new node, integration, DX, etc.).

### Two ways to align

**Path A — RocketRide as the orchestration layer (strong for “RocketRide challenge”)**  
- Build a **RocketRide workflow** that:
  - Triggers on **new resident** (webhook from your API, or polling Supabase, or manual trigger for demo).
  - Runs nodes: **fetch resident JSON → call Gemini → parse JSON → POST/PATCH your API** or **return structured output to extension**.
- Contribute to RocketRide ecosystem, for example:
  - A **new node**: “Supabase row trigger / Civic Pathways enrich.”
  - A **new node**: “Gemini structured JSON” with schema validation.
  - **Template workflow** + **README** so other teams can clone “DB row → LLM → structured action.”

**Path B — Civic Pathways as product; RocketRide as optional demo**  
- If the hackathon has **separate** tracks, Civic Pathways wins the **open AI / civic** story; RocketRide prize needs **Path A** level integration.

### Mapping RocketRide judging to your story

| Judge dimension | What to show |
|-----------------|--------------|
| **Innovation** | First-class **workflow** from **real civic data** to **structured AI** to **human review** — not “chat in sidebar only.” |
| **Contribution quality** | Clean node(s), types, tests or sample workflow, documented env vars. |
| **Functionality** | End-to-end demo: new intake → RocketRide run → suggestions visible in app or extension. |
| **Clarity** | README: problem, **where RocketRide fits** (diagram), run instructions. |
| **Impact** | “Others can reuse this pattern for **any** row-based CRM + LLM + human gate.” |

---

## Part 5 — Suggested demo script (5–7 minutes)

1. Submit intake as a resident (realistic story).  
2. Show row in Supabase / admin table.  
3. **Trigger RocketRide workflow** (or “Run enrichment”) — show Gemini producing **tags + role suggestion + rationale**.  
4. Coordinator **accepts** in UI — PATCH updates resident.  
5. Show **Assignments** view updated.  
6. Close with **impact**: time saved, audit trail, reusable workflow for other orgs.

---

## Part 6 — Using your Google Gemini key safely

- Store **`GEMINI_API_KEY`** (or Google AI Studio key) in **server-only** `.env` — never in `VITE_*` client env.  
- Server route e.g. `POST /api/residents/:id/enrich` or `POST /api/intake/:id/suggest` calls Gemini with **resident JSON** and returns **strict JSON** (validate with Zod).  
- Log **hashes** of requests/responses for demo debugging — avoid logging full PII in production.

---

## Part 7 — Checklist before submission

- [ ] README states **real problem** and **non-chatbot** AI role.  
- [ ] Working **prototype** (intake + admin + at least one AI path).  
- [ ] If competing for **RocketRide**: README section **“What we added to RocketRide”** + **how to run workflow** + screenshot/video.  
- [ ] Public **GitHub** repo.  
- [ ] Optional: export this document to **.docx** via Word for judges who want a Word file.

---

*End of document.*
