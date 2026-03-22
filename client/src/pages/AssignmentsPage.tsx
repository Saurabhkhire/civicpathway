import { useResidents } from '../hooks/useResidents'
import { AssignmentPanel } from '../components/assignments/AssignmentPanel'

export function AssignmentsPage() {
  const { residents, loading, error, updateResident } = useResidents()

  if (loading) return <div className="text-gray-500">Loading...</div>
  if (error) return <div className="text-red-600">{error}</div>

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-gray-900">Assignments</h1>
      <AssignmentPanel residents={residents} onUpdate={updateResident} />
    </div>
  )
}
