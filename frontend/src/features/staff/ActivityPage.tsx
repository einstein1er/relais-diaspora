import { useQuery } from '@tanstack/react-query'
import { apiService } from '@/api'
import { Card } from '@/components/Card'
import { ListSkeleton, ErrorState } from '@/components/States'
import { formatDate } from '@/lib/format'
import { ScrollText, UserPlus, FilePlus2, Handshake, CreditCard, BadgeCheck, Scale } from 'lucide-react'

const ACTIONS: Record<string, { label: string; icon: typeof ScrollText; color: string }> = {
  account_created: { label: 'Compte créé', icon: UserPlus, color: 'text-palme-600' },
  request_created: { label: 'Demande publiée', icon: FilePlus2, color: 'text-nuit-700' },
  mission_assigned: { label: 'Mission attribuée', icon: Handshake, color: 'text-argile-600' },
  payment_created: { label: 'Paiement initié', icon: CreditCard, color: 'text-palme-700' },
  provider_approved: { label: 'Intervenant validé', icon: BadgeCheck, color: 'text-palme-600' },
  dispute_resolved: { label: 'Litige résolu', icon: Scale, color: 'text-argile-600' },
  tariff_update: { label: 'Tarif modifié', icon: ScrollText, color: 'text-nuit-700' },
  commission_update: { label: 'Commission modifiée', icon: ScrollText, color: 'text-nuit-700' },
  subscription_renew: { label: 'Abonnement renouvelé', icon: ScrollText, color: 'text-nuit-700' },
}

/** Journal d'activité — actions sensibles de la plateforme (CDC §25). */
export default function ActivityPage() {
  const q = useQuery({ queryKey: ['activity'], queryFn: () => apiService.listActivity(), refetchInterval: 30_000 })

  if (q.isLoading) return <ListSkeleton rows={6} />
  if (q.isError) return <ErrorState onRetry={() => q.refetch()} />

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="font-display text-2xl font-bold text-encre-900">Journal d'activité</h1>
      <p className="mt-1 text-sm text-encre-600">Actions importantes enregistrées sur la plateforme.</p>
      <Card className="mt-5 divide-y divide-sable-100 p-0">
        {(q.data ?? []).length === 0 ? (
          <p className="p-6 text-center text-sm text-encre-400">Aucune action enregistrée pour le moment.</p>
        ) : (
          (q.data ?? []).map((e, i) => {
            const meta = ACTIONS[e.action] ?? { label: e.action, icon: ScrollText, color: 'text-encre-600' }
            const Icon = meta.icon
            return (
              <div key={i} className="flex items-center gap-3 px-5 py-3">
                <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-sable-100 ${meta.color}`}>
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold text-encre-900">{meta.label}</p>
                  <p className="truncate text-xs text-encre-500">{e.detail}</p>
                </div>
                <span className="shrink-0 text-xs text-encre-400">{formatDate(e.at)}</span>
              </div>
            )
          })
        )}
      </Card>
    </div>
  )
}
