import { createContext, useContext, useEffect, useMemo, type ReactNode } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiService, tokenStore, ApiError, type LoginPayload, type RegisterPayload, type User } from '@/api'
import { touchSession } from '@/lib/session'

interface AuthState {
  user: User | null
  isLoading: boolean
  isAuthenticated: boolean
  login: (p: LoginPayload) => Promise<User>
  register: (p: RegisterPayload) => Promise<User>
  logout: () => Promise<void>
}

const AuthContext = createContext<AuthState | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient()
  const hasToken = Boolean(tokenStore.get())

  const meQuery = useQuery({
    queryKey: ['me'],
    queryFn: () => apiService.me(),
    enabled: hasToken,
    staleTime: 60_000,
    retry: 1,
  })

  // Session invalide (401 sur /me) → purge du token et retour guest.
  // Sinon l'UI resterait « connectée » sur du cache périmé et chaque
  // page afficherait « Impossible de charger ces données ».
  useEffect(() => {
    if (meQuery.error instanceof ApiError && meQuery.error.status === 401) {
      tokenStore.clear()
      qc.setQueryData(['me'], null)
    }
  }, [meQuery.error, qc])

  // Session expirée côté API (401 intercepté) → purge du cache et retour guest.
  useEffect(() => {
    const onExpired = () => qc.setQueryData(['me'], null)
    window.addEventListener('auth:expired', onExpired)
    return () => window.removeEventListener('auth:expired', onExpired)
  }, [qc])

  const loginMut = useMutation({
    mutationFn: (p: LoginPayload) => apiService.login(p),
    onSuccess: ({ user, token }) => {
      tokenStore.set(token)
      touchSession()
      qc.setQueryData(['me'], user)
    },
  })
  const registerMut = useMutation({
    mutationFn: (p: RegisterPayload) => apiService.register(p),
    onSuccess: ({ user, token }) => {
      tokenStore.set(token)
      touchSession()
      qc.setQueryData(['me'], user)
    },
  })
  const logoutMut = useMutation({
    mutationFn: () => apiService.logout(),
    onSettled: () => {
      tokenStore.clear()
      qc.clear()
      qc.setQueryData(['me'], null)
    },
  })

  const value = useMemo<AuthState>(
    () => ({
      user: meQuery.data ?? null,
      isLoading: hasToken && meQuery.isLoading,
      isAuthenticated: Boolean(meQuery.data),
      login: async (p) => (await loginMut.mutateAsync(p)).user,
      register: async (p) => (await registerMut.mutateAsync(p)).user,
      logout: () => logoutMut.mutateAsync().then(() => undefined),
    }),
    [meQuery.data, meQuery.isLoading, hasToken, loginMut, registerMut, logoutMut],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export const useAuth = () => {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth doit être utilisé dans <AuthProvider>')
  return ctx
}
