import { isUseSupabase } from './useSupabase.js'
import { getSupabaseAdmin, getAnonSupabase } from './supabase.js'
import { jsonClearAll } from './db/localFileDb.js'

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

/**
 * Deletes signups → events → residents (FK order).
 * Supabase: uses service_role or anon. Local: JSON file store cleared.
 */
export async function clearAllResidents(): Promise<{ ok: boolean; error?: string }> {
  if (!isUseSupabase()) {
    return jsonClearAll()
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
