import type { ReactNode } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useIsRestoring } from '@tanstack/react-query'
import { useAuth } from '@/lib/auth'
import { Spinner } from '@/components/Spinner'
import type { Role } from '@/api/types'

/** Spinner centré plein écran. */
export function PageLoader() {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-sable-50">
      <Spinner />
    </div>
  )
}

/** Exige une session authentifiée. Attend la restauration du cache hors ligne. */
export function RequireAuth() {
  const { isAuthenticated, isLoading } = useAuth()
  const isRestoring = useIsRestoring()
  const location = useLocation()
  if (isLoading || isRestoring) return <PageLoader />
  if (!isAuthenticated) return <Navigate to="/connexion" state={{ from: location.pathname }} replace />
  return <Outlet />
}

/** Exige un rôle (ou liste de rôles). Le serveur reste l'autorité finale. */
export function RequireRole({ roles }: { roles: Role[] }) {
  const { user, isAuthenticated, isLoading } = useAuth()
  const isRestoring = useIsRestoring()
  if (isLoading || isRestoring) return <PageLoader />
  if (!isAuthenticated) return <Navigate to="/connexion" replace />
  if (!user || !roles.includes(user.role)) return <Navigate to="/app" replace />
  return <Outlet />
}

/** Redirige les pages invité si déjà connecté. */
export function GuestOnly({ children }: { children: ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth()
  const isRestoring = useIsRestoring()
  if (isLoading || isRestoring) return <PageLoader />
  if (isAuthenticated) return <Navigate to="/app" replace />
  return <>{children}</>
}
