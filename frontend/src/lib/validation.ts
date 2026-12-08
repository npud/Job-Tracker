import type { FieldErrors } from '../api/client.ts'

// Checked in the browser before sending, so people get instant feedback. The backend
// checks everything again, since browser checks can always be bypassed.

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
export const minPasswordLength = 8
const maxPasswordLength = 128

export function hasErrors(errors: FieldErrors): boolean {
  return Object.keys(errors).length > 0
}

function checkEmail(email: string, errors: FieldErrors): void {
  if (!email.trim()) {
    errors.email = 'Email is required'
  } else if (!emailPattern.test(email.trim())) {
    errors.email = 'Enter a valid email address'
  }
}

export function validateLoginForm(values: { email: string; password: string }): FieldErrors {
  const errors: FieldErrors = {}
  checkEmail(values.email, errors)
  if (!values.password) {
    errors.password = 'Password is required'
  }
  return errors
}

export function validateRegisterForm(values: {
  email: string
  password: string
  confirmPassword: string
}): FieldErrors {
  const errors: FieldErrors = {}
  checkEmail(values.email, errors)
  if (values.password.length < minPasswordLength) {
    errors.password = `Password must be at least ${minPasswordLength} characters`
  } else if (values.password.length > maxPasswordLength) {
    errors.password = `Password must be at most ${maxPasswordLength} characters`
  }
  if (values.confirmPassword !== values.password) {
    errors.confirmPassword = 'Passwords do not match'
  }
  return errors
}
