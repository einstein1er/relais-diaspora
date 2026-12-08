import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Providers } from '@/app/providers'
import { AppRouter } from '@/app/router'
import { UpdatePrompt } from '@/components/UpdatePrompt'
import { enforceSessionTTL } from '@/lib/session'
import '@/index.css'

// Session de 1 h : un token trop vieux est purgé avant tout rendu.
enforceSessionTTL()

// Permet au bouton « Installer l'app » d'appeler le prompt natif.
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault()
  ;(window as unknown as { deferredPrompt?: Event }).deferredPrompt = e
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Providers>
      <UpdatePrompt />
      <AppRouter />
    </Providers>
  </StrictMode>,
)
