import { Link, type LinkProps } from 'react-router'

const variantClasses = {
  primary: 'bg-indigo-600 text-white hover:bg-indigo-500 focus-visible:outline-indigo-600',
  secondary:
    'bg-white text-slate-700 ring-1 ring-inset ring-slate-300 hover:bg-slate-50 focus-visible:outline-indigo-600',
}

/** A link styled like a Button, for actions that go to another page (e.g. "Add application"). */
export default function ButtonLink({
  variant = 'primary',
  className = '',
  ...linkProps
}: LinkProps & { variant?: keyof typeof variantClasses }) {
  return (
    <Link
      className={`inline-flex items-center justify-center gap-2 rounded-md px-3 py-2 text-sm font-semibold shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 ${variantClasses[variant]} ${className}`}
      {...linkProps}
    />
  )
}
