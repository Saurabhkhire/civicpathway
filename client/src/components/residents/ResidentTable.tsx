import { useState } from 'react'
import { Link } from 'react-router-dom'
import { StatusBadge } from './StatusBadge'
import { ResidentDrawer } from './ResidentDrawer'
import type { Resident } from '../../lib/types'

function getInitials(name: string) {
  return name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2)
}

function nameToColor(name: string) {
  let hash = 0
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash)
  const h = (hash % 360 + 360) % 360
  return `hsl(${h}, 60%, 45%)`
}

const STATUS_CYCLE = { new: 'contacted' as const, contacted: 'active' as const, active: 'new' as const }

interface ResidentTableProps {
  residents: Resident[]
  onUpdate: (id: string, data: { status?: Resident['status']; assigned_role?: string | null; tags?: string[]; notes?: string }) => Promise<void>
}

export function ResidentTable({ residents, onUpdate }: ResidentTableProps) {
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [selectedResident, setSelectedResident] = useState<Resident | null>(null)

  const openDrawer = (r: Resident) => {
    setSelectedResident(r)
    setDrawerOpen(true)
  }

  const handleStatusClick = async (r: Resident) => {
    const next = STATUS_CYCLE[r.status]
    await onUpdate(r.id, { status: next })
  }

  return (
    <>
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="text-left py-3 px-4 font-medium text-gray-700">Resident</th>
                <th className="text-left py-3 px-4 font-medium text-gray-700">Issue</th>
                <th className="text-left py-3 px-4 font-medium text-gray-700">Engagement</th>
                <th className="text-left py-3 px-4 font-medium text-gray-700">Status</th>
                <th className="text-left py-3 px-4 font-medium text-gray-700">Role</th>
                <th className="text-left py-3 px-4 font-medium text-gray-700">Tags</th>
                <th className="text-left py-3 px-4 font-medium text-gray-700">Date</th>
                <th className="w-16" />
              </tr>
            </thead>
            <tbody>
              {residents.map((r) => (
                <tr key={r.id} className="border-b border-gray-100 hover:bg-gray-50">
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-3">
                      <div
                        className="w-9 h-9 rounded-full flex items-center justify-center text-white text-xs font-medium"
                        style={{ backgroundColor: nameToColor(r.name) }}
                      >
                        {getInitials(r.name)}
                      </div>
                      <div>
                        <Link
                          to={`/admin/residents/${r.id}`}
                          className="font-medium text-gray-900 hover:text-blue-600"
                        >
                          {r.name}
                        </Link>
                        <div className="text-gray-500 text-xs">{r.email}</div>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    <div>
                      <div className="text-gray-800">{r.issue || '—'}</div>
                      <div className="flex gap-0.5 mt-0.5">
                        {[1, 2, 3, 4, 5].map((n) => (
                          <div
                            key={n}
                            className={`w-1.5 h-1.5 rounded-full ${
                              n <= r.urgency ? 'bg-amber-500' : 'bg-gray-200'
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex flex-wrap gap-1">
                      {(r.engagement_types || []).slice(0, 2).map((e) => (
                        <span key={e} className="px-1.5 py-0.5 bg-teal-100 text-teal-700 rounded text-xs">
                          {e}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    <StatusBadge status={r.status} onClick={() => handleStatusClick(r)} />
                  </td>
                  <td className="py-3 px-4">
                    {r.assigned_role ? (
                      <span className="px-2 py-0.5 bg-purple-100 text-purple-800 rounded text-xs">
                        {r.assigned_role}
                      </span>
                    ) : (
                      <span className="text-gray-400 text-xs">Unassigned</span>
                    )}
                  </td>
                  <td className="py-3 px-4">
                    {(r.tags || []).length > 0 ? (
                      <span className="text-gray-600">
                        {(r.tags || []).slice(0, 3).join(', ')}
                        {(r.tags || []).length > 3 && (
                          <span className="text-gray-400"> +{(r.tags || []).length - 3}</span>
                        )}
                      </span>
                    ) : (
                      <span className="text-gray-400">—</span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-gray-500">
                    {new Date(r.created_at).toLocaleDateString()}
                  </td>
                  <td className="py-3 px-4">
                    <button
                      type="button"
                      onClick={() => openDrawer(r)}
                      className="text-blue-600 hover:text-blue-800 text-sm font-medium"
                    >
                      Edit
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {residents.length === 0 && (
          <div className="py-12 text-center text-gray-500">No residents found</div>
        )}
      </div>

      {selectedResident && (
        <ResidentDrawer
          resident={selectedResident}
          open={drawerOpen}
          onClose={() => setDrawerOpen(false)}
          onSave={async (data) => {
            await onUpdate(selectedResident.id, data)
            setDrawerOpen(false)
          }}
        />
      )}
    </>
  )
}
