import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

import './index.css'
import App from './App.tsx'
import { AppErrorBoundary } from '@/components/AppErrorBoundary'
import { ThemeProvider } from '@/components/theme-provider.tsx'
import { TooltipProvider } from '@/components/ui/tooltip'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ThemeProvider defaultTheme="light">
      <AppErrorBoundary>
        <TooltipProvider delayDuration={250}>
          <App />
        </TooltipProvider>
      </AppErrorBoundary>
    </ThemeProvider>
  </StrictMode>,
)


if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`, { scope: import.meta.env.BASE_URL }).catch(() => undefined)
  })
}
