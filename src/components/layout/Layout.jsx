import { Outlet } from 'react-router-dom'
import Sidebar from '../common/Sidebar'
import Navbar from './Navbar'
import { useAuth } from '../../context/AuthContext'
import { Navigate } from 'react-router-dom'

export default function Layout() {
  const { user } = useAuth()

  if (!user) {
    return <Navigate to="/login" replace />
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <Sidebar />
      <div className="lg:pl-64">
        <Navbar />
        <main className="py-6 px-4 sm:px-6 lg:px-8">
          <Outlet />
        </main>
      </div>
    </div>
  )
}