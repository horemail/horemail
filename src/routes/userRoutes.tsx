import { Navigate, Route } from 'react-router-dom'
import { AuthLayout } from '@/layouts/AuthLayout'
import { UserLayout } from '@/layouts/UserLayout'
import ForgotPasswordPage from '@/pages/auth/ForgotPasswordPage'
import LoginPage from '@/pages/auth/LoginPage'
import RegisterPage from '@/pages/auth/RegisterPage'
import ResetPasswordPage from '@/pages/auth/ResetPasswordPage'
import AddressesPage from '@/pages/app/AddressesPage'
import DashboardPage from '@/pages/app/DashboardPage'
import MailPage from '@/pages/app/MailPage'
import NotificationsPage from '@/pages/app/NotificationsPage'
import SettingsPage from '@/pages/app/SettingsPage'
import NotFoundPage from '@/pages/NotFoundPage'
import type { MailView } from '@/types'

const VIEWS: MailView[] = ['inbox', 'starred', 'sent', 'drafts', 'archive', 'spam', 'trash']

export const userRoutes = (
  <>
    <Route path="/" element={<Navigate to="/app" replace />} />
    <Route element={<AuthLayout />}>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/reset-password" element={<ResetPasswordPage />} />
    </Route>
    <Route path="/app" element={<UserLayout />}>
      <Route index element={<DashboardPage />} />
      {VIEWS.map((v) => <Route key={v} path={`${v}/:emailId?`} element={<MailPage key={v} view={v} />} />)}
      <Route path="addresses" element={<AddressesPage />} />
      <Route path="notifications" element={<NotificationsPage />} />
      <Route path="settings" element={<SettingsPage />} />
      <Route path="*" element={<NotFoundPage home="/app" />} />
    </Route>
    <Route path="*" element={<NotFoundPage home="/app" />} />
  </>
)
