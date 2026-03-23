import 'dotenv/config'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { isUseSupabase } from './useSupabase.js'

let cachedAnon: SupabaseClient | undefined
let cachedAdmin: SupabaseClient | null | undefined
let cachedServer: SupabaseClient | undefined

/** Call from index.ts before listen. */
export function assertSupabaseEnv(): void {
  if (!isUseSupabase()) return
  const url = process.env.SUPABASE_URL?.trim()
  const key = process.env.SUPABASE_ANON_KEY?.trim()
  if (!url || !key) {
    console.error(
      '[server] USE_SUPABASE=true requires SUPABASE_URL and SUPABASE_ANON_KEY in server/.env'
    )
    process.exit(1)
  }
}

function supabaseUrl(): string {
  return process.env.SUPABASE_URL?.trim() || ''
}

/** Anon PostgREST client — only when USE_SUPABASE=true. */
export function getAnonSupabase(): SupabaseClient {
  if (!isUseSupabase()) {
    throw new Error('getAnonSupabase called while USE_SUPABASE=false')
  }
  if (!cachedAnon) {
    const key = process.env.SUPABASE_ANON_KEY?.trim() || ''
    cachedAnon = createClient(supabaseUrl(), key)
  }
  return cachedAnon
}

/** Admin client — bypasses RLS. */
export function getSupabaseAdmin(): SupabaseClient | null {
  if (!isUseSupabase()) return null
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim()
  if (!serviceKey) return null
  if (cachedAdmin === undefined) {
    cachedAdmin = createClient(supabaseUrl(), serviceKey)
  }
  return cachedAdmin
}

/** Legacy: service_role ?? anon (repos use this path only in Supabase mode). */
export function getServerSupabase(): SupabaseClient {
  if (!isUseSupabase()) {
    throw new Error('getServerSupabase() invalid when USE_SUPABASE=false')
  }
  if (!cachedServer) {
    cachedServer = getSupabaseAdmin() ?? getAnonSupabase()
  }
  return cachedServer
}
