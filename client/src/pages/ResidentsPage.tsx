import { useState } from 'react'
import { useResidents } from '../hooks/useResidents'
import { ResidentTable } from '../components/residents/ResidentTable'
import { ISSUES, ENGAGEMENTS } from '../lib/constants'

export function ResidentsPage() {
  const { residents, loading, error, updateResident } = useResidents()
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [issueFilter, setIssueFilter] = useState('')
  const [engagementFilter, setEngagementFilter] = useState('')

  const filtered = residents.filter((r) => {
    if (search) {
      const term = search.toLowerCase()
      if (!r.name.toLowerCase().includes(term) && !r.email.toLowerCase().includes(term)) {
        return false
      }
    }
    if (statusFilter && r.status !== statusFilter) return false
    if (issueFilter && r.issue !== issueFilter) return false
    if (engagementFilter && !(r.engagement_types || []).includes(engagementFilter)) return false
    return true
  })

  if (loading) return <div className="text-gray-500">Loading...</div>
  if (error) return <div className="text-red-600">{error}</div>

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-gray-900">Residents</h1>
      <div className="flex flex-wrap gap-3">
        <input
          type="text"
          placeholder="Search name or email..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="px-3 py-2 border border-gray-300 rounded-lg w-64 focus:ring-2 focus:ring-green-500"
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
        >
          <option value="">All statuses</option>
          <option value="new">New</option>
          <option value="contacted">Contacted</option>
          <option value="active">Active</option>
        </select>
        <select
          value={issueFilter}
          onChange={(e) => setIssueFilter(e.target.value)}
          className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
        >
          <option value="">All issues</option>
          {ISSUES.map((i) => (
            <option key={i} value={i}>{i}</option>
          ))}
        </select>
        <select
          value={engagementFilter}
          onChange={(e) => setEngagementFilter(e.target.value)}
          className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
        >
          <option value="">All engagement</option>
          {ENGAGEMENTS.map((e) => (
            <option key={e} value={e}>{e}</option>
          ))}
        </select>
        <button
          type="button"
          onClick={() => {
            setSearch('')
            setStatusFilter('')
            setIssueFilter('')
            setEngagementFilter('')
          }}
          className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300"
        >
          Clear
        </button>
      </div>
      <ResidentTable residents={filtered} onUpdate={updateResident} />
    </div>
  )
}
