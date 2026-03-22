import type { DashboardStats } from '../../lib/types'

interface StatsRowProps {
  stats: DashboardStats
}

export function StatsRow({ stats }: StatsRowProps) {
  const cards = [
    { label: 'Total Residents', value: stats.total, color: 'bg-blue-100 text-blue-800' },
    { label: 'Active', value: stats.active, color: 'bg-green-100 text-green-800' },
    { label: 'Assigned Roles', value: stats.assigned, color: 'bg-purple-100 text-purple-800' },
    { label: 'Top Issue', value: stats.topIssue, color: 'bg-amber-100 text-amber-800' },
  ]

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {cards.map((c) => (
        <div
          key={c.label}
          className={`p-4 rounded-xl ${c.color} font-medium`}
        >
          <div className="text-sm opacity-80">{c.label}</div>
          <div className="text-2xl mt-1">{c.value}</div>
        </div>
      ))}
    </div>
  )
}
