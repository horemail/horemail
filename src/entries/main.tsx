import { BrowserRouter, Routes } from 'react-router-dom'
import { mountApp } from '@/layouts/AppLayout'
import { userRoutes } from '@/routes/userRoutes'

mountApp(
  <BrowserRouter>
    <Routes>{userRoutes}</Routes>
  </BrowserRouter>,
)
