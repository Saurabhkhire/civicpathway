import 'dotenv/config'
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.SUPABASE_URL || ''
const supabaseAnonKey = process.env.SUPABASE_ANON_KEY || ''

if (!supabaseUrl || !supabaseAnonKey) {
  console.error(
    '[server] Missing SUPABASE_URL or SUPABASE_ANON_KEY. Copy server/.env.example to server/.env and add your Supabase credentials.'
  )
  process.exit(1)
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey)
