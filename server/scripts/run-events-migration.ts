/**
 * Runs 002_events.sql against your Supabase database.
 * Requires DATABASE_URL in server/.env (Supabase → Settings → Database → Connection string).
 * Run: npm run migrate:events (from server/)
 */

import 'dotenv/config'
import pg from 'pg'
import { readFileSync } from 'fs'
import { fileURLToPath } from 'url'
import { dirname, join } from 'path'

const __dirname = dirname(fileURLToPath(import.meta.url))

const url = process.env.DATABASE_URL
if (!url) {
  console.error('Missing DATABASE_URL in server/.env')
  console.error('Get it from: Supabase Dashboard → Settings → Database → Connection string (URI)')
  process.exit(1)
}

async function main() {
  const client = new pg.Client({ connectionString: url })
  try {
    await client.connect()
    const sqlPath = join(__dirname, '../../supabase/migrations/002_events.sql')
    const sql = readFileSync(sqlPath, 'utf8')
    await client.query(sql)
    console.log('✓ 002_events.sql ran successfully (events + event_signups tables)')
  } catch (err) {
    console.error('Migration failed:', err instanceof Error ? err.message : err)
    process.exit(1)
  } finally {
    await client.end()
  }
}

main()
