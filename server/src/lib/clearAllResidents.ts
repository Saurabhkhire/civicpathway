import { supabase, getSupabaseAdmin } from './supabase.js'

/** True if error means table doesn't exist or isn't in schema cache (run 002_events.sql). */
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
 * Deletes all demo data: signups → events → residents (FK order).
 * Uses service_role client when available (bypasses RLS); otherwise anon (may fail if RLS blocks deletes).
 * Skips event_signups/events if those tables don't exist (run 002_events.sql in Supabase).
 */
export async function clearAllResidents(): Promise<{ ok: boolean; error?: string }> {
  const client = getSupabaseAdmin() ?? supabase
  const dummy = '00000000-0000-0000-0000-000000000000'

  const s1 = await client.from('event_signups').delete().neq('id', dummy)
  if (s1.error && !isTableMissingError(s1.error)) {
    return { ok: false, error: s1.error.message }
  }

  const s2 = await client.from('events').delete().neq('id', dummy)
  if (s2.error && !isTableMissingError(s2.error)) {
    return { ok: false, error: s2.error.message }
  }

  const s3 = await client
    .from('residents')
    .delete()
    .neq('id', dummy)

  if (s3.error) {
    return { ok: false, error: s3.error.message }
  }
  return { ok: true }
}
