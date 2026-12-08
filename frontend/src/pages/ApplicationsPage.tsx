import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'

import {
  applicationStatuses,
  remoteTypeLabels,
  statusLabels,
  type Application,
  type ApplicationSort,
  type ApplicationStatus,
} from '../api/types.ts'
import StatusBadge from '../components/StatusBadge.tsx'
import Alert from '../components/ui/Alert.tsx'
import Button from '../components/ui/Button.tsx'
import ButtonLink from '../components/ui/ButtonLink.tsx'
import ConfirmDialog from '../components/ui/ConfirmDialog.tsx'
import SelectField from '../components/ui/SelectField.tsx'
import Spinner from '../components/ui/Spinner.tsx'
import { useApplications, useDeleteApplication } from '../hooks/useApplications.ts'
import { errorMessage } from '../lib/errors.ts'
import { formatDate } from '../lib/format.ts'
import { homePath, type RedirectState } from '../lib/navigation.ts'

const sortOptions: { value: ApplicationSort; label: string }[] = [
  { value: '-createdAt', label: 'Newest added' },
  { value: 'createdAt', label: 'Oldest added' },
  { value: '-appliedAt', label: 'Applied (newest)' },
  { value: 'appliedAt', label: 'Applied (oldest)' },
  { value: '-updatedAt', label: 'Recently updated' },
  { value: 'roleTitle', label: 'Role (A–Z)' },
]
const defaultSort: ApplicationSort = '-createdAt'

export default function ApplicationsPage() {
  // The filter and sort live in the URL (?status=applied&sort=-appliedAt), so they
  // survive a refresh and can be bookmarked or shared.
  const [searchParams, setSearchParams] = useSearchParams()
  const status = parseStatus(searchParams.get('status'))
  const sort = parseSort(searchParams.get('sort'))

  const applications = useApplications({ status: status ? [status] : undefined, sort })
  const deleteApplication = useDeleteApplication()
  const [pendingDelete, setPendingDelete] = useState<Application | null>(null)

  function updateSearchParam(key: string, value: string, defaultValue: string) {
    const next = new URLSearchParams(searchParams)
    if (value === defaultValue) next.delete(key)
    else next.set(key, value)
    setSearchParams(next, { replace: true })
  }

  function confirmDelete() {
    if (!pendingDelete) return
    deleteApplication.mutate(pendingDelete.id, { onSuccess: () => setPendingDelete(null) })
  }

  const hasNoApplicationsAtAll = applications.data?.length === 0 && !status

  // Handed to the form's links so that saving or cancelling returns to this exact view
  const queryString = searchParams.toString()
  const returnState: RedirectState = { from: queryString ? `${homePath}?${queryString}` : homePath }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Applications</h1>
          {applications.data && !hasNoApplicationsAtAll && (
            <p className="mt-1 text-sm text-slate-600">
              {applications.data.length}{' '}
              {applications.data.length === 1 ? 'application' : 'applications'}
              {status && ` with status "${statusLabels[status]}"`}
            </p>
          )}
        </div>
        <ButtonLink to="/applications/new" state={returnState}>
          Add application
        </ButtonLink>
      </div>

      {!hasNoApplicationsAtAll && (
        <div className="mt-6 flex flex-wrap gap-4">
          <SelectField
            label="Status"
            value={status ?? ''}
            onChange={(event) => updateSearchParam('status', event.target.value, '')}
            className="w-full sm:w-48"
          >
            <option value="">All statuses</option>
            {applicationStatuses.map((value) => (
              <option key={value} value={value}>
                {statusLabels[value]}
              </option>
            ))}
          </SelectField>
          <SelectField
            label="Sort by"
            value={sort}
            onChange={(event) => updateSearchParam('sort', event.target.value, defaultSort)}
            className="w-full sm:w-48"
          >
            {sortOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </SelectField>
        </div>
      )}

      <div className="mt-6">
        {applications.isPending && (
          <div className="flex items-center gap-3 py-12 text-slate-500">
            <Spinner className="size-5" /> Loading applications…
          </div>
        )}

        {applications.isError && (
          <div className="space-y-3">
            <Alert>Couldn't load your applications: {errorMessage(applications.error)}</Alert>
            <Button variant="secondary" onClick={() => void applications.refetch()}>
              Try again
            </Button>
          </div>
        )}

        {hasNoApplicationsAtAll && <EmptyState />}

        {applications.data?.length === 0 && status && (
          <div className="rounded-lg border border-dashed border-slate-300 bg-white p-8 text-center text-slate-600">
            No applications with status "{statusLabels[status]}".{' '}
            <button
              type="button"
              onClick={() => updateSearchParam('status', '', '')}
              className="font-medium text-indigo-700"
            >
              Show all
            </button>
          </div>
        )}

        {applications.data && applications.data.length > 0 && (
          <ApplicationsTable
            applications={applications.data}
            onDelete={setPendingDelete}
            linkState={returnState}
          />
        )}
      </div>

      <ConfirmDialog
        open={pendingDelete !== null}
        title="Delete application?"
        confirmLabel="Delete"
        onConfirm={confirmDelete}
        onCancel={() => {
          setPendingDelete(null)
          deleteApplication.reset()
        }}
        isLoading={deleteApplication.isPending}
        error={deleteApplication.isError ? errorMessage(deleteApplication.error) : null}
      >
        {pendingDelete && (
          <>
            This permanently deletes <strong>{pendingDelete.roleTitle}</strong> at{' '}
            <strong>{pendingDelete.company.name}</strong>. This can't be undone.
          </>
        )}
      </ConfirmDialog>
    </div>
  )
}

function ApplicationsTable({
  applications,
  onDelete,
  linkState,
}: {
  applications: Application[]
  onDelete: (application: Application) => void
  linkState: RedirectState
}) {
  return (
    // On narrow screens the table scrolls sideways inside this box, not the whole page.
    // `relative` matters: without it the hidden "Actions" label (absolutely positioned)
    // escapes the scroll box and makes the entire page scroll sideways.
    <div className="relative overflow-x-auto rounded-lg border border-slate-200 bg-white shadow-sm">
      <table className="min-w-full divide-y divide-slate-200 text-sm">
        <thead className="bg-slate-50 text-left text-xs font-semibold tracking-wide text-slate-600 uppercase">
          <tr>
            <th scope="col" className="px-4 py-3">
              Company
            </th>
            <th scope="col" className="px-4 py-3">
              Role
            </th>
            <th scope="col" className="px-4 py-3">
              Status
            </th>
            <th scope="col" className="px-4 py-3 whitespace-nowrap">
              Applied
            </th>
            <th scope="col" className="px-4 py-3 text-right">
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {applications.map((application) => (
            <tr key={application.id} className="hover:bg-slate-50">
              <td className="px-4 py-3 font-medium whitespace-nowrap">
                {application.company.name}
              </td>
              <td className="px-4 py-3">
                <Link
                  to={`/applications/${application.id}/edit`}
                  state={linkState}
                  className="text-slate-900 hover:text-indigo-700"
                >
                  {application.roleTitle}
                </Link>
                {(application.location || application.remoteType) && (
                  <p className="text-xs text-slate-500">
                    {[
                      application.location,
                      application.remoteType && remoteTypeLabels[application.remoteType],
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                )}
              </td>
              <td className="px-4 py-3">
                <StatusBadge status={application.status} />
              </td>
              <td className="px-4 py-3 whitespace-nowrap text-slate-600">
                {formatDate(application.appliedAt)}
              </td>
              <td className="px-4 py-3 text-right whitespace-nowrap">
                <Link
                  to={`/applications/${application.id}/edit`}
                  state={linkState}
                  className="font-medium text-indigo-700 hover:text-indigo-500"
                  aria-label={`Edit ${application.roleTitle} at ${application.company.name}`}
                >
                  Edit
                </Link>
                <button
                  type="button"
                  onClick={() => onDelete(application)}
                  className="ml-4 font-medium text-red-600 hover:text-red-500"
                  aria-label={`Delete ${application.roleTitle} at ${application.company.name}`}
                >
                  Delete
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function EmptyState() {
  return (
    <div className="rounded-lg border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
      <h2 className="text-lg font-semibold">No applications yet</h2>
      <p className="mt-1 text-slate-600">Add your first one to start tracking your job search.</p>
      <ButtonLink to="/applications/new" className="mt-6">
        Add your first application
      </ButtonLink>
    </div>
  )
}

function parseStatus(value: string | null): ApplicationStatus | null {
  return applicationStatuses.includes(value as ApplicationStatus)
    ? (value as ApplicationStatus)
    : null
}

function parseSort(value: string | null): ApplicationSort {
  return sortOptions.some((option) => option.value === value)
    ? (value as ApplicationSort)
    : defaultSort
}
