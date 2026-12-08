import Button from './ui/Button.tsx'
import Spinner from './ui/Spinner.tsx'

export function LoadingScreen() {
  return (
    <div className="flex min-h-screen items-center justify-center gap-3 text-slate-500">
      <Spinner className="size-5" />
      Loading…
    </div>
  )
}

export function ErrorScreen({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 p-4 text-center">
      <p role="alert" className="text-slate-700">
        {message}
      </p>
      <Button onClick={onRetry}>Try again</Button>
    </div>
  )
}
