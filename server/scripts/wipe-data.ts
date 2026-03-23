/**
 * Wipes event_signups → events → residents.
 * Run: npm run wipe (from server/)
 */

import 'dotenv/config'
import { createClient } from '@supabase/supabase-js'
import pg from 'pg'

function useSupabase(): boolean {
  const v = process.env.USE_SUPABASE?.trim().toLowerCase()
  return !(v === 'false' || v === '0' || v === 'no' || v === 'off')
}

async function wipePg() {
  const url = process.env.DATABASE_URL?.trim()
  if (!url) {
    console.error('USE_SUPABASE=false requires DATABASE_URL')
    process.exit(1)
  }
  const pool = new pg.Pool({ connectionString: url })
  try {
    for (const table of ['event_signups', 'events', 'residents'] as const) {
      try {
        await pool.query(`DELETE FROM ${table}`)
        console.log(`Wiped ${table}.`)
      } catch (e) {
        const err = e as { code?: string; message?: string }
        if (err.code === '42P01') {
          console.warn(`Skipped ${table} (missing)`)
        } else {
          throw e
        }
      }
    }
  } finally {
    await pool.end()
  }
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
  else await wipePg()
  console.log('Done.')
}

main()
