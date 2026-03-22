import 'dotenv/config'
import { VertexAI } from '@google-cloud/vertexai'
import { GoogleGenerativeAI } from '@google/generative-ai'
import type { Resident } from '../types.js'
import type { ResidentEnrichment, SuggestedEvent } from './types.js'
import { ROLES } from '../constants.js'

const ROLES_TEXT = ROLES.join(' | ')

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

function buildCommunityEventsPrompt(zip?: string, context?: string): string {
  const ctx = context?.trim() || 'General civic engagement in a US city or neighborhood.'
  return `You are helping civic coordinators plan community events.

Context:
${ctx}
${zip ? `ZIP / area focus: ${zip}` : ''}

Suggest 4-6 concrete events to host in the next 4-8 weeks (titles + short descriptions). Mix formats: workshops, tabling, cleanups, forums, phone banks where appropriate.

Respond with ONLY valid JSON, no markdown:
{"events":[{"title":"...","description":"1-2 sentences","rationale":"why it matters for this community","roles_needed":{"organizers":1,"volunteers":10}}]}

Use realistic volunteer counts (volunteers often 3-25, organizers 1-3 per event).`
}

export async function suggestCommunityEventsWithGemini(opts: {
  zip?: string
  context?: string
}): Promise<{ events: SuggestedEvent[] }> {
  const prompt = buildCommunityEventsPrompt(opts.zip, opts.context)
  const provider = resolveProvider()
  const raw = provider === 'vertex' ? await generateWithVertex(prompt) : await generateWithStudio(prompt)
  const trimmed = raw.trim()
  const jsonMatch = trimmed.match(/\{[\s\S]*\}/)
  const jsonStr = jsonMatch ? jsonMatch[0] : trimmed
  const parsed = JSON.parse(jsonStr) as { events?: SuggestedEvent[] }
  const events = Array.isArray(parsed.events) ? parsed.events : []
  return {
    events: events
      .filter((e) => e && typeof e.title === 'string')
      .map((e) => ({
        title: e.title,
        description: typeof e.description === 'string' ? e.description : '',
        rationale: typeof e.rationale === 'string' ? e.rationale : '',
        roles_needed: e.roles_needed,
      })),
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
  const provider = resolveProvider()
  const raw = provider === 'vertex' ? await generateWithVertex(prompt) : await generateWithStudio(prompt)
  try {
    return parseJsonFromModel(raw)
  } catch (e) {
    throw new Error(
      `Failed to parse Gemini JSON: ${e instanceof Error ? e.message : String(e)}. Raw: ${raw.slice(0, 500)}`
    )
  }
}
