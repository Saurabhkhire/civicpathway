import { useState } from 'react'
import { StatusBadge } from '../residents/StatusBadge'
import { ResidentDrawer } from '../residents/ResidentDrawer'
import { RoleSuggestionsBox } from './RoleSuggestionsBox'
import { ROLES } from '../../lib/constants'
import type { Resident } from '../../lib/types'

function getInitials(name: string) {
  return name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2)
}

function nameToColor(name: string) {
  let hash = 0
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash)
  return `hsl(${((hash % 360) + 360) % 360}, 60%, 45%)`
}

const QUICK_ROLES = ROLES.slice(0, 4)

interface AssignmentPanelProps {
  residents: Resident[]
  onUpdate: (id: string, data: { status?: Resident['status']; assigned_role?: string | null; tags?: string[]; notes?: string }) => Promise<void>
}

export function AssignmentPanel({ residents, onUpdate }: AssignmentPanelProps) {
  const [drawerResident, setDrawerResident] = useState<Resident | null>(null)

  const assigned = residents.filter((r) => r.assigned_role)
  const unassigned = residents.filter((r) => !r.assigned_role)

  const byRole = assigned.reduce<Record<string, Resident[]>>((acc, r) => {
    const role = r.assigned_role!
    if (!acc[role]) acc[role] = []
    acc[role].push(r)
    return acc
  }, {})

  const assignRole = async (resident: Resident, role: string) => {
    await onUpdate(resident.id, { assigned_role: role })
  }

  return (
    <div className="space-y-6">
      {unassigned.length >= 10 && (
        <RoleSuggestionsBox
          unassignedCount={unassigned.length}
          residents={residents}
          onAssign={assignRole}
        />
      )}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Assigned by role */}
      <div>
        <h2 className="text-lg font-semibold text-gray-800 mb-4">Assigned by role</h2>
        <div className="space-y-4">
          {Object.entries(byRole).map(([role, members]) => (
            <div key={role} className="bg-white rounded-xl border border-gray-200 p-4">
              <h3 className="font-medium text-purple-800 mb-3">{role}</h3>
              <div className="space-y-2">
                {members.map((r) => (
                  <div
                    key={r.id}
                    className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0"
                  >
                    <div className="flex items-center gap-2">
                      <div
                        className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs"
                        style={{ backgroundColor: nameToColor(r.name) }}
                      >
                        {getInitials(r.name)}
                      </div>
                      <div>
                        <div className="text-sm font-medium">{r.name}</div>
                        <div className="text-xs text-gray-500">{r.zip} · {r.issue || '—'}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusBadge status={r.status} />
                      <button
                        type="button"
                        onClick={() => setDrawerResident(r)}
                        className="text-blue-600 hover:text-blue-800 text-sm"
                      >
                        Edit
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
          {Object.keys(byRole).length === 0 && (
            <div className="text-gray-500 text-sm py-4">No assigned residents yet</div>
          )}
        </div>
      </div>

      {/* Unassigned */}
      <div>
        <h2 className="text-lg font-semibold text-gray-800 mb-4">Unassigned residents</h2>
        <div className="space-y-3">
          {unassigned.map((r) => (
            <div
              key={r.id}
              className="bg-white rounded-xl border border-gray-200 p-4 flex items-start justify-between gap-4"
            >
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <div
                    className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs"
                    style={{ backgroundColor: nameToColor(r.name) }}
                  >
                    {getInitials(r.name)}
                  </div>
                  <div className="font-medium">{r.name}</div>
                </div>
                <div className="text-sm text-gray-600">{r.issue || '—'}</div>
                <div className="flex flex-wrap gap-1 mt-2">
                  {(r.skills || []).slice(0, 4).map((s) => (
                    <span key={s} className="px-1.5 py-0.5 bg-teal-50 text-teal-700 rounded text-xs">
                      {s}
                    </span>
                  ))}
                </div>
                <div className="text-xs text-gray-500 mt-1">{r.availability || ''}</div>
              </div>
              <div className="flex flex-wrap gap-1 shrink-0">
                {QUICK_ROLES.map((role) => (
                  <button
                    key={role}
                    type="button"
                    onClick={() => assignRole(r, role)}
                    className="px-2 py-1 text-xs bg-purple-100 text-purple-800 rounded hover:bg-purple-200"
                  >
                    {role}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setDrawerResident(r)}
                  className="px-2 py-1 text-xs bg-gray-200 text-gray-700 rounded hover:bg-gray-300"
                >
                  More…
                </button>
              </div>
            </div>
          ))}
          {unassigned.length === 0 && (
            <div className="text-gray-500 text-sm py-4">All residents assigned</div>
          )}
        </div>
      </div>
      </div>

      {drawerResident && (
        <ResidentDrawer
          resident={drawerResident}
          open={!!drawerResident}
          onClose={() => setDrawerResident(null)}
          onSave={async (data) => {
            await onUpdate(drawerResident.id, data)
            setDrawerResident(null)
          }}
        />
      )}
    </div>
  )
}
