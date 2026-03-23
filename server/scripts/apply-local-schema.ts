/**
 * Applies local-db/schema.sql when USE_SUPABASE=false.
 * Run: npm run db:local:apply (from server/)
 */

import 'dotenv/config'
import pg from 'pg'
import { readFileSync } from 'fs'
import { fileURLToPath } from 'url'
import { dirname, join } from 'path'

const __dirname = dirname(fileURLToPath(import.meta.url))

const url = process.env.DATABASE_URL?.trim()
if (!url) {
  console.error('Set DATABASE_URL in server/.env')
  process.exit(1)
}

async function main() {
  const sqlPath = join(__dirname, '../../local-db/schema.sql')
  const sql = readFileSync(sqlPath, 'utf8')
  const client = new pg.Client({ connectionString: url })
  try {
    await client.connect()
    await client.query(sql)
    console.log('✓ Applied local-db/schema.sql')
  } catch (e) {
    console.error('Failed:', e instanceof Error ? e.message : e)
    process.exit(1)
  } finally {
    await client.end()
  }
}

main()
