import { Router } from 'express'
import { insertResident } from '../lib/db/residentsRepo.js'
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

    const row = await insertResident(data)
    return res.status(201).json(row)
  } catch (err) {
    console.error('Intake error:', err)
    const msg = err instanceof Error ? err.message : 'Internal server error'
    return res.status(500).json({ error: msg })
  }
})

export default router
