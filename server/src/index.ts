import express from 'express'
import cors from 'cors'
import intakeRouter from './routes/intake.js'
import residentsRouter from './routes/residents.js'
import aiRouter from './routes/ai.js'
import devRouter from './routes/dev.js'
import eventsRouter from './routes/events.js'
import { clearAllResidents } from './lib/clearAllResidents.js'
import { getLocalStoreDisplayPath } from './lib/db/localFileDb.js'
import { runLocalDemoSeed, shouldRunAutoSeedNow } from './lib/seedLocalDemo.js'
import { assertSupabaseEnv } from './lib/supabase.js'
import { isUseSupabase } from './lib/useSupabase.js'

assertSupabaseEnv()

const app = express()
// Reflect request Origin so LAN Vite (--host), localhost vs 127.0.0.1, and direct API_URL all work.
app.use(
  cors({
    origin: true,
    credentials: true,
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
    database: isUseSupabase() ? 'supabase' : 'file',
  })
})

const PORT = Number(process.env.PORT) || 5000

/**
 * Wipe signups → events → residents on server start:
 * - Local file DB (USE_SUPABASE=false): **on by default** (fresh demo each restart).
 *   Set CLEAR_RESIDENTS_ON_START=false to keep data.
 * - Supabase: **off by default**. Set CLEAR_RESIDENTS_ON_START=true to wipe on each start.
 */
function shouldClearResidentsOnStart(): boolean {
  const v = process.env.CLEAR_RESIDENTS_ON_START?.trim().toLowerCase()
  if (v === 'false' || v === '0' || v === 'no' || v === 'off') return false
  if (v === 'true' || v === '1' || v === 'yes' || v === 'on') return true
  return !isUseSupabase()
}

// Bind all IPv4 interfaces so 127.0.0.1:PORT always works on Windows (avoids ::1-only quirks).
const server = app.listen(PORT, '0.0.0.0', async () => {
  console.log(`Civic Pathways server on port ${PORT}`)
  console.log(
    isUseSupabase()
      ? '[db] USE_SUPABASE=true (Supabase)'
      : `[db] USE_SUPABASE=false (local JSON file: ${getLocalStoreDisplayPath()})`
  )

  let clearedOk = false
  if (shouldClearResidentsOnStart()) {
    const result = await clearAllResidents()
    if (result.ok) {
      clearedOk = true
      console.log(
        isUseSupabase()
          ? '[demo] Cleared event_signups, events, and residents (CLEAR_RESIDENTS_ON_START=true).'
          : '[demo] Cleared local file store (default; set CLEAR_RESIDENTS_ON_START=false to keep data).'
      )
    } else {
      console.error('[demo] Failed to clear residents:', result.error)
      if (isUseSupabase() && !process.env.SUPABASE_SERVICE_ROLE_KEY) {
        console.error('[demo] Tip: Add SUPABASE_SERVICE_ROLE_KEY to server/.env if RLS blocks deletes.')
      }
    }
  }

  if (await shouldRunAutoSeedNow(clearedOk)) {
    const seed = await runLocalDemoSeed()
    if (seed.ok) {
      console.log(
        `[demo] Auto-seeded ${seed.inserted} synthetic residents (AUTO_SEED_DEMO=false to skip; SEED_COUNT to change).`
      )
    } else {
      console.error('[demo] Auto-seed failed:', seed.error)
    }
  }
})

server.on('error', (err: NodeJS.ErrnoException) => {
  if (err.code === 'EADDRINUSE') {
    console.error(
      `[server] Port ${PORT} is already in use. Free dev ports: from server/ run npm run ports:free (or npm run stop).`
    )
  }
})

function shutdown(signal: string) {
  console.log(`\n[server] ${signal} — closing HTTP server...`)
  server.close(() => {
    process.exit(0)
  })
  setTimeout(() => {
    console.error('[server] Forced exit (timeout).')
    process.exit(1)
  }, 10_000).unref()
}

for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP'] as const) {
  process.on(sig, () => shutdown(sig))
}
