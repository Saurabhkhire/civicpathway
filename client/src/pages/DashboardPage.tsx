import { Link } from 'react-router-dom'
import { useResidents } from '../hooks/useResidents'
import { StatsRow } from '../components/dashboard/StatsRow'
import { IssueBarChart } from '../components/dashboard/IssueBarChart'
import { EngagementChart } from '../components/dashboard/EngagementChart'
import { ZipChart } from '../components/dashboard/ZipChart'
import { ClusteredThemesSection } from '../components/dashboard/ClusteredThemesSection'

export function DashboardPage() {
  const { stats, loading, error } = useResidents()

  if (loading) {
    return <div className="text-gray-500">Loading...</div>
  }
  if (error) {
    return <div className="text-red-600">{error}</div>
  }

  const unassignedCount = stats.total - stats.assigned

  const statusItems = stats.byStatus.map((s) => ({
    label: s.label,
    count: s.count,
    color: s.label === 'new' ? 'bg-blue-100 text-blue-800' : s.label === 'contacted' ? 'bg-amber-100 text-amber-800' : 'bg-green-100 text-green-800',
  }))

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
      <StatsRow stats={stats} />
      {unassignedCount >= 10 && (
        <div className="bg-indigo-50 border border-indigo-200 rounded-xl p-4">
          <p className="text-sm text-indigo-900">
            <strong>{unassignedCount} residents</strong> need role assignments. Get AI suggestions for top 3 per role on the Assignments page.
          </p>
          <Link
            to="/admin/assignments"
            className="inline-block mt-2 text-sm font-medium text-indigo-700 hover:text-indigo-900"
          >
            → Assignments
          </Link>
        </div>
      )}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <IssueBarChart data={stats.byIssue} />
        <div className="space-y-4">
          <EngagementChart data={stats.byEngagement} />
          <div className="bg-white rounded-xl border border-gray-200 p-4">
            <h3 className="font-semibold text-gray-800 mb-4">Status</h3>
            <div className="flex gap-4">
              {statusItems.map((s) => (
                <div key={s.label} className={`flex-1 p-3 rounded-lg ${s.color} text-center`}>
                  <div className="text-2xl font-bold">{s.count}</div>
                  <div className="text-sm capitalize">{s.label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
      <ZipChart data={stats.byZip} />
      <ClusteredThemesSection />
    </div>
  )
}
