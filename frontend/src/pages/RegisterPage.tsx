import { useState, type FormEvent } from 'react'
import { Link, useLocation } from 'react-router'

import { ApiError, type FieldErrors } from '../api/client.ts'
import AuthCard from '../components/AuthCard.tsx'
import Alert from '../components/ui/Alert.tsx'
import Button from '../components/ui/Button.tsx'
import TextField from '../components/ui/TextField.tsx'
import { useRegister } from '../hooks/useAuth.ts'
import { errorMessage, fieldErrorsOf } from '../lib/errors.ts'
import { hasErrors, minPasswordLength, validateRegisterForm } from '../lib/validation.ts'

export default function RegisterPage() {
  const register = useRegister()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [errors, setErrors] = useState<FieldErrors>({})

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const validationErrors = validateRegisterForm({ email, password, confirmPassword })
    setErrors(validationErrors)
    if (hasErrors(validationErrors)) {
      return
    }
    // On success, GuestRoute notices the logged-in user and redirects
    register.mutate(
      { email: email.trim(), password },
      {
        onError: (error) => {
          // "Email already registered" (409) belongs next to the email field
          if (error instanceof ApiError && error.status === 409) {
            setErrors({ email: error.message })
          } else {
            setErrors(fieldErrorsOf(error))
          }
        },
      },
    )
  }

  const formError = register.isError && !hasErrors(errors) ? errorMessage(register.error) : null

  return (
    <AuthCard
      title="Create your account"
      footer={
        <>
          Already have an account?{' '}
          <Link to="/login" state={location.state} className="font-medium text-indigo-700">
            Log in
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
          autoComplete="new-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          error={errors.password}
          hint={`At least ${minPasswordLength} characters`}
        />
        <TextField
          label="Confirm password"
          type="password"
          autoComplete="new-password"
          value={confirmPassword}
          onChange={(event) => setConfirmPassword(event.target.value)}
          error={errors.confirmPassword}
        />
        <Button type="submit" isLoading={register.isPending} className="w-full">
          Create account
        </Button>
      </form>
    </AuthCard>
  )
}
