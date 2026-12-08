import { ApiError, type FieldErrors } from '../api/client.ts'

/** A message that's safe to show the user for any error. */
export function errorMessage(error: unknown): string {
  if (error instanceof Error && error.message) {
    return error.message
  }
  return 'Something went wrong. Please try again.'
}

/** Per-field messages from a 422 response (empty for any other error). */
export function fieldErrorsOf(error: unknown): FieldErrors {
  return error instanceof ApiError ? error.fieldErrors : {}
}
