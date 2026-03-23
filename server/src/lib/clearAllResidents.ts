import { isUseSupabase } from './useSupabase.js'
import { getSupabaseAdmin, getAnonSupabase } from './supabase.js'
import { getPgPool } from './db/pgPool.js'

function isTableMissingError(err: { message?: string; code?: string }): boolean {
  const msg = (err.message ?? '').toLowerCase()
  const code = err.code ?? ''
  return (
    code === '42P01' ||
    msg.includes('does not exist') ||
    msg.includes('schema cache') ||
    msg.includes('could not find the table')
  )
}

async function clearLocalPg(): Promise<{ ok: boolean; error?: string }> {
  const pool = getPgPool()
  const tables = ['event_signups', 'events', 'residents'] as const
  for (const table of tables) {
    try {
      await pool.query(`DELETE FROM ${table}`)
    } catch (e) {
      const err = e as { code?: string; message?: string }
      if (isTableMissingError(err)) continue
      return { ok: false, error: err.message || String(e) }
    }
  }
  return { ok: true }
}

/**
 * Deletes signups → events → residents (FK order).
 * Supabase: uses service_role or anon. Local: raw SQL DELETE.
 */
export async function clearAllResidents(): Promise<{ ok: boolean; error?: string }> {
  if (!isUseSupabase()) {
    return clearLocalPg()
  }

  const client = getSupabaseAdmin() ?? getAnonSupabase()
  const dummy = '00000000-0000-0000-0000-000000000000'

  const s1 = await client.from('event_signups').delete().neq('id', dummy)
  if (s1.error && !isTableMissingError(s1.error)) {
    return { ok: false, error: s1.error.message }
  }

  const s2 = await client.from('events').delete().neq('id', dummy)
  if (s2.error && !isTableMissingError(s2.error)) {
    return { ok: false, error: s2.error.message }
  }

  const s3 = await client.from('residents').delete().neq('id', dummy)
  if (s3.error) {
    return { ok: false, error: s3.error.message }
  }
  return { ok: true }
}
