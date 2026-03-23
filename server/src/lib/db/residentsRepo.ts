import { isUseSupabase } from '../useSupabase.js'
import { getServerSupabase } from '../supabase.js'
import { getPgPool } from './pgPool.js'
import type {
  Resident,
  ResidentCreateInput,
  ResidentPathway,
  ResidentUpdateInput,
} from '../types.js'

export interface ListResidentsQuery {
  status?: string
  issue?: string
  engagement?: string
  search?: string
}

function rowToResident(r: Record<string, unknown>): Resident {
  return {
    id: String(r.id),
    name: String(r.name),
    email: String(r.email),
    phone: r.phone != null ? String(r.phone) : undefined,
    zip: String(r.zip),
    issue: r.issue != null ? String(r.issue) : undefined,
    issue_detail: r.issue_detail != null ? String(r.issue_detail) : undefined,
    urgency: Number(r.urgency ?? 3),
    engagement_types: Array.isArray(r.engagement_types) ? (r.engagement_types as string[]) : [],
    availability: r.availability != null ? String(r.availability) : undefined,
    skills: Array.isArray(r.skills) ? (r.skills as string[]) : [],
    pathway: r.pathway != null ? (r.pathway as ResidentPathway) : undefined,
    status: r.status as Resident['status'],
    assigned_role: r.assigned_role != null ? String(r.assigned_role) : undefined,
    tags: Array.isArray(r.tags) ? (r.tags as string[]) : [],
    notes: r.notes != null ? String(r.notes) : undefined,
    created_at:
      r.created_at instanceof Date
        ? r.created_at.toISOString()
        : String(r.created_at ?? ''),
    updated_at:
      r.updated_at instanceof Date
        ? r.updated_at.toISOString()
        : String(r.updated_at ?? ''),
  }
}

export async function listResidents(q: ListResidentsQuery): Promise<Resident[]> {
  if (isUseSupabase()) {
    const db = getServerSupabase()
    let query = db.from('residents').select('*').order('created_at', { ascending: false })
    if (q.status) query = query.eq('status', q.status)
    if (q.issue) query = query.eq('issue', q.issue)
    if (q.engagement) query = query.contains('engagement_types', [q.engagement])
    if (q.search?.trim()) {
      const term = `%${q.search.trim()}%`
      query = query.or(`name.ilike.${term},email.ilike.${term}`)
    }
    const { data, error } = await query
    if (error) throw new Error(error.message)
    return (data || []) as Resident[]
  }

  const pool = getPgPool()
  const conds: string[] = ['1=1']
  const params: unknown[] = []
  let n = 1
  if (q.status) {
    conds.push(`status = $${n++}`)
    params.push(q.status)
  }
  if (q.issue) {
    conds.push(`issue = $${n++}`)
    params.push(q.issue)
  }
  if (q.engagement) {
    conds.push(`$${n++}::text = ANY(engagement_types)`)
    params.push(q.engagement)
  }
  if (q.search?.trim()) {
    conds.push(`(name ILIKE $${n} OR email ILIKE $${n})`)
    params.push(`%${q.search.trim()}%`)
    n++
  }
  const sql = `SELECT * FROM residents WHERE ${conds.join(' AND ')} ORDER BY created_at DESC`
  const { rows } = await pool.query(sql, params)
  return rows.map((r) => rowToResident(r as Record<string, unknown>))
}

export async function getResidentById(id: string): Promise<Resident | null> {
  if (isUseSupabase()) {
    const db = getServerSupabase()
    const { data, error } = await db.from('residents').select('*').eq('id', id).single()
    if (error || !data) return null
    return data as Resident
  }
  const pool = getPgPool()
  const { rows } = await pool.query('SELECT * FROM residents WHERE id = $1', [id])
  if (!rows[0]) return null
  return rowToResident(rows[0] as Record<string, unknown>)
}

export async function updateResident(
  id: string,
  data: ResidentUpdateInput
): Promise<Resident | null> {
  if (isUseSupabase()) {
    const db = getServerSupabase()
    const updates: Record<string, unknown> = {}
    if (data.status !== undefined) updates.status = data.status
    if (data.assigned_role !== undefined) updates.assigned_role = data.assigned_role
    if (data.tags !== undefined) updates.tags = data.tags
    if (data.notes !== undefined) updates.notes = data.notes
    if (data.pathway !== undefined) updates.pathway = data.pathway
    if (Object.keys(updates).length === 0) {
      return getResidentById(id)
    }
    const { data: updated, error } = await db
      .from('residents')
      .update(updates)
      .eq('id', id)
      .select()
      .single()
    if (error) throw new Error(error.message)
    return updated as Resident
  }

  const pool = getPgPool()
  const sets: string[] = []
  const params: unknown[] = []
  let i = 1
  if (data.status !== undefined) {
    sets.push(`status = $${i++}`)
    params.push(data.status)
  }
  if (data.assigned_role !== undefined) {
    sets.push(`assigned_role = $${i++}`)
    params.push(data.assigned_role)
  }
  if (data.tags !== undefined) {
    sets.push(`tags = $${i++}`)
    params.push(data.tags)
  }
  if (data.notes !== undefined) {
    sets.push(`notes = $${i++}`)
    params.push(data.notes)
  }
  if (data.pathway !== undefined) {
    sets.push(`pathway = $${i++}`)
    params.push(data.pathway)
  }
  if (sets.length === 0) return getResidentById(id)
  params.push(id)
  const sql = `UPDATE residents SET ${sets.join(', ')} WHERE id = $${i} RETURNING *`
  const { rows } = await pool.query(sql, params)
  if (!rows[0]) return null
  return rowToResident(rows[0] as Record<string, unknown>)
}

export async function insertResident(
  data: ResidentCreateInput
): Promise<{ id: string; created_at: string }> {
  if (isUseSupabase()) {
    const db = getServerSupabase()
    const insert = {
      name: data.name.trim(),
      email: data.email.trim(),
      phone: data.phone?.trim() || null,
      zip: data.zip.trim(),
      issue: data.issue || null,
      issue_detail: data.issue_detail || null,
      urgency: data.urgency ?? 3,
      engagement_types: data.engagement_types || [],
      availability: data.availability || null,
      skills: data.skills || [],
      pathway: data.pathway || null,
      status: 'new' as const,
      tags: [] as string[],
    }
    const { data: row, error } = await db.from('residents').insert(insert).select('id, created_at').single()
    if (error) throw new Error(error.message)
    return { id: row.id, created_at: row.created_at }
  }

  const pool = getPgPool()
  const { rows } = await pool.query(
    `INSERT INTO residents (
      name, email, phone, zip, issue, issue_detail, urgency, engagement_types,
      availability, skills, pathway, status, tags
    ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,'new','{}')
    RETURNING id, created_at`,
    [
      data.name.trim(),
      data.email.trim(),
      data.phone?.trim() || null,
      data.zip.trim(),
      data.issue || null,
      data.issue_detail || null,
      data.urgency ?? 3,
      data.engagement_types || [],
      data.availability || null,
      data.skills || [],
      data.pathway || null,
    ]
  )
  const r = rows[0] as { id: string; created_at: Date }
  return {
    id: String(r.id),
    created_at: r.created_at instanceof Date ? r.created_at.toISOString() : String(r.created_at),
  }
}

export async function listResidentsBrief(): Promise<
  Pick<Resident, 'id' | 'name' | 'issue' | 'skills'>[]
> {
  if (isUseSupabase()) {
    const db = getServerSupabase()
    const { data, error } = await db.from('residents').select('id, name, issue, skills')
    if (error) throw new Error(error.message)
    return (data || []) as Pick<Resident, 'id' | 'name' | 'issue' | 'skills'>[]
  }
  const pool = getPgPool()
  const { rows } = await pool.query(
    'SELECT id, name, issue, skills FROM residents ORDER BY created_at DESC'
  )
  return rows.map((r) => ({
    id: String(r.id),
    name: String(r.name),
    issue: r.issue != null ? String(r.issue) : undefined,
    skills: Array.isArray(r.skills) ? (r.skills as string[]) : [],
  }))
}

export async function listUnassignedResidents(): Promise<Resident[]> {
  if (isUseSupabase()) {
    const db = getServerSupabase()
    const { data, error } = await db
      .from('residents')
      .select('*')
      .is('assigned_role', null)
      .order('created_at', { ascending: false })
    if (error) throw new Error(error.message)
    return (data || []) as Resident[]
  }
  const pool = getPgPool()
  const { rows } = await pool.query(
    `SELECT * FROM residents WHERE assigned_role IS NULL ORDER BY created_at DESC`
  )
  return rows.map((r) => rowToResident(r as Record<string, unknown>))
}

export async function listResidentsForCluster(zip?: string): Promise<
  Array<{ id: string; issue?: string; issue_detail?: string; zip: string }>
> {
  if (isUseSupabase()) {
    const db = getServerSupabase()
    let query = db.from('residents').select('id, issue, issue_detail, zip')
    if (zip) query = query.eq('zip', zip)
    const { data, error } = await query
    if (error) throw new Error(error.message)
    return (data || []) as Array<{ id: string; issue?: string; issue_detail?: string; zip: string }>
  }
  const pool = getPgPool()
  if (zip) {
    const { rows } = await pool.query(
      'SELECT id, issue, issue_detail, zip FROM residents WHERE zip = $1',
      [zip]
    )
    return rows as Array<{ id: string; issue?: string; issue_detail?: string; zip: string }>
  }
  const { rows } = await pool.query('SELECT id, issue, issue_detail, zip FROM residents')
  return rows as Array<{ id: string; issue?: string; issue_detail?: string; zip: string }>
}
