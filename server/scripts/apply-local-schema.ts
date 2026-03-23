/**
 * Legacy: applied PostgreSQL schema when USE_SUPABASE=false used Docker Postgres.
 * Local mode is now a JSON file — no schema step. Kept so `npm run db:local:apply` does not break.
 */

import 'dotenv/config'

function useSupabase(): boolean {
  const v = process.env.USE_SUPABASE?.trim().toLowerCase()
  return !(v === 'false' || v === '0' || v === 'no' || v === 'off')
}

async function main() {
  if (useSupabase()) {
    console.log('Skipping: USE_SUPABASE=true (use Supabase migrations / SQL Editor, not this script).')
    return
  }
  console.log(
    'No PostgreSQL schema needed. With USE_SUPABASE=false, data lives in a JSON file (default: server/data/local-store.json).'
  )
  console.log('Set LOCAL_DB_PATH in server/.env to change the file location.')
}

main()
