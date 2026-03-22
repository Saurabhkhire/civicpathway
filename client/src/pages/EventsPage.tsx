import { useEffect, useState } from 'react'
import {
  getEvents,
  createEvent,
  updateEvent,
  signupForEvent,
  removeEventSignup,
  suggestCommunityEvents,
} from '../lib/api'
import { useResidents } from '../hooks/useResidents'
import type { CivicEventRow, EventStatus, SuggestedEvent } from '../lib/types'

export function EventsPage() {
  const { residents, loading: resLoading } = useResidents()
  const [events, setEvents] = useState<CivicEventRow[]>([])
  const [loading, setLoading] = useState(true)
  const [err, setErr] = useState<string | null>(null)
  const [aiLoading, setAiLoading] = useState(false)
  const [aiIdeas, setAiIdeas] = useState<SuggestedEvent[]>([])
  const [ctxZip, setCtxZip] = useState('')
  const [ctxText, setCtxText] = useState('')
  const [newTitle, setNewTitle] = useState('')
  const [newDesc, setNewDesc] = useState('')
  const [pickResident, setPickResident] = useState<Record<string, string>>({})

  const load = async () => {
    setErr(null)
    try {
      const data = await getEvents()
      setEvents(data.map((e) => ({ ...e, signups: e.signups || [] })))
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Failed to load events')
      setEvents([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const handleAiSuggest = async () => {
    setAiLoading(true)
    setErr(null)
    try {
      const { events: evs } = await suggestCommunityEvents({
        zip: ctxZip || undefined,
        context: ctxText || undefined,
      })
      setAiIdeas(evs)
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'AI failed')
    } finally {
      setAiLoading(false)
    }
  }

  const addDraftFromAi = async (ev: SuggestedEvent, assignSuggested = false) => {
    setErr(null)
    try {
      const created = await createEvent({
        title: ev.title,
        description: [ev.description, ev.rationale].filter(Boolean).join('\n\n'),
        status: 'draft',
        zip: ctxZip || undefined,
        ai_suggested: true,
      })
      if (assignSuggested && created?.id) {
        for (const p of ev.suggested_organizers || []) {
          try {
            await signupForEvent(created.id, p.resident_id, 'organizer')
          } catch {
            // skip if already assigned or error
          }
        }
        for (const p of ev.suggested_volunteers || []) {
          try {
            await signupForEvent(created.id, p.resident_id, 'volunteer')
          } catch {
            // skip
          }
        }
      }
      await load()
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Create failed')
    }
  }

  const addManual = async () => {
    if (!newTitle.trim()) return
    setErr(null)
    try {
      await createEvent({
        title: newTitle.trim(),
        description: newDesc.trim() || undefined,
        status: 'draft',
      })
      setNewTitle('')
      setNewDesc('')
      await load()
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Create failed')
    }
  }

  const setStatus = async (id: string, status: EventStatus) => {
    try {
      await updateEvent(id, { status })
      await load()
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Update failed')
    }
  }

  const assign = async (eventId: string, residentId: string, role: 'organizer' | 'volunteer') => {
    try {
      await signupForEvent(eventId, residentId, role)
      await load()
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Assign failed')
    }
  }

  const unassign = async (eventId: string, residentId: string) => {
    try {
      await removeEventSignup(eventId, residentId)
      await load()
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Remove failed')
    }
  }

  if (loading || resLoading) return <div className="text-gray-500">Loading…</div>

  return (
    <div className="space-y-8 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Events</h1>
        <p className="text-gray-600 text-sm mt-1">
          AI can suggest events; you create drafts, schedule them, and assign organizers or volunteers from residents.
        </p>
      </div>

      {err && <div className="p-3 bg-red-50 text-red-700 rounded-lg text-sm">{err}</div>}

      <section className="bg-white border border-gray-200 rounded-xl p-4 space-y-3">
        <h2 className="font-semibold text-gray-800">AI: suggest events to host</h2>
        <div className="flex flex-wrap gap-2">
          <input
            className="px-3 py-2 border rounded-lg w-32"
            placeholder="ZIP (optional)"
            value={ctxZip}
            onChange={(e) => setCtxZip(e.target.value)}
          />
          <input
            className="px-3 py-2 border rounded-lg flex-1 min-w-[200px]"
            placeholder="Context (optional) e.g. tenant organizing, 2025 election"
            value={ctxText}
            onChange={(e) => setCtxText(e.target.value)}
          />
          <button
            type="button"
            onClick={handleAiSuggest}
            disabled={aiLoading}
            className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium disabled:opacity-50"
          >
            {aiLoading ? 'Thinking…' : 'Suggest events'}
          </button>
        </div>
        {aiIdeas.length > 0 && (
          <ul className="space-y-2 text-sm">
            {aiIdeas.map((ev, i) => (
              <li key={i} className="border border-gray-100 rounded-lg p-3 flex flex-col gap-2">
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
                  <div className="flex-1">
                    <div className="font-medium text-gray-900">{ev.title}</div>
                    <div className="text-gray-600">{ev.description}</div>
                    <div className="text-gray-500 text-xs mt-1">{ev.rationale}</div>
                    {ev.roles_needed && (
                      <div className="text-xs text-purple-700 mt-1">
                        Suggested: {ev.roles_needed.organizers ?? 0} organizer(s),{' '}
                        {ev.roles_needed.volunteers ?? 0} volunteer(s)
                      </div>
                    )}
                  </div>
                  <div className="flex gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => addDraftFromAi(ev)}
                      className="px-3 py-1.5 bg-green-600 text-white rounded-lg text-sm"
                    >
                      Create draft
                    </button>
                    {((ev.suggested_organizers?.length ?? 0) + (ev.suggested_volunteers?.length ?? 0)) > 0 && (
                      <button
                        type="button"
                        onClick={() => addDraftFromAi(ev, true)}
                        className="px-3 py-1.5 bg-indigo-600 text-white rounded-lg text-sm"
                      >
                        Create & assign
                      </button>
                    )}
                  </div>
                </div>
                {((ev.suggested_organizers?.length ?? 0) + (ev.suggested_volunteers?.length ?? 0)) > 0 && (
                  <div className="flex flex-wrap gap-4 mt-1 pt-2 border-t border-gray-100">
                    {ev.suggested_organizers && ev.suggested_organizers.length > 0 && (
                      <div>
                        <div className="text-xs font-medium text-purple-700 mb-0.5">Suggested organizers</div>
                        <div className="flex flex-wrap gap-1">
                          {ev.suggested_organizers.map((p) => (
                            <span key={p.resident_id} className="px-2 py-0.5 bg-purple-100 text-purple-800 rounded text-xs">
                              {p.name}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                    {ev.suggested_volunteers && ev.suggested_volunteers.length > 0 && (
                      <div>
                        <div className="text-xs font-medium text-teal-700 mb-0.5">Suggested volunteers</div>
                        <div className="flex flex-wrap gap-1">
                          {ev.suggested_volunteers.map((p) => (
                            <span key={p.resident_id} className="px-2 py-0.5 bg-teal-100 text-teal-800 rounded text-xs">
                              {p.name}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="bg-white border border-gray-200 rounded-xl p-4 space-y-3">
        <h2 className="font-semibold text-gray-800">New event (manual)</h2>
        <input
          className="w-full px-3 py-2 border rounded-lg"
          placeholder="Title"
          value={newTitle}
          onChange={(e) => setNewTitle(e.target.value)}
        />
        <textarea
          className="w-full px-3 py-2 border rounded-lg"
          rows={2}
          placeholder="Description"
          value={newDesc}
          onChange={(e) => setNewDesc(e.target.value)}
        />
        <button
          type="button"
          onClick={addManual}
          className="px-4 py-2 bg-gray-800 text-white rounded-lg text-sm"
        >
          Create draft
        </button>
      </section>

      <section className="space-y-4">
        <h2 className="font-semibold text-gray-800">Your events</h2>
        {events.length === 0 && <p className="text-gray-500 text-sm">No events yet. Use AI or create one above.</p>}
        {events.map((ev) => (
          <div key={ev.id} className="bg-white border border-gray-200 rounded-xl p-4 space-y-3">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-semibold text-gray-900">{ev.title}</span>
                  {ev.ai_suggested && (
                    <span className="text-xs bg-indigo-100 text-indigo-800 px-2 py-0.5 rounded">AI suggested</span>
                  )}
                </div>
                {ev.description && <p className="text-sm text-gray-600 mt-1 whitespace-pre-wrap">{ev.description}</p>}
              </div>
              <select
                className="text-sm border rounded-lg px-2 py-1"
                value={ev.status}
                onChange={(e) => setStatus(ev.id, e.target.value as EventStatus)}
              >
                <option value="draft">draft</option>
                <option value="scheduled">scheduled</option>
                <option value="completed">completed</option>
                <option value="cancelled">cancelled</option>
              </select>
            </div>

            <div>
              <div className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-2">Assigned</div>
              {(!ev.signups || ev.signups.length === 0) && (
                <p className="text-sm text-gray-400">No organizers or volunteers yet.</p>
              )}
              <ul className="space-y-1">
                {(ev.signups || []).map((s) => (
                  <li key={s.id} className="flex items-center justify-between text-sm bg-gray-50 rounded px-2 py-1">
                    <span>
                      <span className={s.role === 'organizer' ? 'text-purple-800 font-medium' : 'text-teal-800'}>
                        {s.role}
                      </span>
                      {' · '}
                      {s.resident?.name ?? s.resident_id}
                    </span>
                    <button
                      type="button"
                      className="text-red-600 text-xs hover:underline"
                      onClick={() => unassign(ev.id, s.resident_id)}
                    >
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex flex-wrap gap-2 items-center border-t pt-3">
              <span className="text-sm text-gray-600">Add:</span>
              <select
                className="text-sm border rounded-lg px-2 py-1 max-w-[220px]"
                value={pickResident[ev.id] ?? ''}
                onChange={(e) => setPickResident((p) => ({ ...p, [ev.id]: e.target.value }))}
              >
                <option value="">Resident…</option>
                {residents.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </select>
              <button
                type="button"
                className="text-sm px-3 py-1 bg-purple-100 text-purple-900 rounded-lg"
                onClick={() => {
                  const id = pickResident[ev.id]
                  if (id) assign(ev.id, id, 'organizer')
                }}
              >
                As organizer
              </button>
              <button
                type="button"
                className="text-sm px-3 py-1 bg-teal-100 text-teal-900 rounded-lg"
                onClick={() => {
                  const id = pickResident[ev.id]
                  if (id) assign(ev.id, id, 'volunteer')
                }}
              >
                As volunteer
              </button>
            </div>
          </div>
        ))}
      </section>
    </div>
  )
}
