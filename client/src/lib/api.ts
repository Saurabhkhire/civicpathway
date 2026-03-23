import type {
  ResidentCreateInput,
  ResidentUpdateInput,
  ResidentEnrichment,
  CivicEventRow,
  EventStatus,
  SuggestedEvent,
} from './types'

const DEV_DEFAULT_API = 'http://127.0.0.1:5000'

/**
 * Production: empty VITE_API_URL → same-origin `/api` (deploy client + API together).
 * Development: empty or unset → **direct** `http://127.0.0.1:5000` (no Vite proxy — avoids proxy failures on Windows).
 * Override anytime: `VITE_API_URL=https://my-api.example.com`
 */
function apiBase(): string {
  const raw = import.meta.env.VITE_API_URL
  const s = raw == null ? '' : String(raw).trim()
  if (s) return s.replace(/\/$/, '')
  if (import.meta.env.DEV) return DEV_DEFAULT_API
  return ''
}

/**
 * Fetch API path (must start with /).
 */
async function apiFetch(path: string, init?: RequestInit): Promise<Response> {
  const p = path.startsWith('/') ? path : `/${path}`
  const url = `${apiBase()}${p}`
  try {
    return await fetch(url, init)
  } catch (e) {
    // Wrong VITE_API_URL or custom port: one dev fallback
    if (
      import.meta.env.DEV &&
      apiBase() !== DEV_DEFAULT_API &&
      e instanceof TypeError
    ) {
      return await fetch(`${DEV_DEFAULT_API}${p}`, init)
    }
    throw e
  }
}

/** Turns generic browser network errors into actionable hints (API down / wrong URL). */
export function friendlyNetworkError(err: unknown): string {
  if (!(err instanceof Error)) return 'Request failed'
  const m = err.message
  if (
    m === 'Failed to fetch' ||
    m === 'Load failed' ||
    m.startsWith('NetworkError') ||
    /network request failed/i.test(m)
  ) {
    return (
      'Cannot reach the API at http://127.0.0.1:5000. Start it: cd server && npm run dev (or repo root: npm run dev). ' +
      'Check Windows Firewall / antivirus. Remove a bad VITE_API_URL from client/.env or set VITE_API_URL=http://127.0.0.1:5000'
    )
  }
  return m
}

export async function getServerConfig(): Promise<{
  useSupabaseRealtime: boolean
  database: string
}> {
  try {
    const res = await apiFetch('/api/config')
    if (!res.ok) throw new Error('config')
    return res.json()
  } catch {
    return { useSupabaseRealtime: false, database: 'file' }
  }
}

export async function createResident(data: ResidentCreateInput): Promise<{ id: string; created_at: string }> {
  const res = await apiFetch('/api/intake', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string }
    throw new Error(err.error || 'Failed to create resident')
  }
  return res.json()
}

export async function getResident(id: string) {
  const res = await apiFetch(`/api/residents/${id}`)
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
  const res = await apiFetch(`/api/residents${q ? '?' + q : ''}`)
  if (!res.ok) throw new Error('Failed to fetch residents')
  return res.json()
}

export async function updateResident(id: string, data: ResidentUpdateInput) {
  const res = await apiFetch(`/api/residents/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string }
    throw new Error(err.error || 'Failed to update resident')
  }
  return res.json()
}

export async function enrichResident(id: string): Promise<{
  resident_id: string
  enrichment: ResidentEnrichment
}> {
  const res = await apiFetch(`/api/ai/enrich/${id}`, { method: 'POST' })
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string }
    throw new Error(err.error || 'AI enrichment failed')
  }
  return res.json()
}

export async function getEvents(): Promise<CivicEventRow[]> {
  const res = await apiFetch('/api/events')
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
  const res = await apiFetch('/api/events', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string }
    throw new Error(err.error || 'Failed to create event')
  }
  return res.json()
}

export async function updateEvent(id: string, body: Partial<{ status: EventStatus; title: string }>) {
  const res = await apiFetch(`/api/events/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string }
    throw new Error(err.error || 'Failed to update event')
  }
  return res.json()
}

export async function signupForEvent(eventId: string, residentId: string, role: 'organizer' | 'volunteer') {
  const res = await apiFetch(`/api/events/${eventId}/signups`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ resident_id: residentId, role }),
  })
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string }
    throw new Error(err.error || 'Failed to assign')
  }
  return res.json()
}

export async function removeEventSignup(eventId: string, residentId: string) {
  const res = await apiFetch(`/api/events/${eventId}/signups/${residentId}`, { method: 'DELETE' })
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string }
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
  const res = await apiFetch('/api/ai/suggest-for-roles', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ mode: mode || 'role' }),
  })
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string }
    throw new Error(err.error || 'AI role suggestions failed')
  }
  return res.json()
}

export async function getClusterThemes(zip?: string): Promise<{ themes: import('./types').ClusteredTheme[]; message?: string }> {
  const path = zip
    ? `/api/ai/cluster-themes?zip=${encodeURIComponent(zip)}`
    : '/api/ai/cluster-themes'
  const res = await apiFetch(path)
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string }
    throw new Error(err.error || 'AI theme clustering failed')
  }
  return res.json()
}

export async function suggestSocialPosts(body?: {
  themes?: import('./types').ClusteredTheme[]
  zip?: string
}): Promise<{ postsByTheme: import('./types').SocialPostForTheme[]; message?: string }> {
  const res = await apiFetch('/api/ai/social-posts', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body || {}),
  })
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string }
    throw new Error(err.error || 'AI social posts failed')
  }
  return res.json()
}

export async function suggestCommunityEvents(body?: {
  zip?: string
  context?: string
}): Promise<{ events: SuggestedEvent[] }> {
  const res = await apiFetch('/api/ai/suggest-events', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body || {}),
  })
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string }
    throw new Error(err.error || 'AI suggest-events failed')
  }
  return res.json()
}
