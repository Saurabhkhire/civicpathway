import { supabase } from './supabase.js'

/**
 * Deletes all demo data: signups → events → residents (FK order).
 */
export async function clearAllResidents(): Promise<{ ok: boolean; error?: string }> {
  const dummy = '00000000-0000-0000-0000-000000000000'

  const s1 = await supabase.from('event_signups').delete().neq('id', dummy)
  if (s1.error) {
    return { ok: false, error: s1.error.message }
  }

  const s2 = await supabase.from('events').delete().neq('id', dummy)
  if (s2.error) {
    return { ok: false, error: s2.error.message }
  }

  const s3 = await supabase
    .from('residents')
    .delete()
    .neq('id', '00000000-0000-0000-0000-000000000000')

  if (s3.error) {
    return { ok: false, error: s3.error.message }
  }
  return { ok: true }
}
