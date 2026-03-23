import { Router } from 'express'
import {
  getResidentById,
  listResidentsBrief,
  listUnassignedResidents,
  listResidentsForCluster,
} from '../lib/db/residentsRepo.js'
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

router.post('/enrich/:id', async (req, res) => {
  try {
    const { id } = req.params
    if (!id || !UUID_REGEX.test(id)) {
      return res.status(400).json({ error: 'Invalid resident ID' })
    }

    const resident = await getResidentById(id)
    if (!resident) {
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

router.post('/suggest-events', async (req, res) => {
  try {
    const { zip, context } = req.body as { zip?: string; context?: string }
    const residents = await listResidentsBrief()
    const result = await suggestCommunityEventsWithGemini({
      zip,
      context,
      residents: residents as never[],
    })
    return res.json(result)
  } catch (err) {
    console.error('AI suggest-events error:', err)
    const message = err instanceof Error ? err.message : 'AI suggest-events failed'
    return res.status(500).json({ error: message })
  }
})

router.post('/suggest-for-roles', async (req, res) => {
  try {
    const mode = ['role', 'issue', 'issue_role'].includes(req.body?.mode)
      ? req.body.mode
      : 'role'

    const residents = await listUnassignedResidents()
    const unassigned = residents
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

router.get('/cluster-themes', async (req, res) => {
  try {
    const zip = typeof req.query.zip === 'string' ? req.query.zip.trim() : undefined
    const residents = await listResidentsForCluster(zip)
    if (residents.length < 2) {
      return res.json({
        themes: [],
        message: zip ? `Need 2+ residents in ZIP ${zip}` : 'Need 2+ residents with issue details',
      })
    }
    const themes = await clusterIssuesIntoThemes(residents as never, zip)
    return res.json({ themes })
  } catch (err) {
    console.error('AI cluster-themes error:', err)
    const message = err instanceof Error ? err.message : 'AI theme clustering failed'
    return res.status(500).json({ error: message })
  }
})

router.post('/social-posts', async (req, res) => {
  try {
    let themes = req.body?.themes
    const zip = typeof req.body?.zip === 'string' ? req.body.zip.trim() : undefined

    if (!Array.isArray(themes) || themes.length === 0) {
      const residentsList = await listResidentsForCluster(zip)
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
