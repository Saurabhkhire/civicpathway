import { isUseSupabase } from '../useSupabase.js'
import { getServerSupabase } from '../supabase.js'
import * as localFile from './localFileDb.js'
import type { Resident, ResidentCreateInput, ResidentUpdateInput } from '../types.js'

export interface ListResidentsQuery {
  status?: string
  issue?: string
  engagement?: string
  search?: string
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

  return localFile.jsonListResidents(q)
}

export async function getResidentById(id: string): Promise<Resident | null> {
  if (isUseSupabase()) {
    const db = getServerSupabase()
    const { data, error } = await db.from('residents').select('*').eq('id', id).single()
    if (error || !data) return null
    return data as Resident
  }
  return localFile.jsonGetResidentById(id)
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

  return localFile.jsonUpdateResident(id, data)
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

  return localFile.jsonInsertResident(data)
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
  return localFile.jsonListResidentsBrief()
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
  return localFile.jsonListUnassignedResidents()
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
  return localFile.jsonListResidentsForCluster(zip)
}
