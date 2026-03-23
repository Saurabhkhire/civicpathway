/**
 * USE_SUPABASE=false: single JSON file for residents, events, event_signups.
 * No PostgreSQL or SQLite — good for zero-setup local demos.
 *
 * Path: LOCAL_DB_PATH or server/data/local-store.json (relative to process.cwd(), usually server/).
 */
import { mkdir, readFile, writeFile } from 'fs/promises'
import { dirname, join, isAbsolute } from 'path'
import { randomUUID } from 'crypto'
import type {
  CivicEvent,
  EventCreateInput,
  EventSignupRole,
  EventUpdateInput,
  EventWithSignups,
  Resident,
  ResidentCreateInput,
  ResidentPathway,
  ResidentUpdateInput,
} from '../types.js'

export interface ListResidentsQuery {
  status?: string
  issue?: string
  engagement?: string
  search?: string
}

interface LocalDbSnapshot {
  residents: Resident[]
  events: CivicEvent[]
  event_signups: Array<{
    id: string
    event_id: string
    resident_id: string
    role: EventSignupRole
    created_at: string
  }>
}

let resolvedPath: string | null = null
let chain: Promise<unknown> = Promise.resolve()

function storePath(): string {
  if (resolvedPath) return resolvedPath
  const env = process.env.LOCAL_DB_PATH?.trim()
  if (env) {
    resolvedPath = isAbsolute(env) ? env : join(process.cwd(), env)
  } else {
    resolvedPath = join(process.cwd(), 'data', 'local-store.json')
  }
  return resolvedPath
}

export function getLocalStoreDisplayPath(): string {
  return storePath()
}

function emptyDb(): LocalDbSnapshot {
  return { residents: [], events: [], event_signups: [] }
}

function runLocked<T>(fn: () => Promise<T>): Promise<T> {
  const p = chain.then(fn)
  chain = p.then(() => undefined).catch(() => undefined)
  return p
}

async function load(): Promise<LocalDbSnapshot> {
  const path = storePath()
  try {
    const raw = await readFile(path, 'utf8')
    const p = JSON.parse(raw) as Partial<LocalDbSnapshot>
    return {
      residents: Array.isArray(p.residents) ? (p.residents as Resident[]) : [],
      events: Array.isArray(p.events) ? (p.events as CivicEvent[]) : [],
      event_signups: Array.isArray(p.event_signups) ? p.event_signups : [],
    }
  } catch (e: unknown) {
    const err = e as NodeJS.ErrnoException
    if (err.code === 'ENOENT') return emptyDb()
    throw e
  }
}

async function save(db: LocalDbSnapshot): Promise<void> {
  const path = storePath()
  await mkdir(dirname(path), { recursive: true })
  await writeFile(path, JSON.stringify(db, null, 2), 'utf8')
}

async function withRead<T>(fn: (db: LocalDbSnapshot) => T | Promise<T>): Promise<T> {
  return runLocked(async () => {
    const db = await load()
    return fn(db)
  })
}

async function withWrite<T>(fn: (db: LocalDbSnapshot) => { next: LocalDbSnapshot; out: T }): Promise<T> {
  return runLocked(async () => {
    const db = await load()
    const { next, out } = fn(db)
    await save(next)
    return out
  })
}

function nowIso(): string {
  return new Date().toISOString()
}

function sortResidentsDesc(rows: Resident[]): Resident[] {
  return [...rows].sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  )
}

export async function jsonClearAll(): Promise<{ ok: boolean; error?: string }> {
  try {
    await runLocked(async () => {
      await save(emptyDb())
    })
    return { ok: true }
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) }
  }
}

export async function jsonResidentCount(): Promise<number> {
  return withRead((db) => db.residents.length)
}

export async function jsonListResidents(q: ListResidentsQuery): Promise<Resident[]> {
  return withRead((db) => {
    let rows = db.residents
    if (q.status) rows = rows.filter((r) => r.status === q.status)
    if (q.issue) rows = rows.filter((r) => r.issue === q.issue)
    if (q.engagement) {
      const eng = q.engagement
      rows = rows.filter((r) => r.engagement_types?.includes(eng))
    }
    if (q.search?.trim()) {
      const t = q.search.trim().toLowerCase()
      rows = rows.filter(
        (r) => r.name.toLowerCase().includes(t) || r.email.toLowerCase().includes(t)
      )
    }
    return sortResidentsDesc(rows)
  })
}

export async function jsonGetResidentById(id: string): Promise<Resident | null> {
  return withRead((db) => db.residents.find((r) => r.id === id) ?? null)
}

export async function jsonUpdateResident(
  id: string,
  data: ResidentUpdateInput
): Promise<Resident | null> {
  const hasChange =
    data.status !== undefined ||
    data.assigned_role !== undefined ||
    data.tags !== undefined ||
    data.notes !== undefined ||
    data.pathway !== undefined
  if (!hasChange) return jsonGetResidentById(id)

  return withWrite((db) => {
    const idx = db.residents.findIndex((r) => r.id === id)
    if (idx < 0) return { next: db, out: null }
    const cur = db.residents[idx]!
    const nextR: Resident = { ...cur, updated_at: nowIso() }
    if (data.status !== undefined) nextR.status = data.status
    if (data.assigned_role !== undefined) nextR.assigned_role = data.assigned_role ?? undefined
    if (data.tags !== undefined) nextR.tags = data.tags
    if (data.notes !== undefined) nextR.notes = data.notes
    if (data.pathway !== undefined) nextR.pathway = data.pathway
    const residents = [...db.residents]
    residents[idx] = nextR
    return { next: { ...db, residents }, out: nextR }
  })
}

export async function jsonInsertResident(
  data: ResidentCreateInput
): Promise<{ id: string; created_at: string }> {
  return withWrite((db) => {
    const t = nowIso()
    const row: Resident = {
      id: randomUUID(),
      name: data.name.trim(),
      email: data.email.trim(),
      phone: data.phone?.trim() || undefined,
      zip: data.zip.trim(),
      issue: data.issue || undefined,
      issue_detail: data.issue_detail || undefined,
      urgency: data.urgency ?? 3,
      engagement_types: data.engagement_types || [],
      availability: data.availability || undefined,
      skills: data.skills || [],
      pathway: data.pathway,
      status: 'new',
      tags: [],
      created_at: t,
      updated_at: t,
    }
    return {
      next: { ...db, residents: [...db.residents, row] },
      out: { id: row.id, created_at: row.created_at },
    }
  })
}

/** Batch insert for seed script (single lock + write). */
export async function jsonBulkInsertResidents(
  inputs: Array<{
    name: string
    email: string
    phone: string | null
    zip: string
    issue: string | null
    issue_detail: string | null
    urgency: number
    engagement_types: string[]
    availability: string | null
    skills: string[]
    pathway: ResidentPathway | null
    status: Resident['status']
    tags: string[]
  }>
): Promise<number> {
  return withWrite((db) => {
    const residents = [...db.residents]
    for (const data of inputs) {
      const t = nowIso()
      residents.push({
        id: randomUUID(),
        name: data.name.trim(),
        email: data.email.trim(),
        phone: data.phone ?? undefined,
        zip: data.zip.trim(),
        issue: data.issue ?? undefined,
        issue_detail: data.issue_detail ?? undefined,
        urgency: data.urgency,
        engagement_types: data.engagement_types,
        availability: data.availability ?? undefined,
        skills: data.skills,
        pathway: data.pathway ?? undefined,
        status: data.status,
        tags: data.tags,
        created_at: t,
        updated_at: t,
      })
    }
    return { next: { ...db, residents }, out: inputs.length }
  })
}

export async function jsonListResidentsBrief(): Promise<
  Pick<Resident, 'id' | 'name' | 'issue' | 'skills'>[]
> {
  return withRead((db) =>
    sortResidentsDesc(db.residents).map((r) => ({
      id: r.id,
      name: r.name,
      issue: r.issue,
      skills: r.skills,
    }))
  )
}

export async function jsonListUnassignedResidents(): Promise<Resident[]> {
  return withRead((db) =>
    sortResidentsDesc(db.residents.filter((r) => r.assigned_role == null || r.assigned_role === ''))
  )
}

export async function jsonListResidentsForCluster(
  zip?: string
): Promise<Array<{ id: string; issue?: string; issue_detail?: string; zip: string }>> {
  return withRead((db) => {
    let rows = db.residents
    if (zip) rows = rows.filter((r) => r.zip === zip)
    return rows.map((r) => ({
      id: r.id,
      issue: r.issue,
      issue_detail: r.issue_detail,
      zip: r.zip,
    }))
  })
}

export async function jsonListEventsWithSignups(): Promise<EventWithSignups[]> {
  return withRead((db) => {
    const events = [...db.events].sort(
      (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    )
    const byResident = new Map(db.residents.map((r) => [r.id, r]))
    const byEvent = new Map<string, EventWithSignups['signups']>()
    for (const s of db.event_signups) {
      const res = byResident.get(s.resident_id)
      const list = byEvent.get(s.event_id) || []
      list.push({
        id: s.id,
        event_id: s.event_id,
        resident_id: s.resident_id,
        role: s.role,
        created_at: s.created_at,
        resident: res ? { id: res.id, name: res.name, email: res.email } : undefined,
      })
      byEvent.set(s.event_id, list)
    }
    return events.map((ev) => ({
      ...ev,
      signups: byEvent.get(ev.id) || [],
    }))
  })
}

export async function jsonInsertEvent(body: EventCreateInput): Promise<CivicEvent> {
  return withWrite((db) => {
    const t = nowIso()
    const row: CivicEvent = {
      id: randomUUID(),
      title: body.title.trim(),
      description: body.description?.trim() || undefined,
      status: body.status || 'draft',
      event_starts_at: body.event_starts_at || undefined,
      location: body.location?.trim() || undefined,
      zip: body.zip?.trim() || undefined,
      ai_suggested: body.ai_suggested ?? false,
      source_resident_id: body.source_resident_id || undefined,
      created_at: t,
      updated_at: t,
    }
    return {
      next: { ...db, events: [...db.events, row] },
      out: row,
    }
  })
}

export async function jsonUpdateEvent(id: string, body: EventUpdateInput): Promise<CivicEvent> {
  const hasChange =
    body.title !== undefined ||
    body.description !== undefined ||
    body.status !== undefined ||
    body.event_starts_at !== undefined ||
    body.location !== undefined ||
    body.zip !== undefined
  if (!hasChange) {
    return withRead((db) => {
      const ev = db.events.find((e) => e.id === id)
      if (!ev) throw new Error('Event not found')
      return ev
    })
  }

  return withWrite((db) => {
    const idx = db.events.findIndex((e) => e.id === id)
    if (idx < 0) throw new Error('Event not found')
    const cur = db.events[idx]!
    const nextE: CivicEvent = {
      ...cur,
      updated_at: nowIso(),
    }
    if (body.title !== undefined) nextE.title = body.title
    if (body.description !== undefined) nextE.description = body.description ?? undefined
    if (body.status !== undefined) nextE.status = body.status
    if (body.event_starts_at !== undefined) nextE.event_starts_at = body.event_starts_at ?? undefined
    if (body.location !== undefined) nextE.location = body.location ?? undefined
    if (body.zip !== undefined) nextE.zip = body.zip ?? undefined
    const events = [...db.events]
    events[idx] = nextE
    return { next: { ...db, events }, out: nextE }
  })
}

export async function jsonInsertEventSignup(
  eventId: string,
  residentId: string,
  role: EventSignupRole
): Promise<Record<string, unknown>> {
  return withWrite((db) => {
    const dup = db.event_signups.some(
      (s) => s.event_id === eventId && s.resident_id === residentId
    )
    if (dup) {
      throw Object.assign(new Error('duplicate signup'), { code: '23505' })
    }
    const t = nowIso()
    const row = {
      id: randomUUID(),
      event_id: eventId,
      resident_id: residentId,
      role,
      created_at: t,
    }
    return {
      next: { ...db, event_signups: [...db.event_signups, row] },
      out: row as Record<string, unknown>,
    }
  })
}

export async function jsonDeleteEventSignup(eventId: string, residentId: string): Promise<void> {
  await withWrite((db) => ({
    next: {
      ...db,
      event_signups: db.event_signups.filter(
        (s) => !(s.event_id === eventId && s.resident_id === residentId)
      ),
    },
    out: undefined as void,
  }))
}
