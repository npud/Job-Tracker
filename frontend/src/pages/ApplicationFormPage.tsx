import type { ReactNode } from 'react'
import { Link, useParams } from 'react-router'

import { ApiError } from '../api/client.ts'
import ApplicationForm from '../components/ApplicationForm.tsx'
import Alert from '../components/ui/Alert.tsx'
import Button from '../components/ui/Button.tsx'
import Spinner from '../components/ui/Spinner.tsx'
import { useApplication } from '../hooks/useApplications.ts'
import { useReturnPath } from '../hooks/useReturnPath.ts'
import { emptyFormValues, formValuesFrom } from '../lib/applicationForm.ts'
import { errorMessage } from '../lib/errors.ts'

/** /applications/new and /applications/:applicationId/edit share this page. */
export default function ApplicationFormPage() {
  const { applicationId } = useParams()

  if (!applicationId) {
    return (
      <FormPageFrame title="Add application">
        <ApplicationForm mode="create" initialValues={emptyFormValues} />
      </FormPageFrame>
    )
  }
  return <EditApplication applicationId={applicationId} />
}

function EditApplication({ applicationId }: { applicationId: string }) {
  const application = useApplication(applicationId)

  if (application.isPending) {
    return (
      <FormPageFrame title="Edit application">
        <div className="flex items-center gap-3 text-slate-500">
          <Spinner className="size-5" /> Loading…
        </div>
      </FormPageFrame>
    )
  }

  if (application.isError) {
    const notFound = application.error instanceof ApiError && application.error.status === 404
    return (
      <FormPageFrame title="Edit application">
        <div className="space-y-3">
          <Alert>
            {notFound
              ? "This application doesn't exist, or it was deleted."
              : `Couldn't load this application: ${errorMessage(application.error)}`}
          </Alert>
          {!notFound && (
            <Button variant="secondary" onClick={() => void application.refetch()}>
              Try again
            </Button>
          )}
        </div>
      </FormPageFrame>
    )
  }

  return (
    <FormPageFrame title="Edit application">
      {/* key: start the form fresh if you move from one application's edit page to another */}
      <ApplicationForm
        key={application.data.id}
        mode="edit"
        applicationId={application.data.id}
        initialValues={formValuesFrom(application.data)}
      />
    </FormPageFrame>
  )
}

function FormPageFrame({ title, children }: { title: string; children: ReactNode }) {
  const returnPath = useReturnPath()
  return (
    <div className="mx-auto max-w-2xl">
      <Link to={returnPath} className="text-sm font-medium text-indigo-700 hover:text-indigo-500">
        ← Back to applications
      </Link>
      <h1 className="mt-2 text-2xl font-semibold">{title}</h1>
      <div className="mt-6 rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
        {children}
      </div>
    </div>
  )
}
