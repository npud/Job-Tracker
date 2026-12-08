import { useQueryClient } from '@tanstack/react-query'
import { useEffect } from 'react'

import { setUnauthorizedHandler } from '../api/client.ts'
import { markLoggedOut } from './useAuth.ts'

/**
 * When any API call comes back 401 (the login cookie expired), drop all cached data and
 * mark the user as logged out. ProtectedRoute then sends them to /login, remembering the
 * page they were on so they land back there after logging in again.
 */
export function useSessionExpiryHandler(): void {
  const queryClient = useQueryClient()

  useEffect(() => {
    setUnauthorizedHandler(() => markLoggedOut(queryClient))
  }, [queryClient])
}
