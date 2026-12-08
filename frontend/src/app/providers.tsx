import { QueryClient } from '@tanstack/react-query'
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client'
import type { ReactNode } from 'react'
import { AuthProvider } from '@/lib/auth'
import { ToastProvider } from '@/components/Toast'
import { idbPersister, shouldPersistQuery } from '@/lib/persister'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: (count, err) => {
        const status = (err as { status?: number }).status
        if (status === 401 || status === 403 || status === 404 || status === 422) return false
        return count < 2
      },
    },
  },
})

export function Providers({ children }: { children: ReactNode }) {
  return (
    <PersistQueryClientProvider
      client={queryClient}
      persistOptions={{
        persister: idbPersister,
        maxAge: 1000 * 60 * 60 * 24,
        // Invalide tout cache persisté par une ancienne version de l'app
        // (ex. ancien bundle qui persistait « me » → session zombie).
        buster: 'relais-v4',
        // Paiements, messages et jetons d'appel JAMAIS persistés hors ligne.
        dehydrateOptions: { shouldDehydrateQuery: shouldPersistQuery },
      }}
    >
      <AuthProvider>
        <ToastProvider>{children}</ToastProvider>
      </AuthProvider>
    </PersistQueryClientProvider>
  )
}
