import { useLocation } from 'react-router'

import { redirectTarget } from '../lib/navigation.ts'

/**
 * Where "Back", "Cancel" and "Save" should take you on the application form: the list
 * exactly as you left it (e.g. /applications?status=interview&sort=-appliedAt), which the
 * list page passes along in the link's state. Falls back to the plain list.
 */
export function useReturnPath(): string {
  const location = useLocation()
  return redirectTarget(location.state)
}
