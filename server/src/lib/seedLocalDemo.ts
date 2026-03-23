/**
 * Auto-seed synthetic residents when USE_SUPABASE=false (local JSON file).
 */
import { jsonBulkInsertResidents, jsonResidentCount as getJsonResidentCount } from './db/localFileDb.js'
import { isUseSupabase } from './useSupabase.js'
import { buildSyntheticResidentRows } from './syntheticResidents.js'

export function getDemoSeedCount(): number {
  return Math.min(500, Math.max(1, Number(process.env.SEED_COUNT) || 50))
}

/** Default ON for local file mode. Set AUTO_SEED_DEMO=false to skip. */
export function shouldAutoSeedLocalDemo(): boolean {
  if (isUseSupabase()) return false
  const v = process.env.AUTO_SEED_DEMO?.trim().toLowerCase()
  if (v === 'false' || v === '0' || v === 'no' || v === 'off') return false
  return true
}

export async function runLocalDemoSeed(): Promise<{ ok: boolean; error?: string; inserted?: number }> {
  try {
    const count = getDemoSeedCount()
    const emailTag = (process.env.SEED_EMAIL_TAG || 'autostart').replace(/[^a-zA-Z0-9._-]/g, '')
    const rows = buildSyntheticResidentRows(count, emailTag)
    const n = await jsonBulkInsertResidents(
      rows.map((r) => ({
        name: r.name,
        email: r.email,
        phone: r.phone,
        zip: r.zip,
        issue: r.issue,
        issue_detail: r.issue_detail,
        urgency: r.urgency,
        engagement_types: r.engagement_types,
        availability: r.availability,
        skills: r.skills,
        pathway: r.pathway,
        status: r.status,
        tags: r.tags,
      }))
    )
    return { ok: true, inserted: n }
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) }
  }
}

/** True if we should run auto-seed now (after clear, or empty store with CLEAR off). */
export async function shouldRunAutoSeedNow(clearedSuccessfully: boolean): Promise<boolean> {
  if (!shouldAutoSeedLocalDemo()) return false
  if (clearedSuccessfully) return true
  const n = await getJsonResidentCount()
  return n === 0
}
