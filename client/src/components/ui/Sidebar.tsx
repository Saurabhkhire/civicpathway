import { NavLink, Link } from 'react-router-dom'

interface SidebarProps {
  residentCount: number
}

const navItems = [
  { to: '/admin/dashboard', label: 'Dashboard' },
  { to: '/admin/residents', label: 'Residents' },
  { to: '/admin/assignments', label: 'Assignments' },
  { to: '/admin/events', label: 'Events' },
  { to: '/admin/social', label: 'Social outreach' },
]

export function Sidebar({ residentCount }: SidebarProps) {
  return (
    <aside className="w-[220px] fixed left-0 top-0 h-full bg-gray-800 text-gray-200 flex flex-col">
      <div className="p-4 border-b border-gray-700">
        <Link to="/admin/dashboard" className="font-bold text-white hover:text-gray-200">
          Civic Pathways
        </Link>
        <div className="text-xs text-gray-400 mt-1">Admin</div>
      </div>
      <nav className="flex-1 p-3 space-y-1">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              `block px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                isActive ? 'bg-gray-700 text-white' : 'text-gray-300 hover:bg-gray-700 hover:text-white'
              }`
            }
          >
            {item.label}
          </NavLink>
        ))}
      </nav>
      <div className="p-4 border-t border-gray-700 flex items-center gap-2">
        <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
        <span className="text-sm text-gray-400">
          Live · {residentCount} resident{residentCount !== 1 ? 's' : ''}
        </span>
      </div>
    </aside>
  )
}
