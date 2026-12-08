import { apiFetch } from './client.ts'
import type { Company, CompanyCreate, CompanyUpdate } from './types.ts'

export function listCompanies(): Promise<Company[]> {
  return apiFetch<Company[]>('/companies')
}

export function createCompany(data: CompanyCreate): Promise<Company> {
  return apiFetch<Company>('/companies', { method: 'POST', body: data })
}

export function updateCompany(companyId: string, data: CompanyUpdate): Promise<Company> {
  return apiFetch<Company>(`/companies/${companyId}`, { method: 'PATCH', body: data })
}

/** Fails with a 409 ApiError if the company still has applications. */
export function deleteCompany(companyId: string): Promise<void> {
  return apiFetch<void>(`/companies/${companyId}`, { method: 'DELETE' })
}
