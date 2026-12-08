import { ApiError, apiFetch } from './client.ts'
import type { Credentials, User } from './types.ts'

// A 401 from these endpoints is an expected answer, not an expired session,
// so they skip the "redirect to login" handler.

export function register(credentials: Credentials): Promise<User> {
  return apiFetch<User>('/auth/register', {
    method: 'POST',
    body: credentials,
    skipUnauthorizedHandler: true,
  })
}

export function login(credentials: Credentials): Promise<User> {
  return apiFetch<User>('/auth/login', {
    method: 'POST',
    body: credentials,
    skipUnauthorizedHandler: true,
  })
}

export function logout(): Promise<void> {
  return apiFetch<void>('/auth/logout', { method: 'POST', skipUnauthorizedHandler: true })
}

/** The logged-in user, or null if nobody is logged in. */
export async function getCurrentUser(): Promise<User | null> {
  try {
    return await apiFetch<User>('/auth/me', { skipUnauthorizedHandler: true })
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      return null
    }
    throw error
  }
}
