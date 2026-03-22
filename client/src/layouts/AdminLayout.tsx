import { Outlet } from 'react-router-dom'
import { Sidebar } from '../components/ui/Sidebar'
import { useResidents } from '../hooks/useResidents'

export function AdminLayout() {
  const { residents } = useResidents()

  return (
    <div className="min-h-screen bg-gray-50">
      <Sidebar residentCount={residents.length} />
      <main className="ml-[220px] min-h-screen">
        <header className="sticky top-0 z-10 bg-white border-b border-gray-200 px-6 py-4">
          <div className="flex items-center justify-between">
            <span className="font-medium text-gray-800">
              {new Date().toLocaleDateString('en-US', {
                weekday: 'long',
                year: 'numeric',
                month: 'long',
                day: 'numeric',
              })}
            </span>
          </div>
        </header>
        <div className="p-6">
          <Outlet />
        </div>
      </main>
    </div>
  )
}
