import type { FieldErrors } from '../api/client.ts'
import type { Application, ApplicationStatus, RemoteType } from '../api/types.ts'

// Everything the application form needs that isn't about drawing it: the shape of its
// values, how to fill it from an existing application, how to check it, and how to turn
// it into what the API expects.

/** Value of the company <select> option that means "type a new company name". */
export const newCompanyOption = '__new__'

/** Form inputs always hold strings; they're converted to numbers/nulls on submit. */
export type ApplicationFormValues = {
  companyChoice: string // an existing company's id, newCompanyOption, or '' (nothing picked)
  newCompanyName: string
  roleTitle: string
  status: ApplicationStatus
  postingUrl: string
  location: string
  remoteType: RemoteType | ''
  source: string
  appliedAt: string // "YYYY-MM-DD" from <input type="date">, or ''
  salaryMin: string
  salaryMax: string
  currency: string
}

export const emptyFormValues: ApplicationFormValues = {
  companyChoice: '',
  newCompanyName: '',
  roleTitle: '',
  status: 'wishlist',
  postingUrl: '',
  location: '',
  remoteType: '',
  source: '',
  appliedAt: '',
  salaryMin: '',
  salaryMax: '',
  currency: 'USD',
}

export function formValuesFrom(application: Application): ApplicationFormValues {
  return {
    companyChoice: application.company.id,
    newCompanyName: '',
    roleTitle: application.roleTitle,
    status: application.status,
    postingUrl: application.postingUrl ?? '',
    location: application.location ?? '',
    remoteType: application.remoteType ?? '',
    source: application.source ?? '',
    appliedAt: application.appliedAt ?? '',
    salaryMin: application.salaryMin?.toString() ?? '',
    salaryMax: application.salaryMax?.toString() ?? '',
    currency: application.currency,
  }
}

const wholeNumber = /^\d+$/
const currencyCode = /^[A-Za-z]{3}$/

export function validateApplicationForm(
  values: ApplicationFormValues,
  isNewCompany: boolean,
): FieldErrors {
  const errors: FieldErrors = {}

  if (isNewCompany) {
    if (!values.newCompanyName.trim()) {
      errors.newCompanyName = 'Enter the company name'
    } else if (values.newCompanyName.trim().length > 200) {
      errors.newCompanyName = 'Company name must be at most 200 characters'
    }
  } else if (!values.companyChoice) {
    errors.companyChoice = 'Choose a company'
  }

  if (!values.roleTitle.trim()) {
    errors.roleTitle = 'Enter the role title'
  } else if (values.roleTitle.trim().length > 200) {
    errors.roleTitle = 'Role title must be at most 200 characters'
  }

  const postingUrl = values.postingUrl.trim()
  if (postingUrl && !/^https?:\/\/\S+$/i.test(postingUrl)) {
    errors.postingUrl = 'Enter a full link starting with http:// or https://'
  }

  for (const field of ['salaryMin', 'salaryMax'] as const) {
    const value = values[field].trim()
    if (value && !wholeNumber.test(value)) {
      errors[field] = 'Enter a whole number with no symbols, e.g. 85000'
    }
  }
  if (!errors.salaryMin && !errors.salaryMax && values.salaryMin && values.salaryMax) {
    if (Number(values.salaryMin) > Number(values.salaryMax)) {
      errors.salaryMax = 'Maximum must be at least the minimum'
    }
  }

  if (!currencyCode.test(values.currency.trim())) {
    errors.currency = 'Use a 3-letter code like USD or EUR'
  }

  return errors
}

const blankToNull = (value: string): string | null => value.trim() || null
const numberOrNull = (value: string): number | null => (value.trim() ? Number(value) : null)

/** The non-company fields, converted to what the API expects (blank → null). */
export function toApplicationFields(values: ApplicationFormValues) {
  return {
    roleTitle: values.roleTitle.trim(),
    status: values.status,
    postingUrl: blankToNull(values.postingUrl),
    location: blankToNull(values.location),
    remoteType: values.remoteType || null,
    source: blankToNull(values.source),
    appliedAt: values.appliedAt || null,
    salaryMin: numberOrNull(values.salaryMin),
    salaryMax: numberOrNull(values.salaryMax),
    currency: values.currency.trim().toUpperCase(),
  }
}

/** The API's field names → this form's field names, for showing server errors. */
export function toFormFieldErrors(apiErrors: FieldErrors): FieldErrors {
  const { companyName, companyId, ...rest } = apiErrors
  return {
    ...rest,
    ...(companyName && { newCompanyName: companyName }),
    ...(companyId && { companyChoice: companyId }),
  }
}
