import { statusLabels, type ApplicationStatus } from '../api/types.ts'

// Grey for "not started / finished without a result", blues and purple for "in progress",
// green for an offer and red for a rejection.
const statusColors: Record<ApplicationStatus, string> = {
  wishlist: 'bg-slate-100 text-slate-700 ring-slate-500/20',
  applied: 'bg-blue-50 text-blue-700 ring-blue-600/20',
  phone_screen: 'bg-sky-50 text-sky-700 ring-sky-600/20',
  interview: 'bg-violet-50 text-violet-700 ring-violet-600/20',
  offer: 'bg-green-50 text-green-700 ring-green-600/20',
  rejected: 'bg-red-50 text-red-700 ring-red-600/20',
  withdrawn: 'bg-zinc-100 text-zinc-600 ring-zinc-500/20',
}

export default function StatusBadge({ status }: { status: ApplicationStatus }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap ring-1 ring-inset ${statusColors[status]}`}
    >
      {statusLabels[status]}
    </span>
  )
}
