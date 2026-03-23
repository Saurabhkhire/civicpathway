import express from 'express'
import cors from 'cors'
import intakeRouter from './routes/intake.js'
import residentsRouter from './routes/residents.js'
import aiRouter from './routes/ai.js'
import devRouter from './routes/dev.js'
import eventsRouter from './routes/events.js'
import { clearAllResidents } from './lib/clearAllResidents.js'
import { assertSupabaseEnv } from './lib/supabase.js'
import { isUseSupabase } from './lib/useSupabase.js'

assertSupabaseEnv()
if (!isUseSupabase() && !process.env.DATABASE_URL?.trim()) {
  console.error('[server] USE_SUPABASE=false requires DATABASE_URL (local PostgreSQL connection string).')
  process.exit(1)
}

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

/** Client uses this to choose Supabase Realtime vs polling. */
app.get('/api/config', (_req, res) => {
  res.json({
    useSupabaseRealtime: isUseSupabase(),
    database: isUseSupabase() ? 'supabase' : 'postgres',
  })
})

const PORT = process.env.PORT || 5000

/**
 * Wipe signups → events → residents on server start:
 * - Local Postgres (USE_SUPABASE=false): **on by default** (fresh demo each restart).
 *   Set CLEAR_RESIDENTS_ON_START=false to keep data.
 * - Supabase: **off by default**. Set CLEAR_RESIDENTS_ON_START=true to wipe on each start.
 */
function shouldClearResidentsOnStart(): boolean {
  const v = process.env.CLEAR_RESIDENTS_ON_START?.trim().toLowerCase()
  if (v === 'false' || v === '0' || v === 'no' || v === 'off') return false
  if (v === 'true' || v === '1' || v === 'yes' || v === 'on') return true
  return !isUseSupabase()
}

app.listen(PORT, async () => {
  console.log(`Civic Pathways server on port ${PORT}`)
  console.log(
    isUseSupabase()
      ? '[db] USE_SUPABASE=true (Supabase)'
      : '[db] USE_SUPABASE=false (local PostgreSQL)'
  )

  if (shouldClearResidentsOnStart()) {
    const result = await clearAllResidents()
    if (result.ok) {
      console.log(
        isUseSupabase()
          ? '[demo] Cleared event_signups, events, and residents (CLEAR_RESIDENTS_ON_START=true).'
          : '[demo] Cleared event_signups, events, and residents (default for local DB; set CLEAR_RESIDENTS_ON_START=false to skip).'
      )
    } else {
      console.error('[demo] Failed to clear residents:', result.error)
      if (isUseSupabase() && !process.env.SUPABASE_SERVICE_ROLE_KEY) {
        console.error('[demo] Tip: Add SUPABASE_SERVICE_ROLE_KEY to server/.env if RLS blocks deletes.')
      }
    }
  }
})
