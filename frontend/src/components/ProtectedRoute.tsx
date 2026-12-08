import { Navigate, Outlet, useLocation } from 'react-router'

import { useAuth } from '../hooks/useAuth.ts'
import { errorMessage } from '../lib/errors.ts'
import type { RedirectState } from '../lib/navigation.ts'
import { ErrorScreen, LoadingScreen } from './FullPageMessage.tsx'

/** Wraps every page that needs a logged-in user. Anyone else is sent to /login. */
export default function ProtectedRoute() {
  const { user, isLoading, isError, error, retry } = useAuth()
  const location = useLocation()

  if (isLoading) {
    return <LoadingScreen />
  }
  if (isError) {
    return <ErrorScreen message={errorMessage(error)} onRetry={() => void retry()} />
  }
  if (!user) {
    const state: RedirectState = { from: location.pathname + location.search }
    return <Navigate to="/login" replace state={state} />
  }
  return <Outlet />
}
