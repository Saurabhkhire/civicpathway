import { Router } from 'express'
import { supabase } from '../lib/supabase.js'
import { enrichResidentWithGemini, suggestCommunityEventsWithGemini } from '../lib/ai/geminiClient.js'

const router = Router()

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

/**
 * POST /api/ai/enrich/:id
 * Runs Gemini (Vertex AI or Google AI Studio) on the resident row; returns suggestions only (does not write DB).
 */
router.post('/enrich/:id', async (req, res) => {
  try {
    const { id } = req.params
    if (!id || !UUID_REGEX.test(id)) {
      return res.status(400).json({ error: 'Invalid resident ID' })
    }

    const { data: resident, error } = await supabase
      .from('residents')
      .select('*')
      .eq('id', id)
      .single()

    if (error || !resident) {
      return res.status(404).json({ error: 'Resident not found' })
    }

    const enrichment = await enrichResidentWithGemini(resident)
    return res.json({ resident_id: id, enrichment })
  } catch (err) {
    console.error('AI enrich error:', err)
    const message = err instanceof Error ? err.message : 'AI enrichment failed'
    return res.status(500).json({ error: message })
  }
})

/**
 * POST /api/ai/suggest-events
 * Body: { zip?: string, context?: string } — org-level event ideas (not tied to one resident).
 */
router.post('/suggest-events', async (req, res) => {
  try {
    const { zip, context } = req.body as { zip?: string; context?: string }
    const result = await suggestCommunityEventsWithGemini({ zip, context })
    return res.json(result)
  } catch (err) {
    console.error('AI suggest-events error:', err)
    const message = err instanceof Error ? err.message : 'AI suggest-events failed'
    return res.status(500).json({ error: message })
  }
})

export default router
