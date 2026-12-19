import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Inbox, TriangleAlert } from 'lucide-react'
import { Button } from './Button'

/** État vide illustré (motif pagne discret en fond, illustration animée possible). */
export function EmptyState({ title, message, action, illustration }: { title: string; message?: string; action?: ReactNode; illustration?: ReactNode }) {
  return (
    <div className="pagne-bg-dark flex flex-col items-center rounded-2xl border border-dashed border-sable-200 bg-white/60 px-6 py-12 text-center">
      {illustration ?? (
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-sable-100 text-encre-400">
          <Inbox className="h-7 w-7" />
        </div>
      )}
      <h3 className="mt-4 font-display text-lg font-bold text-encre-900">{title}</h3>
      {message && <p className="mt-1 max-w-xs text-sm text-encre-600">{message}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

/** État erreur avec réessayer (+ retour possible). */
export function ErrorState({ message, onRetry, backTo }: { message?: string; onRetry?: () => void; backTo?: string }) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-argile-500/30 bg-argile-50 px-6 py-10 text-center">
      <TriangleAlert className="h-8 w-8 text-argile-500" />
      <h3 className="mt-3 font-display text-lg font-bold text-encre-900">Oups, un problème</h3>
      <p className="mt-1 max-w-xs text-sm text-encre-600">{message ?? 'Impossible de charger ces données.'}</p>
      <div className="mt-4 flex gap-2">
        {onRetry && (
          <Button variant="outline" size="sm" onClick={onRetry}>
            Réessayer
          </Button>
        )}
        {backTo && (
          <Link
            to={backTo}
            className="inline-flex items-center justify-center rounded-xl px-3 py-1.5 text-sm font-bold text-nuit-900 transition-colors hover:bg-sable-100"
          >
            Retour
          </Link>
        )}
      </div>
    </div>
  )
}

/** Skeleton de chargement générique. */
export function Skeleton({ className = '' }: { className?: string }) {
  return <div className={`animate-pulse rounded-2xl bg-sable-100 ${className}`} aria-hidden="true" />
}

export function ListSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="space-y-3" aria-label="Chargement">
      {Array.from({ length: rows }).map((_, i) => (
        <Skeleton key={i} className="h-24 w-full" />
      ))}
    </div>
  )
}
