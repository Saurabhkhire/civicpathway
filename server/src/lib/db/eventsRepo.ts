import { isUseSupabase } from '../useSupabase.js'
import { getServerSupabase } from '../supabase.js'
import * as localFile from './localFileDb.js'
import type {
  CivicEvent,
  EventCreateInput,
  EventSignupRole,
  EventUpdateInput,
  EventWithSignups,
} from '../types.js'

export type { EventWithSignups }

export function isTableMissingError(err: { message?: string; code?: string }): boolean {
  const msg = (err.message ?? '').toLowerCase()
  return err.code === '42P01' || /does not exist|schema cache|could not find the table/.test(msg)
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

  return localFile.jsonListEventsWithSignups()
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
  return localFile.jsonInsertEvent(body)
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
  return localFile.jsonUpdateEvent(id, body)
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
  try {
    return await localFile.jsonInsertEventSignup(eventId, residentId, role)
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
  await localFile.jsonDeleteEventSignup(eventId, residentId)
}
