import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { getResident, updateResident } from '../lib/api'
import { ResidentDrawer } from '../components/residents/ResidentDrawer'
import type { Resident } from '../lib/types'

export function ResidentDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [resident, setResident] = useState<Resident | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!id) return
    getResident(id)
      .then(setResident)
      .catch(() => setError('Resident not found'))
      .finally(() => setLoading(false))
  }, [id])

  if (loading) return <div className="text-gray-500">Loading...</div>
  if (error || !resident) return <div className="text-red-600">{error || 'Not found'}</div>

  return (
    <div className="max-w-2xl">
      <button
        type="button"
        onClick={() => navigate('/admin/residents')}
        className="text-blue-600 hover:text-blue-800 mb-4"
      >
        ← Back to residents
      </button>
      <ResidentDrawer
        resident={resident}
        open
        onClose={() => navigate('/admin/residents')}
        onSave={async (data) => {
          const updated = await updateResident(resident.id, data)
          setResident(updated)
        }}
        inline
      />
    </div>
  )
}
