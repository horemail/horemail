import { Route } from 'react-router-dom'
import { AdminLayout } from '@/layouts/AdminLayout'
import ActivityPage from '@/pages/admin/ActivityPage'
import AdminAddressesPage from '@/pages/admin/AddressesPage'
import AdminDashboard from '@/pages/admin/AdminDashboard'
import AdminSettingsPage from '@/pages/admin/AdminSettingsPage'
import EmailsPage from '@/pages/admin/EmailsPage'
import UsersPage from '@/pages/admin/UsersPage'
import NotFoundPage from '@/pages/NotFoundPage'

/** Tidak ada /admin/login: /admin langsung membuka dashboard. */
export const adminRoutes = (
  <Route path="/admin" element={<AdminLayout />}>
    <Route index element={<AdminDashboard />} />
    <Route path="users/:userId?" element={<UsersPage />} />
    <Route path="addresses" element={<AdminAddressesPage />} />
    <Route path="emails" element={<EmailsPage />} />
    <Route path="activity" element={<ActivityPage />} />
    <Route path="settings" element={<AdminSettingsPage />} />
    <Route path="*" element={<NotFoundPage home="/admin" />} />
  </Route>
)
