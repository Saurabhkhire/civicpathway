/** Person suggested for organizer/volunteer role */
export interface SuggestedEventPerson {
  resident_id: string
  name: string
}

/** One AI-suggested event (draft — coordinator creates/schedules in app) */
export interface SuggestedEvent {
  title: string
  description: string
  rationale: string
  roles_needed?: { organizers?: number; volunteers?: number }
  suggested_organizers?: SuggestedEventPerson[]
  suggested_volunteers?: SuggestedEventPerson[]
}

/** Structured output from Gemini (Vertex or AI Studio) for coordinator review */
export interface ResidentEnrichment {
  suggested_tags: string[]
  suggested_role: string | null
  rationale: string
  priority_note?: string
  /** Events this resident’s profile could align with hosting or joining */
  suggested_events?: SuggestedEvent[]
}

/** Top candidate (from AI suggestion) */
export interface RoleCandidate {
  resident_id: string
  name: string
  rationale: string
  suggested_role?: string
}

/** Role → top 3 candidates */
export type RoleSuggestions = Record<string, RoleCandidate[]>

/** Issue → top 3 candidates */
export type IssueSuggestions = Record<string, RoleCandidate[]>

/** Issue → Role → top 3 candidates */
export type IssueRoleSuggestions = Record<string, Record<string, RoleCandidate[]>>

export type SuggestionMode = 'role' | 'issue' | 'issue_role'

/** Clustered theme within an issue category (e.g. Affordable Housing — "Eviction notice..." — 6 people) */
export interface ClusteredTheme {
  issue: string
  theme: string
  count: number
  sample_details: string[]
}

/** Social post suggestion for a theme */
export interface SocialPostForTheme {
  theme: string
  issue: string
  posts: string[]
}
