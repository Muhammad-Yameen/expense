import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { homeFor, useAuth } from './AuthContext'
import { FullPageSpinner } from '../components/ui'
import type { Role } from '../types'

/** Only signed-in users, optionally with a given role. */
export function RequireAuth({ role }: { role?: Role }) {
  const { user, loading } = useAuth()
  const location = useLocation()
  if (loading) return <FullPageSpinner />
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  if (role && user.role !== role) return <Navigate to={homeFor(user)} replace />
  return <Outlet />
}

/** Login and register pages: signed-in users go to their dashboard. */
export function GuestOnly() {
  const { user, loading } = useAuth()
  if (loading) return <FullPageSpinner />
  if (user) return <Navigate to={homeFor(user)} replace />
  return <Outlet />
}
