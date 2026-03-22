import { Router } from 'express'
import { supabase } from '../lib/supabase.js'
import type { EventCreateInput, EventUpdateInput, EventSignupRole } from '../lib/types.js'

const router = Router()

function isTableMissingError(err: { message?: string; code?: string }): boolean {
  const msg = (err.message ?? '').toLowerCase()
  return err.code === '42P01' || /does not exist|schema cache|could not find the table/.test(msg)
}

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

router.get('/', async (_req, res) => {
  try {
    const { data: events, error: e1 } = await supabase
      .from('events')
      .select('*')
      .order('created_at', { ascending: false })

    if (e1) {
      if (isTableMissingError(e1)) {
        return res.json([])
      }
      return res.status(500).json({ error: e1.message })
    }

    const { data: signups, error: e2 } = await supabase
      .from('event_signups')
      .select('id, event_id, resident_id, role, created_at, residents(id, name, email)')

    if (e2) {
      if (isTableMissingError(e2)) {
        return res.json(events || [])
      }
      return res.status(500).json({ error: e2.message })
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

    const merged = (events || []).map((ev) => ({
      ...ev,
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

    return res.json(merged)
  } catch (err) {
    console.error('events list', err)
    return res.status(500).json({ error: 'Internal server error' })
  }
})

router.post('/', async (req, res) => {
  try {
    const body = req.body as EventCreateInput
    if (!body.title?.trim()) {
      return res.status(400).json({ error: 'title is required' })
    }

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

    const { data, error } = await supabase.from('events').insert(insert).select().single()
    if (error) {
      if (isTableMissingError(error)) {
        return res.status(503).json({
          error: 'Events table not set up. Run supabase/migrations/002_events.sql in Supabase SQL Editor.',
        })
      }
      return res.status(500).json({ error: error.message })
    }
    return res.status(201).json(data)
  } catch (err) {
    console.error('events create', err)
    return res.status(500).json({ error: 'Internal server error' })
  }
})

router.patch('/:id', async (req, res) => {
  try {
    const { id } = req.params
    if (!UUID_REGEX.test(id)) return res.status(400).json({ error: 'Invalid id' })

    const body = req.body as EventUpdateInput
    const updates: Record<string, unknown> = {}
    if (body.title !== undefined) updates.title = body.title
    if (body.description !== undefined) updates.description = body.description
    if (body.status !== undefined) updates.status = body.status
    if (body.event_starts_at !== undefined) updates.event_starts_at = body.event_starts_at
    if (body.location !== undefined) updates.location = body.location
    if (body.zip !== undefined) updates.zip = body.zip

    const { data, error } = await supabase.from('events').update(updates).eq('id', id).select().single()
    if (error) {
      if (isTableMissingError(error)) {
        return res.status(503).json({
          error: 'Events table not set up. Run supabase/migrations/002_events.sql in Supabase SQL Editor.',
        })
      }
      return res.status(500).json({ error: error.message })
    }
    return res.json(data)
  } catch (err) {
    console.error('events patch', err)
    return res.status(500).json({ error: 'Internal server error' })
  }
})

router.post('/:id/signups', async (req, res) => {
  try {
    const { id: eventId } = req.params
    if (!UUID_REGEX.test(eventId)) return res.status(400).json({ error: 'Invalid event id' })

    const { resident_id, role } = req.body as { resident_id?: string; role?: EventSignupRole }
    if (!resident_id || !UUID_REGEX.test(resident_id)) {
      return res.status(400).json({ error: 'valid resident_id required' })
    }
    if (role !== 'organizer' && role !== 'volunteer') {
      return res.status(400).json({ error: 'role must be organizer or volunteer' })
    }

    const { data, error } = await supabase
      .from('event_signups')
      .insert({ event_id: eventId, resident_id, role })
      .select()
      .single()

    if (error) {
      if (error.code === '23505') {
        return res.status(409).json({ error: 'Resident already signed up for this event' })
      }
      if (isTableMissingError(error)) {
        return res.status(503).json({
          error: 'Events table not set up. Run supabase/migrations/002_events.sql in Supabase SQL Editor.',
        })
      }
      return res.status(500).json({ error: error.message })
    }
    return res.status(201).json(data)
  } catch (err) {
    console.error('event signup', err)
    return res.status(500).json({ error: 'Internal server error' })
  }
})

router.delete('/:eventId/signups/:residentId', async (req, res) => {
  try {
    const { eventId, residentId } = req.params
    if (!UUID_REGEX.test(eventId) || !UUID_REGEX.test(residentId)) {
      return res.status(400).json({ error: 'Invalid id' })
    }

    const { error } = await supabase
      .from('event_signups')
      .delete()
      .eq('event_id', eventId)
      .eq('resident_id', residentId)

    if (error) return res.status(500).json({ error: error.message })
    return res.json({ ok: true })
  } catch (err) {
    console.error('event signup delete', err)
    return res.status(500).json({ error: 'Internal server error' })
  }
})

export default router
