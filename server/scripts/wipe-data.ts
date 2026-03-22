/**
 * Wipes all demo data: event_signups → events → residents.
 * Run: npm run wipe (from server/)
 */

import 'dotenv/config'
import { createClient } from '@supabase/supabase-js'

const url = process.env.SUPABASE_URL
const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY

if (!url || !key) {
  console.error('Missing SUPABASE_URL or keys. Set in server/.env')
  process.exit(1)
}

const client = createClient(url, key)
const dummy = '00000000-0000-0000-0000-000000000000'

async function main() {
  for (const table of ['event_signups', 'events', 'residents'] as const) {
    const { error } = await client.from(table).delete().neq('id', dummy)
    if (error) {
      const skip = error.code === '42P01' || /schema cache|does not exist|could not find the table/i.test(error.message ?? '')
      if (skip) {
        console.warn(`Skipped ${table} (table may not exist):`, error.message)
      }
      if (!skip) {
        console.error(`Failed to wipe ${table}:`, error.message)
        console.error('Tip: Add SUPABASE_SERVICE_ROLE_KEY to server/.env if RLS blocks deletes.')
        process.exit(1)
      }
    } else {
      console.log(`Wiped ${table}.`)
    }
  }
  console.log('Done.')
}

main()
