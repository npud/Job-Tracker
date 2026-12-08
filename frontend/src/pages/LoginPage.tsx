import { useState, type FormEvent } from 'react'
import { Link, useLocation } from 'react-router'

import type { FieldErrors } from '../api/client.ts'
import AuthCard from '../components/AuthCard.tsx'
import Alert from '../components/ui/Alert.tsx'
import Button from '../components/ui/Button.tsx'
import TextField from '../components/ui/TextField.tsx'
import { useLogin } from '../hooks/useAuth.ts'
import { errorMessage, fieldErrorsOf } from '../lib/errors.ts'
import { hasErrors, validateLoginForm } from '../lib/validation.ts'

export default function LoginPage() {
  const login = useLogin()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState<FieldErrors>({})

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const validationErrors = validateLoginForm({ email, password })
    setErrors(validationErrors)
    if (hasErrors(validationErrors)) {
      return
    }
    // On success, GuestRoute notices the logged-in user and redirects
    login.mutate(
      { email: email.trim(), password },
      { onError: (error) => setErrors(fieldErrorsOf(error)) },
    )
  }

  // e.g. "Invalid email or password": not about one field, so it goes above the form
  const formError = login.isError && !hasErrors(errors) ? errorMessage(login.error) : null

  return (
    <AuthCard
      title="Log in"
      footer={
        <>
          No account yet?{' '}
          {/* Pass the router state along so a redirect back still works after signing up */}
          <Link to="/register" state={location.state} className="font-medium text-indigo-700">
            Create one
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {formError && <Alert>{formError}</Alert>}
        <TextField
          label="Email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          error={errors.email}
          autoFocus
        />
        <TextField
          label="Password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          error={errors.password}
        />
        <Button type="submit" isLoading={login.isPending} className="w-full">
          Log in
        </Button>
      </form>
    </AuthCard>
  )
}
