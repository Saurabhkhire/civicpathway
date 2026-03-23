/**
 * Wipes event_signups → events → residents.
 * Run: npm run wipe (from server/)
 */

import 'dotenv/config'
import { createClient } from '@supabase/supabase-js'
import { jsonClearAll } from '../src/lib/db/localFileDb.js'

function useSupabase(): boolean {
  const v = process.env.USE_SUPABASE?.trim().toLowerCase()
  return !(v === 'false' || v === '0' || v === 'no' || v === 'off')
}

async function wipeLocalFile() {
  const r = await jsonClearAll()
  if (!r.ok) {
    console.error('Wipe failed:', r.error)
    process.exit(1)
  }
  console.log('Wiped local file store (residents, events, event_signups).')
}

async function wipeSupabase() {
  const url = process.env.SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY
  if (!url || !key) {
    console.error('Missing SUPABASE_URL or keys. Set in server/.env')
    process.exit(1)
  }
  const client = createClient(url, key)
  const dummy = '00000000-0000-0000-0000-000000000000'
  for (const table of ['event_signups', 'events', 'residents'] as const) {
    const { error } = await client.from(table).delete().neq('id', dummy)
    if (error) {
      const skip =
        error.code === '42P01' ||
        /schema cache|does not exist|could not find the table/i.test(error.message ?? '')
      if (skip) {
        console.warn(`Skipped ${table}:`, error.message)
      } else {
        console.error(`Failed to wipe ${table}:`, error.message)
        process.exit(1)
      }
    } else {
      console.log(`Wiped ${table}.`)
    }
  }
}

async function main() {
  if (useSupabase()) await wipeSupabase()
  else await wipeLocalFile()
  console.log('Done.')
}

main()
