import { useState, useEffect } from 'react'
import { getClusterThemes } from '../../lib/api'
import type { ClusteredTheme } from '../../lib/types'

export function ClusteredThemesSection() {
  const [themes, setThemes] = useState<ClusteredTheme[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [expanded, setExpanded] = useState(true)
  const [filterByZip, setFilterByZip] = useState(false)
  const [zip, setZip] = useState('')

  const fetchThemes = async () => {
    setLoading(true)
    setError(null)
    try {
      const fetchZip = filterByZip && zip.trim() ? zip.trim() : undefined
      const { themes: t } = await getClusterThemes(fetchZip)
      setThemes(t)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to cluster themes')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchThemes()
  }, [])

  const handleRefresh = () => {
    fetchThemes()
  }

  const groupedByIssue = themes.reduce<Record<string, ClusteredTheme[]>>((acc, t) => {
    const key = t.issue || 'Other'
    if (!acc[key]) acc[key] = []
    acc[key].push(t)
    return acc
  }, {})

  if (loading && themes.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-gray-200 p-4">
        <h3 className="font-semibold text-gray-800 mb-2">Common themes from residents</h3>
        <p className="text-gray-500 text-sm">Loading…</p>
      </div>
    )
  }

  if (error && themes.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-gray-200 p-4">
        <h3 className="font-semibold text-gray-800 mb-2">Common themes from residents</h3>
        <p className="text-sm text-amber-700">{error}</p>
        <button
          type="button"
          onClick={fetchThemes}
          className="mt-2 text-sm text-indigo-600 hover:underline"
        >
          Retry
        </button>
      </div>
    )
  }

  return (
    <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
      <button
        type="button"
        onClick={() => setExpanded((e) => !e)}
        className="w-full flex items-center justify-between p-4 text-left hover:bg-gray-50"
      >
        <h3 className="font-semibold text-gray-800">Common themes from residents</h3>
        <span className="text-gray-500 text-sm">
          {expanded ? '−' : '+'} {themes.length} theme{themes.length !== 1 ? 's' : ''}
        </span>
      </button>
      {expanded && (
        <div className="px-4 pb-4 space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={filterByZip}
                onChange={(e) => setFilterByZip(e.target.checked)}
                className="rounded border-gray-300"
              />
              Filter by ZIP
            </label>
            {filterByZip && (
              <input
                type="text"
                placeholder="e.g. 94110"
                value={zip}
                onChange={(e) => setZip(e.target.value.replace(/\D/g, '').slice(0, 5))}
                maxLength={5}
                className="w-24 px-2 py-1 border border-gray-300 rounded text-sm"
              />
            )}
            <button
              type="button"
              onClick={handleRefresh}
              disabled={loading}
              className="text-sm text-indigo-600 hover:underline disabled:opacity-50"
            >
              {loading ? 'Refreshing…' : 'Refresh themes'}
            </button>
          </div>

          {themes.length === 0 && (
            <p className="text-gray-500 text-sm">
              Need 2+ residents with issue details to cluster. Add more intakes or run the seed.
              {filterByZip && zip && ` Or try without ZIP filter.`}
            </p>
          )}

          {Object.entries(groupedByIssue).map(([issue, issueThemes]) => (
            <div key={issue} className="space-y-2">
              <h4 className="text-sm font-semibold text-gray-700 uppercase tracking-wide">
                {issue}
              </h4>
              <div className="space-y-2">
                {issueThemes.map((t, i) => (
                  <div
                    key={`${t.issue}-${t.theme}-${i}`}
                    className="border border-gray-100 rounded-lg p-3 bg-gray-50/50"
                  >
                    <div className="flex items-baseline justify-between gap-2 flex-wrap">
                      <span className="font-medium text-gray-900">
                        &quot;{t.theme}&quot;
                      </span>
                      <span className="text-sm text-indigo-700 font-medium shrink-0">
                        {t.count} people
                      </span>
                    </div>
                    {t.sample_details?.length > 0 && (
                      <ul className="mt-2 text-xs text-gray-500 space-y-0.5">
                        {t.sample_details.slice(0, 4).map((d, j) => (
                          <li key={j} className="italic">&quot;{d}&quot;</li>
                        ))}
                      </ul>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
