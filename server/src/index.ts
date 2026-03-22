import express from 'express'
import cors from 'cors'
import intakeRouter from './routes/intake.js'
import residentsRouter from './routes/residents.js'
import aiRouter from './routes/ai.js'
import devRouter from './routes/dev.js'
import eventsRouter from './routes/events.js'
import { clearAllResidents } from './lib/clearAllResidents.js'

const app = express()
app.use(
  cors({
    origin: ['http://localhost:3000', 'http://127.0.0.1:3000', 'http://localhost:5173', 'http://127.0.0.1:5173'],
  })
)
app.use(express.json())
app.use('/api/intake', intakeRouter)
app.use('/api/residents', residentsRouter)
app.use('/api/ai', aiRouter)
app.use('/api/events', eventsRouter)
app.use('/api/dev', devRouter)

const PORT = process.env.PORT || 5000

/** Non-production: always wipe signups → events → residents on each server start (fresh run). Production: only if CLEAR_RESIDENTS_ON_START=true. */
function shouldClearResidentsOnStart(): boolean {
  if (process.env.NODE_ENV === 'production') {
    return process.env.CLEAR_RESIDENTS_ON_START === 'true'
  }
  return true
}

app.listen(PORT, async () => {
  console.log(`Civic Pathways server on port ${PORT}`)

  if (shouldClearResidentsOnStart()) {
    const result = await clearAllResidents()
    if (result.ok) {
      console.log('[demo] Cleared event_signups, events, and residents (fresh run).')
    } else {
      console.error('[demo] Failed to clear residents:', result.error)
      if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
        console.error('[demo] Tip: Add SUPABASE_SERVICE_ROLE_KEY to server/.env (Supabase → Settings → API) to bypass RLS for deletes.')
      }
    }
  }
})
