import type {
  ResidentCreateInput,
  ResidentUpdateInput,
  ResidentEnrichment,
  CivicEventRow,
  EventStatus,
  SuggestedEvent,
} from './types'

const API_URL = import.meta.env.VITE_API_URL || ''

export async function getServerConfig(): Promise<{
  useSupabaseRealtime: boolean
  database: string
}> {
  try {
    const res = await fetch(`${API_URL}/api/config`)
    if (!res.ok) throw new Error('config')
    return res.json()
  } catch {
    return { useSupabaseRealtime: true, database: 'supabase' }
  }
}

export async function createResident(data: ResidentCreateInput): Promise<{ id: string; created_at: string }> {
  const res = await fetch(`${API_URL}/api/intake`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { error?: string }
    throw new Error(err.error || 'Failed to create resident')
  }
  return res.json()
}

export async function getResident(id: string) {
  const res = await fetch(`${API_URL}/api/residents/${id}`)
  if (!res.ok) throw new Error('Resident not found')
  return res.json()
}

export async function getResidents(params?: {
  status?: string
  issue?: string
  engagement?: string
  search?: string
}) {
  const q = new URLSearchParams(params as Record<string, string>).toString()
  const res = await fetch(`${API_URL}/api/residents${q ? '?' + q : ''}`)
  if (!res.ok) throw new Error('Failed to fetch residents')
  return res.json()
}

export async function updateResident(id: string, data: ResidentUpdateInput) {
  const res = await fetch(`${API_URL}/api/residents/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { error?: string }
    throw new Error(err.error || 'Failed to update resident')
  }
  return res.json()
}

export async function enrichResident(id: string): Promise<{
  resident_id: string
  enrichment: ResidentEnrichment
}> {
  const res = await fetch(`${API_URL}/api/ai/enrich/${id}`, { method: 'POST' })
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { error?: string }
    throw new Error(err.error || 'AI enrichment failed')
  }
  return res.json()
}

export async function getEvents(): Promise<CivicEventRow[]> {
  const res = await fetch(`${API_URL}/api/events`)
  if (!res.ok) throw new Error('Failed to fetch events')
  return res.json()
}

export async function createEvent(body: {
  title: string
  description?: string
  status?: EventStatus
  event_starts_at?: string
  location?: string
  zip?: string
  ai_suggested?: boolean
  source_resident_id?: string
}): Promise<CivicEventRow> {
  const res = await fetch(`${API_URL}/api/events`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { error?: string }
    throw new Error(err.error || 'Failed to create event')
  }
  return res.json()
}

export async function updateEvent(id: string, body: Partial<{ status: EventStatus; title: string }>) {
  const res = await fetch(`${API_URL}/api/events/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { error?: string }
    throw new Error(err.error || 'Failed to update event')
  }
  return res.json()
}

export async function signupForEvent(eventId: string, residentId: string, role: 'organizer' | 'volunteer') {
  const res = await fetch(`${API_URL}/api/events/${eventId}/signups`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ resident_id: residentId, role }),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { error?: string }
    throw new Error(err.error || 'Failed to assign')
  }
  return res.json()
}

export async function removeEventSignup(eventId: string, residentId: string) {
  const res = await fetch(`${API_URL}/api/events/${eventId}/signups/${residentId}`, { method: 'DELETE' })
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { error?: string }
    throw new Error(err.error || 'Failed to remove signup')
  }
  return res.json()
}

export async function suggestForRoles(
  mode?: import('./types').SuggestionMode
): Promise<{
  suggestions: import('./types').RoleSuggestions | import('./types').IssueSuggestions | import('./types').IssueRoleSuggestions
  mode?: import('./types').SuggestionMode
  message?: string
}> {
  const res = await fetch(`${API_URL}/api/ai/suggest-for-roles`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ mode: mode || 'role' }),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { error?: string }
    throw new Error(err.error || 'AI role suggestions failed')
  }
  return res.json()
}

export async function getClusterThemes(zip?: string): Promise<{ themes: import('./types').ClusteredTheme[]; message?: string }> {
  const url = zip ? `${API_URL}/api/ai/cluster-themes?zip=${encodeURIComponent(zip)}` : `${API_URL}/api/ai/cluster-themes`
  const res = await fetch(url)
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { error?: string }
    throw new Error(err.error || 'AI theme clustering failed')
  }
  return res.json()
}

export async function suggestSocialPosts(body?: {
  themes?: import('./types').ClusteredTheme[]
  zip?: string
}): Promise<{ postsByTheme: import('./types').SocialPostForTheme[]; message?: string }> {
  const res = await fetch(`${API_URL}/api/ai/social-posts`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body || {}),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { error?: string }
    throw new Error(err.error || 'AI social posts failed')
  }
  return res.json()
}

export async function suggestCommunityEvents(body?: {
  zip?: string
  context?: string
}): Promise<{ events: SuggestedEvent[] }> {
  const res = await fetch(`${API_URL}/api/ai/suggest-events`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body || {}),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { error?: string }
    throw new Error(err.error || 'AI suggest-events failed')
  }
  return res.json()
}
