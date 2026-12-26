import { StrictMode, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/plus-jakarta-sans/wght.css'
import '@fontsource-variable/bricolage-grotesque/wght.css'
import '@/styles/index.css'
import type { Area } from '@/backend/types'
import { DataGate } from '@/components/DataGate'
import { ErrorBoundary } from '@/components/ErrorBoundary'
import { ConfirmProvider } from '@/contexts/ConfirmProvider'
import { ThemeProvider } from '@/contexts/ThemeProvider'
import { ToastProvider } from '@/contexts/ToastProvider'

/** Kerangka bersama semua entry: tema, toast, data awal, dialog konfirmasi. */
export function mountApp(router: ReactNode, area: Area = 'user') {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <ErrorBoundary>
        <ThemeProvider>
          <ToastProvider>
            <DataGate area={area}>
              <ConfirmProvider>{router}</ConfirmProvider>
            </DataGate>
          </ToastProvider>
        </ThemeProvider>
      </ErrorBoundary>
    </StrictMode>,
  )
}
