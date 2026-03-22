import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { TagInput } from './TagInput'
import { ROLES, SKILLS } from '../../lib/constants'
import { enrichResident, createEvent } from '../../lib/api'
import type { Resident, ResidentStatus, ResidentEnrichment, SuggestedEvent } from '../../lib/types'

function getInitials(name: string) {
  return name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2)
}

function nameToColor(name: string) {
  let hash = 0
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash)
  return `hsl(${((hash % 360) + 360) % 360}, 60%, 45%)`
}

interface ResidentDrawerProps {
  resident: Resident
  open: boolean
  onClose: () => void
  onSave: (data: { status?: ResidentStatus; assigned_role?: string | null; tags?: string[]; notes?: string }) => Promise<void>
  inline?: boolean
}

export function ResidentDrawer({ resident, open, onClose, onSave, inline }: ResidentDrawerProps) {
  const navigate = useNavigate()
  const [status, setStatus] = useState<ResidentStatus>(resident.status)
  const [assignedRole, setAssignedRole] = useState<string | null>(resident.assigned_role || null)
  const [tags, setTags] = useState<string[]>(resident.tags || [])
  const [notes, setNotes] = useState(resident.notes || '')
  const [saving, setSaving] = useState(false)
  const [aiLoading, setAiLoading] = useState(false)
  const [aiSuggestion, setAiSuggestion] = useState<ResidentEnrichment | null>(null)
  const [aiError, setAiError] = useState<string | null>(null)
  const [creatingEventIdx, setCreatingEventIdx] = useState<number | null>(null)

  useEffect(() => {
    setStatus(resident.status)
    setAssignedRole(resident.assigned_role || null)
    setTags(resident.tags || [])
    setNotes(resident.notes || '')
    setAiSuggestion(null)
    setAiError(null)
  }, [resident])

  const handleAiSuggest = async () => {
    setAiLoading(true)
    setAiError(null)
    try {
      const { enrichment } = await enrichResident(resident.id)
      setAiSuggestion(enrichment)
    } catch (e) {
      setAiError(e instanceof Error ? e.message : 'AI failed')
    } finally {
      setAiLoading(false)
    }
  }

  const createDraftEventFromSuggestion = async (ev: SuggestedEvent, idx: number) => {
    setCreatingEventIdx(idx)
    setAiError(null)
    try {
      await createEvent({
        title: ev.title,
        description: [ev.description, ev.rationale].filter(Boolean).join('\n\n'),
        status: 'draft',
        zip: resident.zip,
        ai_suggested: true,
        source_resident_id: resident.id,
      })
      navigate('/admin/events')
      onClose()
    } catch (e) {
      setAiError(e instanceof Error ? e.message : 'Could not create event')
    } finally {
      setCreatingEventIdx(null)
    }
  }

  const applyAiToForm = () => {
    if (!aiSuggestion) return
    if (aiSuggestion.suggested_tags?.length) {
      const merged = [...new Set([...tags, ...aiSuggestion.suggested_tags])]
      setTags(merged)
    }
    if (aiSuggestion.suggested_role) setAssignedRole(aiSuggestion.suggested_role)
    if (aiSuggestion.priority_note) {
      setNotes((n) => (n ? `${n}\n\n${aiSuggestion.priority_note}` : aiSuggestion.priority_note || ''))
    }
  }

  const handleSave = async () => {
    setSaving(true)
    try {
      await onSave({
        status,
        assigned_role: assignedRole,
        tags,
        notes: notes || undefined,
      })
    } finally {
      setSaving(false)
    }
  }

  if (!open) return null

  const formContent = (
    <div
      className={
        inline
          ? 'flex flex-col'
          : 'fixed right-0 top-0 h-full w-full max-w-md bg-white shadow-xl z-50 flex flex-col'
      }
    >
      <div className="p-4 border-b border-gray-200 flex items-center justify-between">
        <h2 className="text-lg font-semibold">Edit Resident</h2>
        {!inline && (
          <button
            type="button"
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700 text-2xl leading-none"
          >
            ×
          </button>
        )}
      </div>
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
          <div className="flex items-center gap-3">
            <div
              className="w-12 h-12 rounded-full flex items-center justify-center text-white font-medium"
              style={{ backgroundColor: nameToColor(resident.name) }}
            >
              {getInitials(resident.name)}
            </div>
            <div>
              <div className="font-medium text-gray-900">{resident.name}</div>
              <div className="text-sm text-gray-500">{resident.email}</div>
              <div className="text-sm text-gray-500">{resident.zip} · {resident.issue || '—'}</div>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Status</label>
            <div className="flex gap-2">
              {(['new', 'contacted', 'active'] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setStatus(s)}
                  className={`px-4 py-2 rounded-lg text-sm font-medium ${
                    status === s ? 'bg-green-600 text-white' : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Assigned Role</label>
            <select
              value={assignedRole || ''}
              onChange={(e) => setAssignedRole(e.target.value || null)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
            >
              <option value="">No role</option>
              {ROLES.map((r) => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Tags</label>
            <TagInput tags={tags} onChange={setTags} suggestedSkills={SKILLS} />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Notes</label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={4}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
              placeholder="Add notes..."
            />
          </div>

          <div className="border border-gray-200 rounded-lg p-3 bg-gray-50">
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="text-sm font-medium text-gray-800">Gemini (Vertex or AI Studio)</span>
              <button
                type="button"
                onClick={handleAiSuggest}
                disabled={aiLoading}
                className="px-3 py-1.5 text-sm bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50"
              >
                {aiLoading ? 'Thinking…' : 'Get AI suggestions'}
              </button>
            </div>
            {aiError && <p className="text-sm text-red-600 mb-2">{aiError}</p>}
            {aiSuggestion && (
              <div className="text-sm space-y-2">
                <p className="text-gray-700"><strong>Rationale:</strong> {aiSuggestion.rationale}</p>
                {aiSuggestion.priority_note && (
                  <p className="text-gray-600"><strong>Priority:</strong> {aiSuggestion.priority_note}</p>
                )}
                <p className="text-gray-600">
                  <strong>Suggested tags:</strong> {aiSuggestion.suggested_tags?.join(', ') || '—'}
                </p>
                <p className="text-gray-600">
                  <strong>Suggested role:</strong> {aiSuggestion.suggested_role || '—'}
                </p>
                <button
                  type="button"
                  onClick={applyAiToForm}
                  className="text-sm text-indigo-600 font-medium hover:underline"
                >
                  Apply tags, role & priority note to form
                </button>
                {aiSuggestion.suggested_events && aiSuggestion.suggested_events.length > 0 && (
                  <div className="mt-3 pt-3 border-t border-gray-200">
                    <div className="font-medium text-gray-800 text-xs uppercase tracking-wide mb-2">
                      Suggested events to host
                    </div>
                    <ul className="space-y-2">
                      {aiSuggestion.suggested_events.map((ev, i) => (
                        <li key={i} className="bg-white rounded border border-gray-200 p-2">
                          <div className="font-medium text-gray-900">{ev.title}</div>
                          <p className="text-gray-600 text-xs mt-0.5">{ev.description}</p>
                          <button
                            type="button"
                            disabled={creatingEventIdx === i}
                            onClick={() => createDraftEventFromSuggestion(ev, i)}
                            className="mt-2 text-xs px-2 py-1 bg-green-600 text-white rounded hover:bg-green-700 disabled:opacity-50"
                          >
                            {creatingEventIdx === i ? 'Creating…' : 'Create draft event →'}
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>
      </div>
      <div className="p-4 border-t border-gray-200 space-y-2">
        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="w-full py-3 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700 disabled:opacity-50"
        >
          {saving ? 'Saving…' : 'Save'}
        </button>
      </div>
    </div>
  )

  if (inline) {
    return <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">{formContent}</div>
  }
  return (
    <>
      <div className="fixed inset-0 bg-black/30 z-40" onClick={onClose} />
      {formContent}
    </>
  )
}
