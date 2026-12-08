// The one place that talks to the backend. Every API call goes through apiFetch, so
// cookies, JSON, errors and "you've been logged out" are all handled the same way.

const apiBase = '/api'

/** Field name (e.g. "roleTitle") → error message for that field, from a 422 response. */
export type FieldErrors = Record<string, string>

export class ApiError extends Error {
  readonly status: number
  readonly fieldErrors: FieldErrors

  constructor(status: number, message: string, fieldErrors: FieldErrors = {}) {
    super(message)
    this.name = 'ApiError'
    this.status = status // 0 means the server couldn't be reached at all
    this.fieldErrors = fieldErrors
  }
}

type QueryValue = string | string[] | undefined

type RequestOptions = {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE'
  body?: unknown
  query?: Record<string, QueryValue>
  /**
   * Set on the auth endpoints, where a 401 is a normal answer ("wrong password",
   * "not logged in yet") rather than a sign that the session has expired.
   */
  skipUnauthorizedHandler?: boolean
}

// What happens when a request comes back 401 (the login cookie is missing or expired).
// The app replaces this in Step 5c so it can clear its cached data and use the router.
let onUnauthorized = (): void => {
  if (window.location.pathname !== '/login') {
    window.location.assign('/login')
  }
}

export function setUnauthorizedHandler(handler: () => void): void {
  onUnauthorized = handler
}

export async function apiFetch<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, query, skipUnauthorizedHandler = false } = options

  let response: Response
  try {
    response = await fetch(buildUrl(path, query), {
      method,
      credentials: 'include', // send the httpOnly auth cookie with every request
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw new ApiError(0, 'Could not reach the server. Check your connection and try again.')
  }

  if (response.status === 401 && !skipUnauthorizedHandler) {
    onUnauthorized()
  }

  if (!response.ok) {
    const errorBody: unknown = await response.json().catch(() => null)
    throw toApiError(response.status, errorBody)
  }

  if (response.status === 204) {
    return undefined as T // e.g. DELETE and logout return no body
  }
  return (await response.json()) as T
}

/** "/applications" + { status: ["applied", "offer"] } → "/api/applications?status=applied&status=offer" */
function buildUrl(path: string, query: Record<string, QueryValue> = {}): string {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined) continue
    for (const item of Array.isArray(value) ? value : [value]) {
      params.append(key, item)
    }
  }
  const queryString = params.toString()
  return `${apiBase}${path}${queryString ? `?${queryString}` : ''}`
}

type ValidationIssue = { loc: (string | number)[]; msg: string }

/**
 * FastAPI sends errors in two shapes:
 *   {"detail": "Company not found"}                                    ← HTTPException
 *   {"detail": [{"loc": ["body", "roleTitle"], "msg": "..."}, ...]}   ← validation (422)
 */
function toApiError(status: number, body: unknown): ApiError {
  const detail = (body as { detail?: unknown } | null)?.detail

  if (typeof detail === 'string') {
    return new ApiError(status, detail)
  }

  if (Array.isArray(detail)) {
    const fieldErrors: FieldErrors = {}
    const generalErrors: string[] = []
    for (const issue of detail as ValidationIssue[]) {
      const message = issue.msg.replace(/^Value error, /, '') // Pydantic adds this prefix
      // loc is ["body", "roleTitle"] for a field, or just ["body"] for a whole-form rule
      const field = issue.loc.length > 1 ? issue.loc[issue.loc.length - 1] : undefined
      if (typeof field === 'string' && !(field in fieldErrors)) {
        fieldErrors[field] = message
      } else {
        generalErrors.push(message)
      }
    }
    return new ApiError(
      status,
      generalErrors[0] ?? 'Please fix the highlighted fields.',
      fieldErrors,
    )
  }

  return new ApiError(status, `Something went wrong (error ${status}). Please try again.`)
}
