import { Router } from 'express'
import { supabase } from '../lib/supabase.js'
import type { ResidentCreateInput } from '../lib/types.js'

const router = Router()

router.post('/', async (req, res) => {
  try {
    const data = req.body as ResidentCreateInput

    if (!data.name?.trim()) {
      return res.status(400).json({ error: 'Name is required' })
    }
    if (!data.email?.trim()) {
      return res.status(400).json({ error: 'Email is required' })
    }
    if (!data.zip?.trim()) {
      return res.status(400).json({ error: 'ZIP code is required' })
    }

    const insert = {
      name: data.name.trim(),
      email: data.email.trim(),
      phone: data.phone?.trim() || null,
      zip: data.zip.trim(),
      issue: data.issue || null,
      issue_detail: data.issue_detail || null,
      urgency: data.urgency ?? 3,
      engagement_types: data.engagement_types || [],
      availability: data.availability || null,
      skills: data.skills || [],
      pathway: data.pathway || null,
      status: 'new' as const,
      tags: [],
    }

    const { data: row, error } = await supabase
      .from('residents')
      .insert(insert)
      .select('id, created_at')
      .single()

    if (error) {
      console.error('Intake insert error:', error)
      return res.status(500).json({ error: error.message })
    }

    return res.status(201).json({ id: row.id, created_at: row.created_at })
  } catch (err) {
    console.error('Intake error:', err)
    return res.status(500).json({ error: 'Internal server error' })
  }
})

export default router
