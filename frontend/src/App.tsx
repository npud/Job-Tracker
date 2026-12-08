import { Navigate, Route, Routes } from 'react-router'

import AppLayout from './components/AppLayout.tsx'
import GuestRoute from './components/GuestRoute.tsx'
import ProtectedRoute from './components/ProtectedRoute.tsx'
import { useSessionExpiryHandler } from './hooks/useSessionExpiryHandler.ts'
import { homePath } from './lib/navigation.ts'
import ApplicationFormPage from './pages/ApplicationFormPage.tsx'
import ApplicationsPage from './pages/ApplicationsPage.tsx'
import LoginPage from './pages/LoginPage.tsx'
import NotFoundPage from './pages/NotFoundPage.tsx'
import RegisterPage from './pages/RegisterPage.tsx'

export default function App() {
  useSessionExpiryHandler()

  return (
    <Routes>
      <Route index element={<Navigate to={homePath} replace />} />

      {/* Only for people who aren't logged in */}
      <Route element={<GuestRoute />}>
        <Route path="login" element={<LoginPage />} />
        <Route path="register" element={<RegisterPage />} />
      </Route>

      {/* Only for logged-in users, inside the shared header layout */}
      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route path="applications" element={<ApplicationsPage />} />
          <Route path="applications/new" element={<ApplicationFormPage />} />
          <Route path="applications/:applicationId/edit" element={<ApplicationFormPage />} />
        </Route>
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  )
}
