import 'dotenv/config'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.SUPABASE_URL || ''
const supabaseAnonKey = process.env.SUPABASE_ANON_KEY || ''

if (!supabaseUrl || !supabaseAnonKey) {
  console.error(
    '[server] Missing SUPABASE_URL or SUPABASE_ANON_KEY. Copy server/.env.example to server/.env and add your Supabase credentials.'
  )
  process.exit(1)
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

/** Admin client with service_role key — bypasses RLS. Use only for server-side ops (e.g. clear demo data). */
export function getSupabaseAdmin(): SupabaseClient | null {
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!serviceKey) return null
  return createClient(supabaseUrl, serviceKey)
}
