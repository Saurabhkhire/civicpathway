import { Outlet, Link } from 'react-router-dom'

export function MainLayout() {
  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white border-b border-gray-200 px-6 py-3">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <Link to="/" className="font-semibold text-gray-900">
            Civic Pathways
          </Link>
          <Link
            to="/admin/dashboard"
            className="text-sm text-blue-600 hover:text-blue-800"
          >
            Admin →
          </Link>
        </div>
      </nav>
      <Outlet />
    </div>
  )
}
