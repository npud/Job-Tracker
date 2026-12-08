/** Router state passed to /login so the user can be sent back where they came from. */
export type RedirectState = { from?: string }

export const homePath = '/applications'

/** The page to go to after logging in: where the user came from, or the home page. */
export function redirectTarget(state: unknown): string {
  const from = (state as RedirectState | null)?.from
  // Only allow paths inside this app (never a full URL to another site)
  return from && from.startsWith('/') && !from.startsWith('//') ? from : homePath
}
