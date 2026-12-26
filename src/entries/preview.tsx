/** Build pratinjau satu-file: kedua area digabung dengan HashRouter. Bukan untuk produksi. */
import { HashRouter, Routes } from 'react-router-dom'
import { PreviewContext } from '@/contexts/PreviewContext'
import { mountApp } from '@/layouts/AppLayout'
import { adminRoutes } from '@/routes/adminRoutes'
import { userRoutes } from '@/routes/userRoutes'

mountApp(
  <PreviewContext.Provider value>
    <HashRouter>
      <Routes>
        {userRoutes}
        {adminRoutes}
      </Routes>
    </HashRouter>
  </PreviewContext.Provider>,
)
