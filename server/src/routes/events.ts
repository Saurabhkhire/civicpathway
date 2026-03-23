import { Router } from 'express'
import {
  listEventsWithSignups,
  insertEvent,
  updateEvent,
  insertEventSignup,
  deleteEventSignup,
  isTableMissingError,
} from '../lib/db/eventsRepo.js'
import type { EventCreateInput, EventUpdateInput, EventSignupRole } from '../lib/types.js'

const router = Router()

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

router.get('/', async (_req, res) => {
  try {
    const merged = await listEventsWithSignups()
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
    const data = await insertEvent(body)
    return res.status(201).json(data)
  } catch (err) {
    console.error('events create', err)
    const e = err as { code?: string; message?: string }
    if (isTableMissingError(e)) {
      return res.status(503).json({
        error: 'Events table not set up. Run local-db/schema.sql or supabase/migrations/002_events.sql.',
      })
    }
    return res.status(500).json({ error: e.message || 'Internal server error' })
  }
})

router.patch('/:id', async (req, res) => {
  try {
    const { id } = req.params
    if (!UUID_REGEX.test(id)) return res.status(400).json({ error: 'Invalid id' })
    const data = await updateEvent(id, req.body as EventUpdateInput)
    return res.json(data)
  } catch (err) {
    console.error('events patch', err)
    const e = err as { code?: string; message?: string }
    if (isTableMissingError(e)) {
      return res.status(503).json({
        error: 'Events table not set up. Run local-db/schema.sql or supabase/migrations/002_events.sql.',
      })
    }
    return res.status(500).json({ error: e.message || 'Internal server error' })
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

    const data = await insertEventSignup(eventId, resident_id, role)
    return res.status(201).json(data)
  } catch (err) {
    console.error('event signup', err)
    const e = err as { code?: string; message?: string }
    if (e.code === '23505') {
      return res.status(409).json({ error: 'Resident already signed up for this event' })
    }
    if (isTableMissingError(e)) {
      return res.status(503).json({
        error: 'Events table not set up. Run local-db/schema.sql or supabase/migrations/002_events.sql.',
      })
    }
    return res.status(500).json({ error: e.message || 'Internal server error' })
  }
})

router.delete('/:eventId/signups/:residentId', async (req, res) => {
  try {
    const { eventId, residentId } = req.params
    if (!UUID_REGEX.test(eventId) || !UUID_REGEX.test(residentId)) {
      return res.status(400).json({ error: 'Invalid id' })
    }
    await deleteEventSignup(eventId, residentId)
    return res.json({ ok: true })
  } catch (err) {
    console.error('event signup delete', err)
    return res.status(500).json({ error: 'Internal server error' })
  }
})

export default router
