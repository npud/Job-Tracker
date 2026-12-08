import type { ReactNode } from 'react'

/** A red box for errors that aren't tied to one field, e.g. "Invalid email or password". */
export default function Alert({ children }: { children: ReactNode }) {
  return (
    <div
      role="alert"
      className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700"
    >
      {children}
    </div>
  )
}
