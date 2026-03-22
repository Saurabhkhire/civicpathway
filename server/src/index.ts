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

/** In dev, wipe `residents` on every server start unless CLEAR_RESIDENTS_ON_START=false. In production, only if explicitly true. */
function shouldClearResidentsOnStart(): boolean {
  if (process.env.NODE_ENV === 'production') {
    return process.env.CLEAR_RESIDENTS_ON_START === 'true'
  }
  return process.env.CLEAR_RESIDENTS_ON_START !== 'false'
}

app.listen(PORT, async () => {
  console.log(`Civic Pathways server on port ${PORT}`)

  if (shouldClearResidentsOnStart()) {
    const result = await clearAllResidents()
    if (result.ok) {
      console.log('[demo] Cleared all rows in residents (fresh run). Set CLEAR_RESIDENTS_ON_START=false to keep data.')
    } else {
      console.error('[demo] Failed to clear residents:', result.error)
    }
  }
})
