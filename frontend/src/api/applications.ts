import { apiFetch } from './client.ts'
import type {
  Application,
  ApplicationCreate,
  ApplicationFilters,
  ApplicationUpdate,
} from './types.ts'

export function listApplications(filters: ApplicationFilters = {}): Promise<Application[]> {
  return apiFetch<Application[]>('/applications', {
    query: { status: filters.status, sort: filters.sort },
  })
}

export function getApplication(applicationId: string): Promise<Application> {
  return apiFetch<Application>(`/applications/${applicationId}`)
}

export function createApplication(data: ApplicationCreate): Promise<Application> {
  return apiFetch<Application>('/applications', { method: 'POST', body: data })
}

export function updateApplication(
  applicationId: string,
  data: ApplicationUpdate,
): Promise<Application> {
  return apiFetch<Application>(`/applications/${applicationId}`, { method: 'PATCH', body: data })
}

export function deleteApplication(applicationId: string): Promise<void> {
  return apiFetch<void>(`/applications/${applicationId}`, { method: 'DELETE' })
}
