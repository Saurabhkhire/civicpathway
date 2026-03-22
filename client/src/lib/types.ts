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

export interface SuggestedEventPerson {
  resident_id: string
  name: string
}

export interface SuggestedEvent {
  title: string
  description: string
  rationale: string
  roles_needed?: { organizers?: number; volunteers?: number }
  suggested_organizers?: SuggestedEventPerson[]
  suggested_volunteers?: SuggestedEventPerson[]
}

export interface ResidentEnrichment {
  suggested_tags: string[]
  suggested_role: string | null
  rationale: string
  priority_note?: string
  suggested_events?: SuggestedEvent[]
}

export interface RoleCandidate {
  resident_id: string
  name: string
  rationale: string
  suggested_role?: string
}

export type RoleSuggestions = Record<string, RoleCandidate[]>
export type IssueSuggestions = Record<string, RoleCandidate[]>
export type IssueRoleSuggestions = Record<string, Record<string, RoleCandidate[]>>
export type SuggestionMode = 'role' | 'issue' | 'issue_role'

export interface ClusteredTheme {
  issue: string
  theme: string
  count: number
  sample_details: string[]
}

export interface SocialPostForTheme {
  theme: string
  issue: string
  posts: string[]
}

export type EventStatus = 'draft' | 'scheduled' | 'completed' | 'cancelled'

export interface EventSignupRow {
  id: string
  event_id: string
  resident_id: string
  role: 'organizer' | 'volunteer'
  created_at: string
  resident?: { id: string; name: string; email: string }
}

export interface CivicEventRow {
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
  signups: EventSignupRow[]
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
