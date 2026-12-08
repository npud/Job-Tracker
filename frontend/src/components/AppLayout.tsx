import { Link, Outlet } from 'react-router'

import { useAuth, useLogout } from '../hooks/useAuth.ts'
import { homePath } from '../lib/navigation.ts'
import Button from './ui/Button.tsx'

/** The header and page frame shared by every logged-in page. */
export default function AppLayout() {
  const { user } = useAuth()
  const logout = useLogout()

  return (
    <div className="min-h-screen">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3">
          <Link to={homePath} className="text-lg font-semibold text-indigo-700">
            Tracker
          </Link>
          <div className="flex min-w-0 items-center gap-3">
            {/* Hidden on phones, where there isn't room next to the button */}
            <span className="hidden truncate text-sm text-slate-600 sm:inline">{user?.email}</span>
            <Button
              className="whitespace-nowrap"
              variant="secondary"
              onClick={() => logout.mutate()}
              isLoading={logout.isPending}
            >
              Log out
            </Button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-8">
        <Outlet />
      </main>
    </div>
  )
}
