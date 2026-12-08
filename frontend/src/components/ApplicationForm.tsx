import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'

import type { FieldErrors } from '../api/client.ts'
import {
  applicationStatuses,
  remoteTypeLabels,
  remoteTypes,
  statusLabels,
  type ApplicationStatus,
  type RemoteType,
} from '../api/types.ts'
import { useCreateApplication, useUpdateApplication } from '../hooks/useApplications.ts'
import { useCompanies, useCreateCompany } from '../hooks/useCompanies.ts'
import { useReturnPath } from '../hooks/useReturnPath.ts'
import {
  newCompanyOption,
  toApplicationFields,
  toFormFieldErrors,
  validateApplicationForm,
  type ApplicationFormValues,
} from '../lib/applicationForm.ts'
import { errorMessage, fieldErrorsOf } from '../lib/errors.ts'
import { hasErrors } from '../lib/validation.ts'
import Alert from './ui/Alert.tsx'
import Button from './ui/Button.tsx'
import ButtonLink from './ui/ButtonLink.tsx'
import SelectField from './ui/SelectField.tsx'
import TextField from './ui/TextField.tsx'

type ApplicationFormProps =
  | { mode: 'create'; initialValues: ApplicationFormValues; applicationId?: undefined }
  | { mode: 'edit'; initialValues: ApplicationFormValues; applicationId: string }

export default function ApplicationForm({
  mode,
  initialValues,
  applicationId,
}: ApplicationFormProps) {
  const navigate = useNavigate()
  const returnPath = useReturnPath()
  const companies = useCompanies()
  const createApplication = useCreateApplication()
  const updateApplication = useUpdateApplication()
  const createCompany = useCreateCompany()

  const [values, setValues] = useState(initialValues)
  const [errors, setErrors] = useState<FieldErrors>({})
  const [formError, setFormError] = useState<string | null>(null)

  const companyList = companies.data ?? []
  // With no companies yet, skip the dropdown and go straight to typing a name
  const isNewCompany =
    values.companyChoice === newCompanyOption || (companies.isSuccess && companyList.length === 0)
  const isSaving =
    createApplication.isPending || updateApplication.isPending || createCompany.isPending

  function setValue<Field extends keyof ApplicationFormValues>(
    field: Field,
    value: ApplicationFormValues[Field],
  ) {
    setValues((current) => ({ ...current, [field]: value }))
  }

  /** In edit mode the API needs a company id, so a typed name is matched or created first. */
  async function companyIdForNewName(name: string): Promise<string> {
    const existing = companyList.find((company) => company.name === name)
    if (existing) return existing.id
    return (await createCompany.mutateAsync({ name })).id
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFormError(null)
    const validationErrors = validateApplicationForm(values, isNewCompany)
    setErrors(validationErrors)
    if (hasErrors(validationErrors)) {
      return
    }

    const fields = toApplicationFields(values)
    const newCompanyName = values.newCompanyName.trim()
    try {
      if (mode === 'create') {
        await createApplication.mutateAsync(
          isNewCompany
            ? { ...fields, companyName: newCompanyName }
            : { ...fields, companyId: values.companyChoice },
        )
      } else {
        const companyId = isNewCompany
          ? await companyIdForNewName(newCompanyName)
          : values.companyChoice
        await updateApplication.mutateAsync({ applicationId, data: { ...fields, companyId } })
      }
      navigate(returnPath)
    } catch (error) {
      const serverFieldErrors = toFormFieldErrors(fieldErrorsOf(error))
      setErrors(serverFieldErrors)
      // Errors that aren't about a single field (or a field this form doesn't show) go on top
      if (!hasErrors(serverFieldErrors)) {
        setFormError(errorMessage(error))
      }
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6">
      {formError && <Alert>{formError}</Alert>}

      <fieldset className="grid gap-4 sm:grid-cols-2">
        <legend className="sr-only">Company and role</legend>
        {companyList.length > 0 && (
          <SelectField
            label="Company"
            value={values.companyChoice}
            onChange={(event) => setValue('companyChoice', event.target.value)}
            error={errors.companyChoice}
          >
            <option value="" disabled>
              Choose a company…
            </option>
            {companyList.map((company) => (
              <option key={company.id} value={company.id}>
                {company.name}
              </option>
            ))}
            <option value={newCompanyOption}>+ Add a new company</option>
          </SelectField>
        )}
        {isNewCompany && (
          <TextField
            label={companyList.length > 0 ? 'New company name' : 'Company'}
            value={values.newCompanyName}
            onChange={(event) => setValue('newCompanyName', event.target.value)}
            error={errors.newCompanyName}
            placeholder="e.g. Acme Corp"
            autoFocus={values.companyChoice === newCompanyOption}
          />
        )}
        <TextField
          label="Role"
          value={values.roleTitle}
          onChange={(event) => setValue('roleTitle', event.target.value)}
          error={errors.roleTitle}
          placeholder="e.g. Backend Engineer"
          className="sm:col-span-2"
        />
      </fieldset>

      <fieldset className="grid gap-4 sm:grid-cols-2">
        <legend className="sr-only">Progress</legend>
        <SelectField
          label="Status"
          value={values.status}
          onChange={(event) => setValue('status', event.target.value as ApplicationStatus)}
          error={errors.status}
        >
          {applicationStatuses.map((status) => (
            <option key={status} value={status}>
              {statusLabels[status]}
            </option>
          ))}
        </SelectField>
        <TextField
          label="Date applied"
          type="date"
          value={values.appliedAt}
          onChange={(event) => setValue('appliedAt', event.target.value)}
          error={errors.appliedAt}
        />
        <TextField
          label="Job posting link"
          type="url"
          inputMode="url"
          value={values.postingUrl}
          onChange={(event) => setValue('postingUrl', event.target.value)}
          error={errors.postingUrl}
          placeholder="https://…"
          className="sm:col-span-2"
        />
        <TextField
          label="Source"
          value={values.source}
          onChange={(event) => setValue('source', event.target.value)}
          error={errors.source}
          placeholder="e.g. LinkedIn, referral"
          className="sm:col-span-2"
        />
      </fieldset>

      <fieldset className="grid gap-4 sm:grid-cols-2">
        <legend className="sr-only">Location</legend>
        <TextField
          label="Location"
          value={values.location}
          onChange={(event) => setValue('location', event.target.value)}
          error={errors.location}
          placeholder="e.g. Berlin"
        />
        <SelectField
          label="Work arrangement"
          value={values.remoteType}
          onChange={(event) => setValue('remoteType', event.target.value as RemoteType | '')}
          error={errors.remoteType}
        >
          <option value="">Not specified</option>
          {remoteTypes.map((remoteType) => (
            <option key={remoteType} value={remoteType}>
              {remoteTypeLabels[remoteType]}
            </option>
          ))}
        </SelectField>
      </fieldset>

      <fieldset className="grid gap-4 sm:grid-cols-3">
        <legend className="sr-only">Salary</legend>
        <TextField
          label="Salary from"
          inputMode="numeric"
          value={values.salaryMin}
          onChange={(event) => setValue('salaryMin', event.target.value)}
          error={errors.salaryMin}
          placeholder="e.g. 85000"
        />
        <TextField
          label="Salary to"
          inputMode="numeric"
          value={values.salaryMax}
          onChange={(event) => setValue('salaryMax', event.target.value)}
          error={errors.salaryMax}
          placeholder="e.g. 100000"
        />
        <TextField
          label="Currency"
          value={values.currency}
          onChange={(event) => setValue('currency', event.target.value.toUpperCase())}
          error={errors.currency}
          maxLength={3}
          autoCapitalize="characters"
        />
      </fieldset>

      <div className="flex justify-end gap-3 border-t border-slate-200 pt-6">
        <ButtonLink to={returnPath} variant="secondary">
          Cancel
        </ButtonLink>
        <Button type="submit" isLoading={isSaving}>
          {mode === 'create' ? 'Add application' : 'Save changes'}
        </Button>
      </div>
    </form>
  )
}
