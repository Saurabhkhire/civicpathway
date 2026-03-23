export type ResidentStatus = 'new' | 'contacted' | 'active'
export type ResidentPathway = 'volunteer' | 'advocate' | 'leader' | 'exploring'

export interface Resident {
  id: string
  name: string
  email: string
  phone?: string
  zip: string
  issue?: string
  issue_detail?: string
  urgency: number
  engagement_types: string[]
  availability?: string
  skills: string[]
  pathway?: ResidentPathway
  status: ResidentStatus
  assigned_role?: string
  tags: string[]
  notes?: string
  created_at: string
  updated_at: string
}

export interface ResidentCreateInput {
  name: string
  email: string
  phone?: string
  zip: string
  issue?: string
  issue_detail?: string
  urgency: number
  engagement_types: string[]
  availability?: string
  skills: string[]
  pathway?: ResidentPathway
}

export interface ResidentUpdateInput {
  status?: ResidentStatus
  assigned_role?: string | null
  tags?: string[]
  notes?: string
  pathway?: ResidentPathway
}

export interface DashboardStats {
  total: number
  active: number
  assigned: number
  byIssue: { label: string; count: number }[]
  byEngagement: { label: string; count: number }[]
  byZip: { label: string; count: number }[]
  byStatus: { label: string; count: number }[]
  topIssue: string
}

export type EventStatus = 'draft' | 'scheduled' | 'completed' | 'cancelled'
export type EventSignupRole = 'organizer' | 'volunteer'

export interface CivicEvent {
  id: string
  title: string
  description?: string
  status: EventStatus
  event_starts_at?: string
  location?: string
  zip?: string
  ai_suggested: boolean
  source_resident_id?: string
  created_at: string
  updated_at: string
}

export interface EventSignup {
  id: string
  event_id: string
  resident_id: string
  role: EventSignupRole
  created_at: string
  resident?: { id: string; name: string; email: string }
}

export interface EventCreateInput {
  title: string
  description?: string
  status?: EventStatus
  event_starts_at?: string
  location?: string
  zip?: string
  ai_suggested?: boolean
  source_resident_id?: string
}

export interface EventUpdateInput {
  title?: string
  description?: string
  status?: EventStatus
  event_starts_at?: string | null
  location?: string
  zip?: string
}

/** Event row plus joined signups (API / admin Events page). */
export interface EventWithSignups extends CivicEvent {
  signups: Array<{
    id: string
    event_id: string
    resident_id: string
    role: string
    created_at: string
    resident?: { id: string; name: string; email: string }
  }>
}
