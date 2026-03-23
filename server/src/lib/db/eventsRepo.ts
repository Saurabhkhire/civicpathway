import { isUseSupabase } from '../useSupabase.js'
import { getServerSupabase } from '../supabase.js'
import { getPgPool } from './pgPool.js'
import type {
  CivicEvent,
  EventCreateInput,
  EventUpdateInput,
  EventSignupRole,
} from '../types.js'

export function isTableMissingError(err: { message?: string; code?: string }): boolean {
  const msg = (err.message ?? '').toLowerCase()
  return err.code === '42P01' || /does not exist|schema cache|could not find the table/.test(msg)
}

export interface EventWithSignups extends CivicEvent {
  signups: Array<{
    id: string
    event_id: string
    resident_id: string
    role: string
    created_at: string
    resident?: { id: string; name: string; email: string }
  }>
}

export async function listEventsWithSignups(): Promise<EventWithSignups[]> {
  if (isUseSupabase()) {
    const db = getServerSupabase()
    const { data: events, error: e1 } = await db
      .from('events')
      .select('*')
      .order('created_at', { ascending: false })
    if (e1) {
      if (isTableMissingError(e1)) return []
      throw new Error(e1.message)
    }
    const { data: signups, error: e2 } = await db
      .from('event_signups')
      .select('id, event_id, resident_id, role, created_at, residents(id, name, email)')
    if (e2) {
      if (isTableMissingError(e2)) {
        return (events || []).map((ev) => ({ ...ev, signups: [] }))
      }
      throw new Error(e2.message)
    }
    type Row = {
      id: string
      event_id: string
      resident_id: string
      role: string
      created_at: string
      residents: { id: string; name: string; email: string } | null | { id: string; name: string; email: string }[]
    }
    const normResident = (
      r: Row['residents']
    ): { id: string; name: string; email: string } | null => {
      if (!r) return null
      if (Array.isArray(r)) return r[0] ?? null
      return r
    }
    const byEvent = new Map<string, Row[]>()
    for (const s of signups || []) {
      const row = s as Row
      const list = byEvent.get(row.event_id) || []
      list.push(row)
      byEvent.set(row.event_id, list)
    }
    return (events || []).map((ev) => ({
      ...(ev as CivicEvent),
      signups: (byEvent.get(ev.id) || []).map((s) => {
        const r = normResident(s.residents)
        return {
          id: s.id,
          event_id: s.event_id,
          resident_id: s.resident_id,
          role: s.role,
          created_at: s.created_at,
          resident: r ? { id: r.id, name: r.name, email: r.email } : undefined,
        }
      }),
    }))
  }

  const pool = getPgPool()
  try {
    const { rows: events } = await pool.query(
      'SELECT * FROM events ORDER BY created_at DESC'
    )
    const { rows: signupRows } = await pool.query(`
      SELECT s.id, s.event_id, s.resident_id, s.role, s.created_at,
             r.id AS rid, r.name AS rname, r.email AS remail
      FROM event_signups s
      LEFT JOIN residents r ON r.id = s.resident_id
    `)
    const byEvent = new Map<string, EventWithSignups['signups']>()
    for (const s of signupRows) {
      const list = byEvent.get(String(s.event_id)) || []
      list.push({
        id: String(s.id),
        event_id: String(s.event_id),
        resident_id: String(s.resident_id),
        role: String(s.role),
        created_at:
          s.created_at instanceof Date
            ? s.created_at.toISOString()
            : String(s.created_at),
        resident:
          s.rid != null
            ? { id: String(s.rid), name: String(s.rname), email: String(s.remail) }
            : undefined,
      })
      byEvent.set(String(s.event_id), list)
    }
    return events.map((ev) => ({
      ...(mapEventRow(ev)),
      signups: byEvent.get(String(ev.id)) || [],
    }))
  } catch (e) {
    const err = e as { code?: string; message?: string }
    if (isTableMissingError(err)) return []
    throw e
  }
}

function mapEventRow(ev: Record<string, unknown>): CivicEvent {
  return {
    id: String(ev.id),
    title: String(ev.title),
    description: ev.description != null ? String(ev.description) : undefined,
    status: ev.status as CivicEvent['status'],
    event_starts_at:
      ev.event_starts_at != null
        ? ev.event_starts_at instanceof Date
          ? (ev.event_starts_at as Date).toISOString()
          : String(ev.event_starts_at)
        : undefined,
    location: ev.location != null ? String(ev.location) : undefined,
    zip: ev.zip != null ? String(ev.zip) : undefined,
    ai_suggested: Boolean(ev.ai_suggested),
    source_resident_id: ev.source_resident_id != null ? String(ev.source_resident_id) : undefined,
    created_at:
      ev.created_at instanceof Date
        ? (ev.created_at as Date).toISOString()
        : String(ev.created_at ?? ''),
    updated_at:
      ev.updated_at instanceof Date
        ? (ev.updated_at as Date).toISOString()
        : String(ev.updated_at ?? ''),
  }
}

export async function insertEvent(body: EventCreateInput): Promise<CivicEvent> {
  if (isUseSupabase()) {
    const db = getServerSupabase()
    const insert = {
      title: body.title.trim(),
      description: body.description?.trim() || null,
      status: body.status || 'draft',
      event_starts_at: body.event_starts_at || null,
      location: body.location?.trim() || null,
      zip: body.zip?.trim() || null,
      ai_suggested: body.ai_suggested ?? false,
      source_resident_id: body.source_resident_id || null,
    }
    const { data, error } = await db.from('events').insert(insert).select().single()
    if (error) {
      if (isTableMissingError(error)) throw Object.assign(new Error('events table missing'), { code: '42P01' })
      throw new Error(error.message)
    }
    return data as CivicEvent
  }
  const pool = getPgPool()
  const { rows } = await pool.query(
    `INSERT INTO events (title, description, status, event_starts_at, location, zip, ai_suggested, source_resident_id)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
    [
      body.title.trim(),
      body.description?.trim() || null,
      body.status || 'draft',
      body.event_starts_at || null,
      body.location?.trim() || null,
      body.zip?.trim() || null,
      body.ai_suggested ?? false,
      body.source_resident_id || null,
    ]
  )
  return mapEventRow(rows[0] as Record<string, unknown>)
}

export async function updateEvent(id: string, body: EventUpdateInput): Promise<CivicEvent> {
  if (isUseSupabase()) {
    const db = getServerSupabase()
    const updates: Record<string, unknown> = {}
    if (body.title !== undefined) updates.title = body.title
    if (body.description !== undefined) updates.description = body.description
    if (body.status !== undefined) updates.status = body.status
    if (body.event_starts_at !== undefined) updates.event_starts_at = body.event_starts_at
    if (body.location !== undefined) updates.location = body.location
    if (body.zip !== undefined) updates.zip = body.zip
    const { data, error } = await db.from('events').update(updates).eq('id', id).select().single()
    if (error) {
      if (isTableMissingError(error)) throw Object.assign(new Error('events table missing'), { code: '42P01' })
      throw new Error(error.message)
    }
    return data as CivicEvent
  }
  const pool = getPgPool()
  const sets: string[] = []
  const params: unknown[] = []
  let i = 1
  if (body.title !== undefined) {
    sets.push(`title = $${i++}`)
    params.push(body.title)
  }
  if (body.description !== undefined) {
    sets.push(`description = $${i++}`)
    params.push(body.description)
  }
  if (body.status !== undefined) {
    sets.push(`status = $${i++}`)
    params.push(body.status)
  }
  if (body.event_starts_at !== undefined) {
    sets.push(`event_starts_at = $${i++}`)
    params.push(body.event_starts_at)
  }
  if (body.location !== undefined) {
    sets.push(`location = $${i++}`)
    params.push(body.location)
  }
  if (body.zip !== undefined) {
    sets.push(`zip = $${i++}`)
    params.push(body.zip)
  }
  params.push(id)
  const { rows } = await pool.query(
    `UPDATE events SET ${sets.join(', ')} WHERE id = $${i} RETURNING *`,
    params
  )
  if (!rows[0]) throw new Error('Event not found')
  return mapEventRow(rows[0] as Record<string, unknown>)
}

export async function insertEventSignup(
  eventId: string,
  residentId: string,
  role: EventSignupRole
): Promise<Record<string, unknown>> {
  if (isUseSupabase()) {
    const db = getServerSupabase()
    const { data, error } = await db
      .from('event_signups')
      .insert({ event_id: eventId, resident_id: residentId, role })
      .select()
      .single()
    if (error) {
      if (error.code === '23505') throw Object.assign(new Error('duplicate'), { code: '23505' })
      if (isTableMissingError(error)) throw Object.assign(new Error('missing table'), { code: '42P01' })
      throw new Error(error.message)
    }
    return data as Record<string, unknown>
  }
  const pool = getPgPool()
  try {
    const { rows } = await pool.query(
      `INSERT INTO event_signups (event_id, resident_id, role) VALUES ($1,$2,$3) RETURNING *`,
      [eventId, residentId, role]
    )
    return rows[0] as Record<string, unknown>
  } catch (e) {
    const err = e as { code?: string }
    if (err.code === '23505') throw Object.assign(new Error('duplicate'), { code: '23505' })
    throw e
  }
}

export async function deleteEventSignup(eventId: string, residentId: string): Promise<void> {
  if (isUseSupabase()) {
    const db = getServerSupabase()
    const { error } = await db
      .from('event_signups')
      .delete()
      .eq('event_id', eventId)
      .eq('resident_id', residentId)
    if (error) throw new Error(error.message)
    return
  }
  const pool = getPgPool()
  await pool.query(
    'DELETE FROM event_signups WHERE event_id = $1 AND resident_id = $2',
    [eventId, residentId]
  )
}
