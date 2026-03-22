import { Router } from 'express'
import { clearAllResidents } from '../lib/clearAllResidents.js'

const router = Router()

/**
 * POST /api/dev/clear-residents
 * Body: { "secret": "<DEMO_RESET_SECRET>" }
 * Only works if DEMO_RESET_SECRET is set in server env.
 */
router.post('/clear-residents', async (req, res) => {
  const expected = process.env.DEMO_RESET_SECRET
  if (!expected) {
    return res.status(503).json({ error: 'Demo reset is disabled (set DEMO_RESET_SECRET in server .env)' })
  }
  const secret = typeof req.body?.secret === 'string' ? req.body.secret : ''
  if (secret !== expected) {
    return res.status(403).json({ error: 'Invalid secret' })
  }

  const result = await clearAllResidents()
  if (!result.ok) {
    return res.status(500).json({ error: result.error || 'Delete failed' })
  }
  return res.json({ ok: true, message: 'All residents deleted' })
})

export default router
