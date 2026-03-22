/** One AI-suggested event (draft — coordinator creates/schedules in app) */
export interface SuggestedEvent {
  title: string
  description: string
  rationale: string
  roles_needed?: { organizers?: number; volunteers?: number }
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
