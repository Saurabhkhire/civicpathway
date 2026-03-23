/**
 * Inserts N synthetic residents (default 50) as if they completed public intake.
 *
 * Run: npm run seed:intake   or   npm run seed:local   (same script; local alias for clarity)
 *
 * - USE_SUPABASE=true  → needs SUPABASE_URL + SUPABASE_ANON_KEY
 * - USE_SUPABASE=false → writes to local JSON (LOCAL_DB_PATH or server/data/local-store.json)
 *
 * Local dev also auto-seeds on server start unless AUTO_SEED_DEMO=false (see server/src/index.ts).
 * Override count: SEED_COUNT=100 npm run seed:local
 */

import 'dotenv/config'
import { createClient } from '@supabase/supabase-js'
import { jsonBulkInsertResidents } from '../src/lib/db/localFileDb.js'
import { buildSyntheticResidentRows } from '../src/lib/syntheticResidents.js'

function useSupabase(): boolean {
  const v = process.env.USE_SUPABASE?.trim().toLowerCase()
  return !(v === 'false' || v === '0' || v === 'no' || v === 'off')
}

async function main() {
  const count = Math.min(500, Math.max(1, Number(process.env.SEED_COUNT) || 50))
  const emailTag = (process.env.SEED_EMAIL_TAG || 'batch').replace(/[^a-zA-Z0-9._-]/g, '')
  const rows = buildSyntheticResidentRows(count, emailTag)

  if (useSupabase()) {
    const url = process.env.SUPABASE_URL
    const key = process.env.SUPABASE_ANON_KEY
    if (!url || !key) {
      console.error('Missing SUPABASE_URL or SUPABASE_ANON_KEY for USE_SUPABASE=true.')
      process.exit(1)
    }
    const supabase = createClient(url, key)
    const { data, error } = await supabase.from('residents').insert(rows).select('id')
    if (error) {
      console.error('Seed failed:', error.message)
      process.exit(1)
    }
    console.log(`Inserted ${data?.length ?? count} rows (Supabase).`)
  } else {
    try {
      const n = await jsonBulkInsertResidents(
        rows.map((r) => ({
          name: r.name,
          email: r.email,
          phone: r.phone,
          zip: r.zip,
          issue: r.issue,
          issue_detail: r.issue_detail,
          urgency: r.urgency,
          engagement_types: r.engagement_types,
          availability: r.availability,
          skills: r.skills,
          pathway: r.pathway,
          status: r.status,
          tags: r.tags,
        }))
      )
      console.log(`Inserted ${n} rows (local JSON file).`)
    } catch (e) {
      console.error('Seed failed:', e instanceof Error ? e.message : e)
      process.exit(1)
    }
  }

  console.log('Open the admin residents table to verify. Emails: seed.<tag>.<timestamp>.N@intake.test')
}

main()
