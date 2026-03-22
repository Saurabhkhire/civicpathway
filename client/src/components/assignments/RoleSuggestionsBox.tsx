import { useState } from 'react'
import { suggestForRoles } from '../../lib/api'
import type {
  Resident,
  RoleSuggestions,
  IssueSuggestions,
  IssueRoleSuggestions,
  SuggestionMode,
  RoleCandidate,
} from '../../lib/types'

interface RoleSuggestionsBoxProps {
  unassignedCount: number
  residents: Resident[]
  onAssign: (resident: Resident, role: string) => Promise<void>
}

const MODE_OPTIONS: { value: SuggestionMode; label: string }[] = [
  { value: 'role', label: 'Top 3 by role' },
  { value: 'issue', label: 'Top 3 by issue' },
  { value: 'issue_role', label: 'Top 3 by issue + role' },
]

function CandidateRow({
  c,
  residentById,
  roleForAssign,
  onAssign,
}: {
  c: { resident_id: string; name: string; rationale: string; suggested_role?: string }
  residentById: Record<string, Resident>
  roleForAssign: string
  onAssign: (resident: Resident, role: string) => Promise<void>
}) {
  const resident = residentById[c.resident_id]
  if (!resident) return null
  const alreadyAssigned = !!resident.assigned_role
  const role = roleForAssign || c.suggested_role

  return (
    <li className="flex flex-col gap-1 text-sm">
      <div className="font-medium text-gray-900">{c.name}</div>
      <div className="text-gray-600 text-xs">{c.rationale}</div>
      {alreadyAssigned ? (
        <span className="text-xs text-gray-500 mt-0.5">Assigned</span>
      ) : role ? (
        <button
          type="button"
          onClick={() => onAssign(resident, role)}
          className="self-start mt-0.5 px-2 py-0.5 text-xs bg-purple-100 text-purple-800 rounded hover:bg-purple-200"
        >
          Assign as {role}
        </button>
      ) : null}
    </li>
  )
}

export function RoleSuggestionsBox({
  unassignedCount,
  residents,
  onAssign,
}: RoleSuggestionsBoxProps) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [mode, setMode] = useState<SuggestionMode>('role')
  const [suggestions, setSuggestions] = useState<
    RoleSuggestions | IssueSuggestions | IssueRoleSuggestions | null
  >(null)

  const handleFetch = async () => {
    setLoading(true)
    setError(null)
    setSuggestions(null)
    try {
      const { suggestions: s, message } = await suggestForRoles(mode)
      if (message && (typeof s !== 'object' || Object.keys(s).length === 0)) {
        setError(message)
      } else {
        setSuggestions(s)
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to get suggestions')
    } finally {
      setLoading(false)
    }
  }

  if (unassignedCount < 10) return null

  const residentById = Object.fromEntries(residents.map((r) => [r.id, r]))

  return (
    <div className="bg-indigo-50 border border-indigo-200 rounded-xl p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="font-semibold text-indigo-900">AI suggestions</h3>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={mode}
            onChange={(e) => setMode(e.target.value as SuggestionMode)}
            className="px-3 py-1.5 border border-indigo-200 rounded-lg text-sm bg-white"
          >
            {MODE_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={handleFetch}
            disabled={loading}
            className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700 disabled:opacity-50"
          >
            {loading ? 'Thinking…' : 'Get suggestions'}
          </button>
        </div>
      </div>
      {error && (
        <p className="text-sm text-amber-700 bg-amber-50 rounded px-2 py-1">{error}</p>
      )}
      {suggestions && Object.keys(suggestions).length === 0 && !error && (
        <p className="text-sm text-indigo-700">No suggestions returned. Try again.</p>
      )}

      {suggestions && mode === 'role' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {(Object.entries(suggestions as RoleSuggestions) as [string, RoleCandidate[]][]).map(([role, candidates]) => (
            <div key={role} className="bg-white rounded-lg border border-indigo-100 p-3">
              <h4 className="text-sm font-medium text-purple-800 mb-2">{role}</h4>
              <ul className="space-y-2">
                {candidates.map((c) => (
                  <CandidateRow
                    key={c.resident_id}
                    c={c}
                    residentById={residentById}
                    roleForAssign={role}
                    onAssign={onAssign}
                  />
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}

      {suggestions && mode === 'issue' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {(Object.entries(suggestions as IssueSuggestions) as [string, RoleCandidate[]][]).map(([issue, candidates]) => (
            <div key={issue} className="bg-white rounded-lg border border-indigo-100 p-3">
              <h4 className="text-sm font-medium text-purple-800 mb-2">{issue}</h4>
              <ul className="space-y-2">
                {candidates.map((c) => (
                  <CandidateRow
                    key={c.resident_id}
                    c={c}
                    residentById={residentById}
                    roleForAssign={c.suggested_role || ''}
                    onAssign={onAssign}
                  />
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}

      {suggestions && mode === 'issue_role' && (
        <div className="space-y-4">
          {(Object.entries(suggestions as IssueRoleSuggestions) as [string, Record<string, RoleCandidate[]>][]).filter(
            ([, roleMap]) => roleMap && typeof roleMap === 'object' && !Array.isArray(roleMap)
          ).map(([issue, roleMap]) => (
            <div key={issue} className="space-y-2">
              <h4 className="text-sm font-semibold text-purple-800">{issue}</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {(Object.entries(roleMap) as [string, unknown][]).map(([role, val]) => {
                  const candidates = Array.isArray(val) ? val : []
                  return (
                  <div key={`${issue}-${role}`} className="bg-white rounded-lg border border-indigo-100 p-3">
                    <h5 className="text-xs font-medium text-gray-600 mb-2">{role}</h5>
                    <ul className="space-y-2">
                      {(candidates as RoleCandidate[]).filter((c) => c && typeof c === 'object' && c.resident_id).map((c) => (
                        <CandidateRow
                          key={c.resident_id}
                          c={c}
                          residentById={residentById}
                          roleForAssign={role}
                          onAssign={onAssign}
                        />
                      ))}
                    </ul>
                  </div>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
