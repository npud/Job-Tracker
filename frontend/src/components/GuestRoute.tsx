import { Navigate, Outlet, useLocation } from 'react-router'

import { useAuth } from '../hooks/useAuth.ts'
import { redirectTarget } from '../lib/navigation.ts'
import { LoadingScreen } from './FullPageMessage.tsx'

/**
 * Wraps the login and register pages. A logged-in user is sent on to the app, which is
 * also how a successful login or sign-up moves you along: once the user is set, this
 * redirects to the page you originally asked for (or the applications list).
 */
export default function GuestRoute() {
  const { user, isLoading } = useAuth()
  const location = useLocation()

  if (isLoading) {
    return <LoadingScreen />
  }
  if (user) {
    return <Navigate to={redirectTarget(location.state)} replace />
  }
  return <Outlet />
}
