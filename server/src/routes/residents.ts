import { Router } from 'express'
import { supabase } from '../lib/supabase.js'
import type { ResidentUpdateInput } from '../lib/types.js'

const router = Router()

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

// GET /api/residents - list with filters
router.get('/', async (req, res) => {
  try {
    const { status, issue, engagement, search } = req.query

    let query = supabase
      .from('residents')
      .select('*')
      .order('created_at', { ascending: false })

    if (status && typeof status === 'string') {
      query = query.eq('status', status)
    }
    if (issue && typeof issue === 'string') {
      query = query.eq('issue', issue)
    }
    if (engagement && typeof engagement === 'string') {
      query = query.contains('engagement_types', [engagement])
    }
    if (search && typeof search === 'string' && search.trim()) {
      const term = `%${search.trim()}%`
      query = query.or(`name.ilike.${term},email.ilike.${term}`)
    }

    const { data, error } = await query

    if (error) {
      console.error('Residents fetch error:', error)
      return res.status(500).json({ error: error.message })
    }

    return res.json(data || [])
  } catch (err) {
    console.error('Residents error:', err)
    return res.status(500).json({ error: 'Internal server error' })
  }
})

// GET /api/residents/:id - single resident
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params
    if (!id || !UUID_REGEX.test(id)) {
      return res.status(400).json({ error: 'Invalid resident ID' })
    }
    const { data, error } = await supabase
      .from('residents')
      .select('*')
      .eq('id', id)
      .single()
    if (error || !data) {
      return res.status(404).json({ error: 'Resident not found' })
    }
    return res.json(data)
  } catch (err) {
    console.error('Resident fetch error:', err)
    return res.status(500).json({ error: 'Internal server error' })
  }
})

// PATCH /api/residents/:id - update resident
router.patch('/:id', async (req, res) => {
  try {
    const { id } = req.params
    const data = req.body as ResidentUpdateInput

    if (!id || !UUID_REGEX.test(id)) {
      return res.status(400).json({ error: 'Invalid resident ID' })
    }

    const updates: Record<string, unknown> = {}
    if (data.status !== undefined) updates.status = data.status
    if (data.assigned_role !== undefined) updates.assigned_role = data.assigned_role
    if (data.tags !== undefined) updates.tags = data.tags
    if (data.notes !== undefined) updates.notes = data.notes
    if (data.pathway !== undefined) updates.pathway = data.pathway

    if (Object.keys(updates).length === 0) {
      const { data: existing } = await supabase
        .from('residents')
        .select('*')
        .eq('id', id)
        .single()
      return res.json(existing)
    }

    const { data: updated, error } = await supabase
      .from('residents')
      .update(updates)
      .eq('id', id)
      .select()
      .single()

    if (error) {
      console.error('Resident update error:', error)
      return res.status(500).json({ error: error.message })
    }

    return res.json(updated)
  } catch (err) {
    console.error('Resident update error:', err)
    return res.status(500).json({ error: 'Internal server error' })
  }
})

export default router
