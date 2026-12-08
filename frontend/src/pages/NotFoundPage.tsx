import { Link } from 'react-router'

import { homePath } from '../lib/navigation.ts'

export default function NotFoundPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3 p-4 text-center">
      <h1 className="text-2xl font-semibold">Page not found</h1>
      <p className="text-slate-600">There's nothing at this address.</p>
      <Link to={homePath} className="font-medium text-indigo-700">
        Go to your applications
      </Link>
    </div>
  )
}
