import { Router } from 'express'
import {
  listResidents,
  getResidentById,
  updateResident,
} from '../lib/db/residentsRepo.js'
import type { ResidentUpdateInput } from '../lib/types.js'

const router = Router()

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

router.get('/', async (req, res) => {
  try {
    const { status, issue, engagement, search } = req.query
    const data = await listResidents({
      status: typeof status === 'string' ? status : undefined,
      issue: typeof issue === 'string' ? issue : undefined,
      engagement: typeof engagement === 'string' ? engagement : undefined,
      search: typeof search === 'string' ? search : undefined,
    })
    return res.json(data)
  } catch (err) {
    console.error('Residents error:', err)
    const msg = err instanceof Error ? err.message : 'Internal server error'
    return res.status(500).json({ error: msg })
  }
})

router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params
    if (!id || !UUID_REGEX.test(id)) {
      return res.status(400).json({ error: 'Invalid resident ID' })
    }
    const row = await getResidentById(id)
    if (!row) {
      return res.status(404).json({ error: 'Resident not found' })
    }
    return res.json(row)
  } catch (err) {
    console.error('Resident fetch error:', err)
    return res.status(500).json({ error: 'Internal server error' })
  }
})

router.patch('/:id', async (req, res) => {
  try {
    const { id } = req.params
    const data = req.body as ResidentUpdateInput

    if (!id || !UUID_REGEX.test(id)) {
      return res.status(400).json({ error: 'Invalid resident ID' })
    }

    const updated = await updateResident(id, data)
    if (!updated) {
      return res.status(404).json({ error: 'Resident not found' })
    }
    return res.json(updated)
  } catch (err) {
    console.error('Resident update error:', err)
    const msg = err instanceof Error ? err.message : 'Internal server error'
    return res.status(500).json({ error: msg })
  }
})

export default router
