/**
 * Runs 002_events.sql against your Supabase database.
 *
 * Recommended server/.env:
 *   SUPABASE_URL=https://YOUR_REF.supabase.co
 *   DATABASE_PASSWORD=your_database_password   (plain text)
 *
 * Pooler is tried before direct db.*.host (IPv4 / many networks can't resolve db.<ref>.supabase.co).
 * Optional:
 *   SUPABASE_POOLER_HOST=aws-1-us-east-1.pooler.supabase.com
 *   SUPABASE_POOLER_REGION=us-east-1   (default us-east-1)
 *
 * Or: DATABASE_URL without ?sslmode= (script sets ssl for supabase hosts)
 *
 * Run: npm run migrate:events (from server/)
 */

import 'dotenv/config'
import pg from 'pg'
import { readFileSync } from 'fs'
import { fileURLToPath } from 'url'
import { dirname, join } from 'path'

const __dirname = dirname(fileURLToPath(import.meta.url))

function projectRefFromSupabaseUrl(supabaseUrl: string): string | null {
  try {
    const host = new URL(supabaseUrl).hostname
    const ref = host.split('.')[0]
    return ref || null
  } catch {
    return null
  }
}

function parseDatabaseUrl(urlStr: string): {
  host: string
  port: number
  user: string
  password: string
  database: string
} {
  const base = urlStr.split('?')[0]
  const normalized = base.replace(/^postgresql:/i, 'http:')
  const parsed = new URL(normalized)
  const db = (parsed.pathname || '/postgres').replace(/^\//, '') || 'postgres'
  return {
    host: parsed.hostname,
    port: Number(parsed.port) || 5432,
    user: decodeURIComponent(parsed.username || 'postgres'),
    password: decodeURIComponent(parsed.password || ''),
    database: db,
  }
}

function sslForHost(host: string): false | { rejectUnauthorized: boolean } {
  return host.includes('supabase.co') ? { rejectUnauthorized: false } : false
}

async function main() {
  const mode = process.env.USE_SUPABASE?.trim().toLowerCase()
  if (mode === 'false' || mode === '0' || mode === 'no' || mode === 'off') {
    console.log('USE_SUPABASE=false — apply local schema with: npm run db:local:apply')
    process.exit(0)
  }

  const supabaseUrl = process.env.SUPABASE_URL?.trim()
  const dbPassword = process.env.DATABASE_PASSWORD?.trim()
  const databaseUrl = process.env.DATABASE_URL?.trim()

  type Attempt = { label: string; config: pg.ClientConfig }

  const attempts: Attempt[] = []

  const ref = supabaseUrl ? projectRefFromSupabaseUrl(supabaseUrl) : null
  if (ref && dbPassword) {
    const region = process.env.SUPABASE_POOLER_REGION?.trim() || 'us-east-1'
    const poolerHost =
      process.env.SUPABASE_POOLER_HOST?.trim() || `aws-1-${region}.pooler.supabase.com`
    // Pooler first: direct db.*.supabase.co often ENOTFOUND on IPv4-only DNS
    attempts.push({
      label: `pooler (${poolerHost})`,
      config: {
        host: poolerHost,
        port: 5432,
        user: `postgres.${ref}`,
        password: dbPassword,
        database: 'postgres',
        ssl: { rejectUnauthorized: false },
        connectionTimeoutMillis: 20000,
      },
    })
    attempts.push({
      label: 'direct (db.*.supabase.co)',
      config: {
        host: `db.${ref}.supabase.co`,
        port: 5432,
        user: 'postgres',
        password: dbPassword,
        database: 'postgres',
        ssl: { rejectUnauthorized: false },
        connectionTimeoutMillis: 20000,
      },
    })
  }

  if (databaseUrl) {
    const p = parseDatabaseUrl(databaseUrl)
    attempts.push({
      label: 'DATABASE_URL',
      config: {
        host: p.host,
        port: p.port,
        user: p.user,
        password: p.password,
        database: p.database,
        ssl: sslForHost(p.host),
        connectionTimeoutMillis: 20000,
      },
    })
  }

  if (attempts.length === 0) {
    console.error('Missing database connection. Set:')
    console.error('  SUPABASE_URL + DATABASE_PASSWORD (recommended), or')
    console.error('  DATABASE_URL')
    process.exit(1)
  }

  if (!dbPassword && databaseUrl && supabaseUrl) {
    console.warn('Tip: add DATABASE_PASSWORD to server/.env (plain DB password) so we can try pooler + direct before DATABASE_URL.')
  }

  const sqlPath = join(__dirname, '../../supabase/migrations/002_events.sql')
  const sql = readFileSync(sqlPath, 'utf8')

  const failures: { label: string; message: string }[] = []
  let lastErr: unknown
  for (const { label, config } of attempts) {
    const client = new pg.Client(config)
    try {
      await client.connect()
      await client.query(sql)
      await client.end()
      console.log(`✓ 002_events.sql applied (${label})`)
      return
    } catch (err) {
      lastErr = err
      await client.end().catch(() => {})
      const msg = err instanceof Error ? err.message : String(err)
      failures.push({ label, message: msg })
    }
  }

  for (const f of failures) {
    console.error(`  ✗ ${f.label}: ${f.message}`)
  }
  const msg = lastErr instanceof Error ? lastErr.message : String(lastErr)
  console.error('Migration failed — all connection attempts exhausted.')
  if (/password authentication failed/i.test(msg)) {
    console.error('')
    console.error('Check DATABASE_PASSWORD matches Supabase → Settings → Database.')
    console.error('If you only use DATABASE_URL, ensure the password is correct (URL-encode @ # : etc.).')
    console.error('Optional: set SUPABASE_POOLER_HOST from Dashboard → Database → Connection string (pooler).')
  }
  process.exit(1)
}

main()
