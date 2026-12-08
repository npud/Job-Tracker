import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { createCompany, listCompanies } from '../api/companies.ts'
import { queryKeys } from '../api/queryKeys.ts'

export function useCompanies() {
  return useQuery({ queryKey: queryKeys.companies, queryFn: listCompanies })
}

export function useCreateCompany() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: createCompany,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.companies }),
  })
}
