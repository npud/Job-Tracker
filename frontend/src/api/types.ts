// TypeScript versions of the backend's JSON shapes (app/schemas/*.py).
// If you change a schema in the backend, update the matching type here.
// IDs are UUID strings; dates and times arrive as ISO strings.

// ---- enums ----
// Arrays (instead of TypeScript enums) so the UI can loop over them, e.g. for a <select>.

export const applicationStatuses = [
  'wishlist',
  'applied',
  'phone_screen',
  'interview',
  'offer',
  'rejected',
  'withdrawn',
] as const
export type ApplicationStatus = (typeof applicationStatuses)[number]

export const statusLabels: Record<ApplicationStatus, string> = {
  wishlist: 'Wishlist',
  applied: 'Applied',
  phone_screen: 'Phone screen',
  interview: 'Interview',
  offer: 'Offer',
  rejected: 'Rejected',
  withdrawn: 'Withdrawn',
}

export const remoteTypes = ['onsite', 'hybrid', 'remote'] as const
export type RemoteType = (typeof remoteTypes)[number]

export const remoteTypeLabels: Record<RemoteType, string> = {
  onsite: 'On-site',
  hybrid: 'Hybrid',
  remote: 'Remote',
}

// ---- auth ----

export type User = {
  id: string
  email: string
  createdAt: string
}

export type Credentials = {
  email: string
  password: string
}

// ---- companies ----

export type Company = {
  id: string
  name: string
  website: string | null
  notes: string | null
  createdAt: string
}

/** The short version of a company that's embedded in each application. */
export type CompanySummary = Pick<Company, 'id' | 'name'>

export type CompanyCreate = {
  name: string
  website?: string | null
  notes?: string | null
}

export type CompanyUpdate = Partial<CompanyCreate>

// ---- applications ----

export type Application = {
  id: string
  company: CompanySummary
  roleTitle: string
  postingUrl: string | null
  status: ApplicationStatus
  salaryMin: number | null
  salaryMax: number | null
  currency: string
  location: string | null
  remoteType: RemoteType | null
  source: string | null
  appliedAt: string | null // "YYYY-MM-DD"
  createdAt: string
  updatedAt: string
}

type ApplicationFields = {
  roleTitle: string
  postingUrl?: string | null
  status?: ApplicationStatus
  salaryMin?: number | null
  salaryMax?: number | null
  currency?: string
  location?: string | null
  remoteType?: RemoteType | null
  source?: string | null
  appliedAt?: string | null
}

/** Exactly one of companyId (an existing company) or companyName (find-or-create). */
export type ApplicationCreate = ApplicationFields &
  ({ companyId: string; companyName?: never } | { companyName: string; companyId?: never })

/** PATCH: only the fields you include are changed. */
export type ApplicationUpdate = Partial<ApplicationFields> & { companyId?: string }

export type ApplicationSort =
  | 'createdAt'
  | '-createdAt'
  | 'updatedAt'
  | '-updatedAt'
  | 'appliedAt'
  | '-appliedAt'
  | 'roleTitle'
  | '-roleTitle'

export type ApplicationFilters = {
  status?: ApplicationStatus[]
  sort?: ApplicationSort
}
