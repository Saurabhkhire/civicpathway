import { Routes, Route, Navigate } from 'react-router-dom'
import { MainLayout } from './layouts/MainLayout'
import { AdminLayout } from './layouts/AdminLayout'
import { IntakePage } from './pages/IntakePage'
import { DashboardPage } from './pages/DashboardPage'
import { ResidentsPage } from './pages/ResidentsPage'
import { ResidentDetailPage } from './pages/ResidentDetailPage'
import { AssignmentsPage } from './pages/AssignmentsPage'
import { EventsPage } from './pages/EventsPage'

function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/intake" replace />} />
      <Route element={<MainLayout />}>
        <Route path="/intake" element={<IntakePage />} />
      </Route>
      <Route path="/admin" element={<AdminLayout />}>
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<DashboardPage />} />
        <Route path="residents" element={<ResidentsPage />} />
        <Route path="residents/:id" element={<ResidentDetailPage />} />
        <Route path="assignments" element={<AssignmentsPage />} />
        <Route path="events" element={<EventsPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/intake" replace />} />
    </Routes>
  )
}

export default App
