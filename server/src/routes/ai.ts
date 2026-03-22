import { Router } from 'express'
import { supabase } from '../lib/supabase.js'
import {
  enrichResidentWithGemini,
  suggestCommunityEventsWithGemini,
  suggestTopCandidatesForRoles,
  clusterIssuesIntoThemes,
  suggestSocialPostsForThemes,
} from '../lib/ai/geminiClient.js'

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
 * Body: { zip?: string, context?: string } — org-level event ideas with suggested organizers/volunteers from residents.
 */
router.post('/suggest-events', async (req, res) => {
  try {
    const { zip, context } = req.body as { zip?: string; context?: string }
    const { data: residents } = await supabase.from('residents').select('id, name, issue, skills')
    const result = await suggestCommunityEventsWithGemini({
      zip,
      context,
      residents: (residents || []) as never[],
    })
    return res.json(result)
  } catch (err) {
    console.error('AI suggest-events error:', err)
    const message = err instanceof Error ? err.message : 'AI suggest-events failed'
    return res.status(500).json({ error: message })
  }
})

/**
 * POST /api/ai/suggest-for-roles
 * Body: { mode?: 'role' | 'issue' | 'issue_role' }
 * Fetches unassigned residents; if 10+, returns top 3 candidates. Mode: role (per role), issue (per issue), issue_role (per issue+role).
 */
router.post('/suggest-for-roles', async (req, res) => {
  try {
    const mode = ['role', 'issue', 'issue_role'].includes(req.body?.mode)
      ? req.body.mode
      : 'role'

    const { data: residents, error } = await supabase
      .from('residents')
      .select('*')
      .is('assigned_role', null)
      .order('created_at', { ascending: false })

    if (error) {
      return res.status(500).json({ error: error.message })
    }

    const unassigned = (residents || []) as Array<Record<string, unknown>>
    if (unassigned.length < 10) {
      return res.json({ suggestions: {}, message: 'Need 10+ unassigned residents for suggestions' })
    }

    const suggestions = await suggestTopCandidatesForRoles(unassigned as never, mode)
    return res.json({ suggestions, mode })
  } catch (err) {
    console.error('AI suggest-for-roles error:', err)
    const message = err instanceof Error ? err.message : 'AI role suggestions failed'
    return res.status(500).json({ error: message })
  }
})

/**
 * GET /api/ai/cluster-themes
 * Clusters by issue category + common themes in issue_detail. Optional ?zip=94110 to filter by ZIP.
 */
router.get('/cluster-themes', async (req, res) => {
  try {
    const zip = typeof req.query.zip === 'string' ? req.query.zip.trim() : undefined

    let query = supabase.from('residents').select('id, issue, issue_detail, zip')
    if (zip) {
      query = query.eq('zip', zip)
    }
    const { data: residents, error } = await query

    if (error) {
      return res.status(500).json({ error: error.message })
    }

    const rows = (residents || []) as Array<{ id: string; issue?: string; issue_detail?: string; zip: string }>
    if (rows.length < 2) {
      return res.json({ themes: [], message: zip ? `Need 2+ residents in ZIP ${zip}` : 'Need 2+ residents with issue details' })
    }

    const themes = await clusterIssuesIntoThemes(rows as never, zip)
    return res.json({ themes })
  } catch (err) {
    console.error('AI cluster-themes error:', err)
    const message = err instanceof Error ? err.message : 'AI theme clustering failed'
    return res.status(500).json({ error: message })
  }
})

/**
 * POST /api/ai/social-posts
 * Body: { themes?: ClusteredTheme[], zip?: string }
 * Generates social media post suggestions per theme. Fetches themes from cluster-themes if not provided.
 */
router.post('/social-posts', async (req, res) => {
  try {
    let themes = req.body?.themes
    const zip = typeof req.body?.zip === 'string' ? req.body.zip.trim() : undefined

    if (!Array.isArray(themes) || themes.length === 0) {
      let query = supabase.from('residents').select('id, issue, issue_detail, zip')
      if (zip) query = query.eq('zip', zip)
      const { data: rows } = await query
      const residentsList = (rows || []) as Array<{ id: string; issue?: string; issue_detail?: string; zip: string }>
      if (residentsList.length < 2) {
        return res.json({ postsByTheme: [], message: 'Need 2+ residents to cluster themes first' })
      }
      themes = await clusterIssuesIntoThemes(residentsList as never, zip)
    }

    const postsByTheme = await suggestSocialPostsForThemes(themes as never[])
    return res.json({ postsByTheme })
  } catch (err) {
    console.error('AI social-posts error:', err)
    const message = err instanceof Error ? err.message : 'AI social posts failed'
    return res.status(500).json({ error: message })
  }
})

export default router
