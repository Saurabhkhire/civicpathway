import 'dotenv/config'
import { VertexAI } from '@google-cloud/vertexai'
import { GoogleGenerativeAI } from '@google/generative-ai'
import OpenAI from 'openai'
import type { Resident } from '../types.js'
import type { ResidentEnrichment, SuggestedEvent, RoleSuggestions, IssueSuggestions, IssueRoleSuggestions, SuggestionMode, ClusteredTheme, SocialPostForTheme } from './types.js'
import { ROLES, ISSUES } from '../constants.js'

const ROLES_TEXT = ROLES.join(' | ')
const ISSUES_TEXT = ISSUES.join(' | ')

function buildPrompt(resident: Resident): string {
  const payload = {
    name: resident.name,
    zip: resident.zip,
    issue: resident.issue,
    issue_detail: resident.issue_detail,
    urgency: resident.urgency,
    engagement_types: resident.engagement_types,
    skills: resident.skills,
    pathway: resident.pathway,
    availability: resident.availability,
  }
  return `You are assisting civic coordinators triaging community intake. Given this resident profile, suggest tags, an optional assigned role, and a short rationale. Do not invent private facts.

Resident data (JSON):
${JSON.stringify(payload, null, 2)}

Allowed assigned_role values (exact string match or null): ${ROLES_TEXT}

Also suggest 1-3 realistic community events this person could help organize or volunteer for (e.g. tenant rights workshop, park cleanup, voter registration tabling). Tie events to their issue, skills, and pathway.

Respond with ONLY valid JSON, no markdown, in this exact shape:
{"suggested_tags":["tag1","tag2"],"suggested_role":"Community Organizer or null","rationale":"one or two sentences","priority_note":"optional short note","suggested_events":[{"title":"short title","description":"1-2 sentences what happens at the event","rationale":"why it fits this resident","roles_needed":{"organizers":1,"volunteers":6}}]}

Rules:
- suggested_tags: lowercase, 1-8 short tokens (e.g. housing, volunteer, zip-${resident.zip} only if useful).
- suggested_role: must be one of the allowed values above, or null.
- suggested_events: array (can be empty if unclear); each event needs title, description, rationale; roles_needed optional with small integers.
- Keep rationale factual and tied to the fields given.`
}

function parseJsonFromModel(text: string): ResidentEnrichment {
  const trimmed = text.trim()
  const jsonMatch = trimmed.match(/\{[\s\S]*\}/)
  const jsonStr = jsonMatch ? jsonMatch[0] : trimmed
  const parsed = JSON.parse(jsonStr) as ResidentEnrichment
  if (!Array.isArray(parsed.suggested_tags)) parsed.suggested_tags = []
  if (parsed.suggested_role === undefined) parsed.suggested_role = null
  if (typeof parsed.rationale !== 'string') parsed.rationale = ''
  if (!Array.isArray(parsed.suggested_events)) parsed.suggested_events = []
  else {
    parsed.suggested_events = parsed.suggested_events
      .filter((e): e is SuggestedEvent => e && typeof e.title === 'string' && typeof e.description === 'string')
      .map((e) => ({
        title: e.title,
        description: typeof e.description === 'string' ? e.description : '',
        rationale: typeof e.rationale === 'string' ? e.rationale : '',
        roles_needed: e.roles_needed,
      }))
  }
  return parsed
}

function buildCommunityEventsPrompt(
  zip?: string,
  context?: string,
  residents?: Resident[]
): string {
  const ctx = context?.trim() || 'General civic engagement in a US city or neighborhood.'
  const residentBlock =
    residents && residents.length > 0
      ? `

Available residents (use their id and name for suggested_organizers / suggested_volunteers):
${JSON.stringify(
  residents.map((r) => ({ id: r.id, name: r.name, issue: r.issue, skills: r.skills })),
  null,
  2
)}

For each event, include suggested_organizers (1-2 people who could lead) and suggested_volunteers (2-6 people who could help). Use resident ids from above.`
      : ''

  return `You are helping civic coordinators plan community events.

Context:
${ctx}
${zip ? `ZIP / area focus: ${zip}` : ''}

Suggest 4-6 concrete events to host in the next 4-8 weeks (titles + short descriptions). Mix formats: workshops, tabling, cleanups, forums, phone banks where appropriate.
${residentBlock}

Respond with ONLY valid JSON, no markdown:
{"events":[{"title":"...","description":"1-2 sentences","rationale":"why it matters","roles_needed":{"organizers":1,"volunteers":10},"suggested_organizers":[{"resident_id":"<exact id>","name":"<from input>"}],"suggested_volunteers":[{"resident_id":"<exact id>","name":"<from input>"}]}]}

Use realistic counts. Copy resident_id and name from the residents list — do not swap people.`
}

export async function suggestCommunityEventsWithGemini(opts: {
  zip?: string
  context?: string
  residents?: Resident[]
}): Promise<{ events: SuggestedEvent[] }> {
  const prompt = buildCommunityEventsPrompt(opts.zip, opts.context, opts.residents)
  const raw = await generateWithFallback(prompt)
  const trimmed = raw.trim()
  const jsonMatch = trimmed.match(/\{[\s\S]*\}/)
  const jsonStr = jsonMatch ? jsonMatch[0] : trimmed
  const parsed = JSON.parse(jsonStr) as { events?: SuggestedEvent[] }
  const events = Array.isArray(parsed.events) ? parsed.events : []
  const idSet = new Set((opts.residents || []).map((r) => r.id))
  const nameById = Object.fromEntries((opts.residents || []).map((r) => [r.id, r.name]))

  return {
    events: events
      .filter((e) => e && typeof e.title === 'string')
      .map((e) => {
        const orgs = (e.suggested_organizers || [])
          .filter((p) => p?.resident_id && idSet.has(String(p.resident_id)))
          .slice(0, 3)
          .map((p) => ({
            resident_id: String(p.resident_id),
            name: nameById[String(p.resident_id)] ?? String(p.name ?? ''),
          }))
        const vols = (e.suggested_volunteers || [])
          .filter((p) => p?.resident_id && idSet.has(String(p.resident_id)))
          .slice(0, 8)
          .map((p) => ({
            resident_id: String(p.resident_id),
            name: nameById[String(p.resident_id)] ?? String(p.name ?? ''),
          }))
        return {
          title: e.title,
          description: typeof e.description === 'string' ? e.description : '',
          rationale: typeof e.rationale === 'string' ? e.rationale : '',
          roles_needed: e.roles_needed,
          suggested_organizers: orgs.length ? orgs : undefined,
          suggested_volunteers: vols.length ? vols : undefined,
        }
      }),
  }
}

/** Vertex AI (GCP) — uses Application Default Credentials or GOOGLE_APPLICATION_CREDENTIALS */
async function generateWithVertex(prompt: string): Promise<string> {
  const project = process.env.GOOGLE_CLOUD_PROJECT
  const location = process.env.GOOGLE_CLOUD_LOCATION || 'us-central1'
  const modelId = process.env.GEMINI_MODEL || 'gemini-1.5-flash'

  if (!project) {
    throw new Error('GOOGLE_CLOUD_PROJECT is required for Vertex AI')
  }

  const vertex = new VertexAI({ project, location })
  const generativeModel = vertex.getGenerativeModel({ model: modelId })
  const result = await generativeModel.generateContent({
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
  })
  const candidates = result.response.candidates
  if (!candidates?.length) {
    const block = result.response.promptFeedback?.blockReason
    throw new Error(`Vertex AI: no candidates (blocked: ${block ?? 'unknown'})`)
  }
  const parts = candidates[0].content?.parts
  const text = parts?.map((p) => ('text' in p ? p.text : '') ?? '').join('') ?? ''
  if (!text) throw new Error('Vertex AI: empty response text')
  return text
}

/** Google AI Studio — uses GEMINI_API_KEY (hackathon / dev API key) */
async function generateWithStudio(prompt: string): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY or GOOGLE_API_KEY is required for AI Studio mode')
  }
  const modelId = process.env.GEMINI_MODEL || 'gemini-1.5-flash'
  const genAI = new GoogleGenerativeAI(apiKey)
  const model = genAI.getGenerativeModel({ model: modelId })
  const result = await model.generateContent(prompt)
  const text = result.response.text()
  if (!text) throw new Error('AI Studio: empty response')
  return text
}

/** OpenAI fallback when Gemini fails — uses OPENAI_API_KEY */
async function generateWithOpenAI(prompt: string): Promise<string> {
  const apiKey = process.env.OPENAI_API_KEY
  if (!apiKey) {
    throw new Error('OPENAI_API_KEY is required for OpenAI fallback')
  }
  const model = process.env.OPENAI_MODEL || 'gpt-4o-mini'
  const client = new OpenAI({ apiKey })
  const completion = await client.chat.completions.create({
    model,
    messages: [{ role: 'user', content: prompt }],
    temperature: 0.2,
  })
  const text = completion.choices[0]?.message?.content
  if (!text) {
    throw new Error('OpenAI: empty response')
  }
  return text
}

/** Try Gemini first; on failure, fall back to OpenAI if OPENAI_API_KEY is set. If only OpenAI is configured, use it directly. */
async function generateWithFallback(prompt: string): Promise<string> {
  const hasOpenAI = !!process.env.OPENAI_API_KEY
  const hasGemini = !!(
    process.env.GOOGLE_CLOUD_PROJECT ||
    process.env.GEMINI_API_KEY ||
    process.env.GOOGLE_API_KEY
  )

  if (hasGemini) {
    try {
      const provider = resolveProvider()
      return provider === 'vertex'
        ? await generateWithVertex(prompt)
        : await generateWithStudio(prompt)
    } catch (geminiErr) {
      if (hasOpenAI) {
        console.warn('[AI] Gemini failed, using OpenAI fallback:', (geminiErr as Error).message)
        try {
          return await generateWithOpenAI(prompt)
        } catch (openaiErr) {
          throw new Error(
            `Gemini failed: ${(geminiErr as Error).message}. OpenAI fallback failed: ${(openaiErr as Error).message}`
          )
        }
      }
      throw geminiErr
    }
  }

  if (hasOpenAI) {
    return await generateWithOpenAI(prompt)
  }

  throw new Error(
    'Configure AI: set Gemini (GOOGLE_CLOUD_PROJECT or GEMINI_API_KEY) or OPENAI_API_KEY'
  )
}

/**
 * Which backend to use:
 * - vertex: set GOOGLE_CLOUD_PROJECT (+ ADC or service account JSON path)
 * - studio: set GEMINI_API_KEY (Google AI Studio key)
 * - auto: Vertex if GOOGLE_CLOUD_PROJECT is set, else studio if key is set
 */
export function resolveProvider(): 'vertex' | 'studio' {
  const explicit = process.env.GEMINI_PROVIDER?.toLowerCase()
  if (explicit === 'vertex') return 'vertex'
  if (explicit === 'studio' || explicit === 'google_ai_studio' || explicit === 'aistudio') {
    return 'studio'
  }
  if (process.env.GOOGLE_CLOUD_PROJECT) return 'vertex'
  if (process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY) return 'studio'
  throw new Error(
    'Configure Gemini: set GOOGLE_CLOUD_PROJECT (+ GOOGLE_APPLICATION_CREDENTIALS) for Vertex AI, or set GEMINI_API_KEY for Google AI Studio. Optional: GEMINI_PROVIDER=vertex|studio'
  )
}

export async function enrichResidentWithGemini(resident: Resident): Promise<ResidentEnrichment> {
  const prompt = buildPrompt(resident)
  const raw = await generateWithFallback(prompt)
  try {
    return parseJsonFromModel(raw)
  } catch (e) {
    throw new Error(
      `Failed to parse Gemini JSON: ${e instanceof Error ? e.message : String(e)}. Raw: ${raw.slice(0, 500)}`
    )
  }
}

function buildRoleSuggestionsPrompt(residents: Resident[], mode: SuggestionMode): string {
  const summaries = residents.map((r) => ({
    id: r.id,
    name: r.name,
    issue: r.issue,
    issue_detail: r.issue_detail?.slice(0, 200),
    engagement_types: r.engagement_types,
    skills: r.skills,
    availability: r.availability,
    pathway: r.pathway,
    urgency: r.urgency,
  }))
  const base = `Resident summaries (id, name, issue, skills, etc. — use id exactly):
${JSON.stringify(summaries, null, 2)}

CRITICAL: resident_id must be the id of the person you are describing in the rationale. If the rationale says "Jordan's skills" then resident_id MUST be Jordan's id, not someone else's. We display the name from our database using resident_id — mixing up ids causes wrong names to appear.`

  if (mode === 'role') {
    return `You are helping civic coordinators assign roles. Given unassigned residents, suggest the top 3 best fits for EACH role. Roles: ${ROLES_TEXT}
${base}

Return ONLY valid JSON, no markdown:
{"ROLE_NAME":[{"resident_id":"<exact id from input>","name":"<same person's name from input>","rationale":"one sentence about THIS person"}, ... up to 3 per role]}
Use exact role names. Copy resident_id and name from the input — do not swap or mix up different people.`
  }

  if (mode === 'issue') {
    return `You are helping civic coordinators engage residents by issue. Given unassigned residents, suggest the top 3 best fits for EACH issue category. Issues: ${ISSUES_TEXT}
${base}

For each issue, pick the top 3 residents most engaged or suited for that issue (skills, experience, urgency). Include suggested_role (one of: ${ROLES_TEXT}) for each.
Return ONLY valid JSON, no markdown:
{"ISSUE_NAME":[{"resident_id":"<exact id from input>","name":"<same person's name from input>","rationale":"one sentence about THIS person","suggested_role":"Community Organizer"}, ... up to 3 per issue]}
Use exact issue names. Copy resident_id and name from the input — do not swap people.`
  }

  if (mode === 'issue_role') {
    return `You are helping civic coordinators assign roles by issue. Given unassigned residents, suggest top 3 for (issue, role) pairs. Issues: ${ISSUES_TEXT}. Roles: ${ROLES_TEXT}
${base}

IMPORTANT: Limit to at most 12 (issue, role) combinations to keep response valid. Pick the most relevant pairs (issues with most residents, clearest role fits). For each pair, top 3 residents.
Return ONLY valid JSON, no markdown or code fences. Nested structure:
{"ISSUE_NAME":{"ROLE_NAME":[{"resident_id":"<exact id from input>","name":"<same person's name from input>","rationale":"one sentence about THIS person"}]}}
Use exact issue and role names. Copy resident_id and name from the input — do not swap or mix up different people.`
  }

  throw new Error(`Unknown mode: ${mode}`)
}

function normalizeCandidates(
  arr: unknown[],
  idSet: Set<string>,
  nameById: Record<string, string>
): { resident_id: string; name: string; rationale: string; suggested_role?: string }[] {
  if (!Array.isArray(arr)) return []
  return arr
    .filter(
      (c): c is Record<string, unknown> =>
        typeof c === 'object' && c !== null && !Array.isArray(c)
    )
    .filter((c) => {
      const id = c?.resident_id
      return !!id && idSet.has(String(id)) && typeof c.name === 'string' && typeof c.rationale === 'string'
    })
    .slice(0, 3)
    .map((c) => ({
      resident_id: String(c.resident_id),
      name: nameById[String(c.resident_id)] ?? String(c.name),
      rationale: String(c.rationale),
      suggested_role: typeof c.suggested_role === 'string' ? c.suggested_role : undefined,
    }))
}

export async function suggestTopCandidatesForRoles(
  residents: Resident[],
  mode: SuggestionMode = 'role'
): Promise<RoleSuggestions | IssueSuggestions | IssueRoleSuggestions> {
  if (residents.length === 0) return {}
  const prompt = buildRoleSuggestionsPrompt(residents, mode)
  const raw = await generateWithFallback(prompt)
  const trimmed = raw.trim()
  const jsonMatch = trimmed.match(/\{[\s\S]*\}/)
  const jsonStr = jsonMatch ? jsonMatch[0] : trimmed
  let parsed: Record<string, unknown>
  try {
    parsed = JSON.parse(jsonStr) as Record<string, unknown>
  } catch (parseErr) {
    throw new Error(
      `AI returned invalid JSON for ${mode} mode. Raw (first 300 chars): ${raw.slice(0, 300)}...`
    )
  }
  const idSet = new Set(residents.map((r) => r.id))
  const nameById = Object.fromEntries(residents.map((r) => [r.id, r.name]))

  if (mode === 'role') {
    const result: RoleSuggestions = {}
    for (const [role, arr] of Object.entries(parsed)) {
      const valid = normalizeCandidates(Array.isArray(arr) ? arr : [], idSet, nameById)
      if (valid.length) result[role] = valid
    }
    return result
  }

  if (mode === 'issue') {
    const result: IssueSuggestions = {}
    for (const [issue, arr] of Object.entries(parsed)) {
      const valid = normalizeCandidates(Array.isArray(arr) ? arr : [], idSet, nameById)
      if (valid.length) result[issue] = valid
    }
    return result
  }

  if (mode === 'issue_role') {
    const result: IssueRoleSuggestions = {}
    for (const [issue, roleMap] of Object.entries(parsed)) {
      if (!issue || typeof issue !== 'string') continue
      if (!roleMap || typeof roleMap !== 'object' || Array.isArray(roleMap)) continue
      const roleEntries: Record<string, { resident_id: string; name: string; rationale: string }[]> = {}
      try {
        for (const [role, arr] of Object.entries(roleMap as Record<string, unknown>)) {
          if (!role || typeof role !== 'string') continue
          const list = Array.isArray(arr) ? arr : []
          const valid = normalizeCandidates(list, idSet, nameById)
          if (valid.length) roleEntries[role] = valid
        }
      } catch {
        continue
      }
      if (Object.keys(roleEntries).length) result[issue] = roleEntries
    }
    return result
  }

  return {}
}

function buildClusterThemesPrompt(residents: Resident[], filterByZip?: string): string {
  const rows = residents
    .filter((r) => r.issue || r.issue_detail)
    .map((r) => ({
      id: r.id,
      issue: r.issue || '',
      issue_detail: (r.issue_detail || '').slice(0, 300),
      zip: r.zip,
    }))
  if (rows.length === 0) return ''
  const zipNote = filterByZip
    ? `(Data is already filtered to ZIP ${filterByZip} — do NOT add zip to theme labels.)`
    : 'Do NOT include zip or location in theme labels — cluster by matching keywords only.'
  return `You are helping civic coordinators see common themes in resident submissions. Group by ISSUE first, then cluster similar issue_detail texts within each issue.

Input (issue + issue_detail + zip):
${JSON.stringify(rows, null, 2)}

For EACH issue category (Affordable Housing, Public Safety, Education, Transit, Climate, Healthcare, Jobs, Parks, Other), find common themes or matching keywords in the issue_detail text. ${zipNote}

Format each theme:
- issue: exact issue category from input (e.g. "Affordable Housing")
- theme: a short representative phrase from submissions (e.g. "Eviction notice — looking for tenant rights resources")
- count: how many residents have similar issue_details
- sample_details: 2-4 actual phrases from their submissions (shortened)

Examples:
- Affordable Housing: "Eviction notice — looking for tenant rights" (6 people), "Rent spike / landlord raised rent 40%" (4 people)
- Transit: "Bus route canceled — seniors can't reach clinics" (3 people)

Respond with ONLY valid JSON, no markdown:
{"themes":[{"issue":"Affordable Housing","theme":"Eviction notice — looking for tenant rights resources","count":6,"sample_details":["eviction notice","tenant rights","landlord"]}]}

Rules:
- issue: must match an issue from the input.
- theme: representative phrase, no zip/location unless data is zip-filtered and location matters.
- Only include themes with count >= 2.
- sample_details: short phrases, anonymized.`
}

export async function clusterIssuesIntoThemes(
  residents: Resident[],
  filterByZip?: string
): Promise<ClusteredTheme[]> {
  const rows = residents.filter((r) => r.issue || r.issue_detail)
  if (rows.length < 2) return []
  const prompt = buildClusterThemesPrompt(residents, filterByZip)
  if (!prompt) return []
  const raw = await generateWithFallback(prompt)
  const trimmed = raw.trim()
  const jsonMatch = trimmed.match(/\{[\s\S]*\}/)
  const jsonStr = jsonMatch ? jsonMatch[0] : trimmed
  const parsed = JSON.parse(jsonStr) as { themes?: ClusteredTheme[] }
  const themes = Array.isArray(parsed.themes) ? parsed.themes : []
  return themes.filter(
    (t) =>
      t &&
      typeof t.issue === 'string' &&
      typeof t.theme === 'string' &&
      typeof t.count === 'number' &&
      Array.isArray(t.sample_details)
  )
}

function buildSocialPostsPrompt(themes: ClusteredTheme[]): string {
  return `You are helping civic coordinators with social media outreach. For each community theme below, suggest 2-4 short social media posts (Facebook, Twitter/X, Instagram) that could be posted to raise awareness or invite action.

Themes (from resident intake):
${JSON.stringify(themes, null, 2)}

Each post should:
- Be 1-3 sentences, engaging, shareable
- Reference the theme without private details
- Include a call-to-action when appropriate (e.g. "Join us", "Get involved", "Reach out")
- Be suitable for a neighborhood/civic organization account

Respond with ONLY valid JSON, no markdown:
{"posts_by_theme":[{"theme":"exact theme from input","issue":"exact issue from input","posts":["Post 1...","Post 2...","Post 3..."]}]}`
}

export async function suggestSocialPostsForThemes(
  themes: ClusteredTheme[]
): Promise<SocialPostForTheme[]> {
  if (themes.length === 0) return []
  const prompt = buildSocialPostsPrompt(themes)
  const raw = await generateWithFallback(prompt)
  const trimmed = raw.trim()
  const jsonMatch = trimmed.match(/\{[\s\S]*\}/)
  const jsonStr = jsonMatch ? jsonMatch[0] : trimmed
  const parsed = JSON.parse(jsonStr) as { posts_by_theme?: SocialPostForTheme[] }
  const list = Array.isArray(parsed.posts_by_theme) ? parsed.posts_by_theme : []
  return list.filter(
    (t) =>
      t &&
      typeof t.theme === 'string' &&
      typeof t.issue === 'string' &&
      Array.isArray(t.posts)
  )
}
