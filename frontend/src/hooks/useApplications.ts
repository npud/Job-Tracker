import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import {
  createApplication,
  deleteApplication,
  getApplication,
  listApplications,
  updateApplication,
} from '../api/applications.ts'
import { queryKeys } from '../api/queryKeys.ts'
import type { ApplicationFilters, ApplicationUpdate } from '../api/types.ts'

export function useApplications(filters: ApplicationFilters) {
  return useQuery({
    queryKey: queryKeys.applications.list(filters),
    queryFn: () => listApplications(filters),
  })
}

export function useApplication(applicationId: string) {
  return useQuery({
    queryKey: queryKeys.applications.detail(applicationId),
    queryFn: () => getApplication(applicationId),
  })
}

// After any change, mark every cached applications list as out of date so it's refetched
// the next time it's shown. Companies are refreshed too, because creating an application
// with a new company name also creates that company.
function useRefreshAfterChange() {
  const queryClient = useQueryClient()
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.applications.all }),
      queryClient.invalidateQueries({ queryKey: queryKeys.companies }),
    ])
}

export function useCreateApplication() {
  const refresh = useRefreshAfterChange()
  return useMutation({ mutationFn: createApplication, onSuccess: refresh })
}

export function useUpdateApplication() {
  const refresh = useRefreshAfterChange()
  return useMutation({
    mutationFn: ({ applicationId, data }: { applicationId: string; data: ApplicationUpdate }) =>
      updateApplication(applicationId, data),
    onSuccess: refresh,
  })
}

export function useDeleteApplication() {
  const queryClient = useQueryClient()
  const refresh = useRefreshAfterChange()
  return useMutation({
    mutationFn: deleteApplication,
    onSuccess: (_result, applicationId) => {
      queryClient.removeQueries({ queryKey: queryKeys.applications.detail(applicationId) })
      return refresh()
    },
  })
}
