/**
 * USE_SUPABASE=true (default): Supabase cloud + PostgREST via @supabase/supabase-js.
 * USE_SUPABASE=false: local JSON file (server/data/local-store.json or LOCAL_DB_PATH).
 */
export function isUseSupabase(): boolean {
  const v = process.env.USE_SUPABASE?.trim().toLowerCase()
  if (v === 'false' || v === '0' || v === 'no' || v === 'off') return false
  return true
}
