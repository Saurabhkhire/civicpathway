import pg from 'pg'
import { isUseSupabase } from '../useSupabase.js'

let pool: pg.Pool | undefined

export function getPgPool(): pg.Pool {
  if (isUseSupabase()) {
    throw new Error('getPgPool: USE_SUPABASE is true — use Supabase client')
  }
  const url = process.env.DATABASE_URL?.trim()
  if (!url) {
    throw new Error('DATABASE_URL is required when USE_SUPABASE=false')
  }
  if (!pool) {
    const ssl =
      process.env.DATABASE_SSL === 'true' || /supabase\.co/i.test(url)
        ? { rejectUnauthorized: false }
        : undefined
    pool = new pg.Pool({ connectionString: url, ssl })
  }
  return pool
}

export async function closePgPool(): Promise<void> {
  if (pool) {
    await pool.end()
    pool = undefined
  }
}
