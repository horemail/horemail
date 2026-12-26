import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { mountApp } from '@/layouts/AppLayout'
import NotFoundPage from '@/pages/NotFoundPage'
import { adminRoutes } from '@/routes/adminRoutes'

mountApp(
  <BrowserRouter>
    <Routes>
      {adminRoutes}
      <Route path="*" element={<NotFoundPage home="/admin" />} />
    </Routes>
  </BrowserRouter>,
  'admin',
)
