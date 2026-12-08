import type { ApplicationFilters } from './types.ts'

// TanStack Query caches data under these keys. Keeping them in one place means that
// after a change (e.g. creating an application) the app can refresh exactly the right
// cached lists: invalidating ['applications'] refreshes every list and detail under it.
export const queryKeys = {
  currentUser: ['currentUser'] as const,
  companies: ['companies'] as const,
  applications: {
    all: ['applications'] as const,
    list: (filters: ApplicationFilters) => ['applications', 'list', filters] as const,
    detail: (applicationId: string) => ['applications', 'detail', applicationId] as const,
  },
}
