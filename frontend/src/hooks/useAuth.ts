import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query'

import { getCurrentUser, login, logout, register } from '../api/auth.ts'
import { queryKeys } from '../api/queryKeys.ts'
import type { User } from '../api/types.ts'

/**
 * Who's logged in. Asks the backend once (GET /api/auth/me) when the app loads; after
 * that the answer is kept in TanStack Query's cache and updated by the hooks below.
 * Because the check runs on every page load, refreshing keeps you logged in.
 */
export function useAuth() {
  const query = useQuery({
    queryKey: queryKeys.currentUser,
    queryFn: getCurrentUser,
    staleTime: Infinity, // only changes when you log in or out, so never refetch on its own
  })
  return {
    user: query.data ?? null,
    isLoading: query.isPending,
    isError: query.isError,
    error: query.error,
    retry: query.refetch,
  }
}

export function useLogin() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: login,
    onSuccess: (user: User) => queryClient.setQueryData(queryKeys.currentUser, user),
  })
}

export function useRegister() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: register,
    onSuccess: (user: User) => queryClient.setQueryData(queryKeys.currentUser, user),
  })
}

export function useLogout() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: logout,
    // Even if the request fails, forget everything locally so the next user starts clean
    onSettled: () => markLoggedOut(queryClient),
  })
}

/**
 * Switch the app to "logged out": the user becomes null (so ProtectedRoute redirects to
 * /login) and every other piece of cached data is thrown away.
 *
 * Order matters. Setting the user to null notifies the components on screen. Calling
 * queryClient.clear() instead would delete the cache without telling them, so the page
 * would keep showing the old user.
 */
export function markLoggedOut(queryClient: QueryClient): void {
  queryClient.setQueryData(queryKeys.currentUser, null)
  queryClient.removeQueries({
    predicate: (query) => query.queryKey[0] !== queryKeys.currentUser[0],
  })
}
