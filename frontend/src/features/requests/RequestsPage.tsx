import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { apiService, type RequestType } from '@/api'
import { useAuth } from '@/lib/auth'
import { Card } from '@/components/Card'
import { Button } from '@/components/Button'
import { ListSkeleton, EmptyState, ErrorState } from '@/components/States'
import { RequestBadge } from '@/components/StatusBadge'
import { formatXof, timeAgo } from '@/lib/format'
import { ShoppingCart, Wrench, Home as HomeIcon, Building2, Plus } from 'lucide-react'
import { useState } from 'react'

const typeIcon: Record<RequestType, typeof ShoppingCart> = {
  course: ShoppingCart, service: Wrench, house: HomeIcon, construction: Building2,
}
const typeLabel: Record<RequestType, string> = {
  course: 'Course', service: 'Service', house: 'Maison vide', construction: 'Construction',
}

export default function RequestsPage() {
  const { user } = useAuth()
  const [filter, setFilter] = useState<RequestType | 'all'>('all')
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['requests'],
    queryFn: () => apiService.listRequests(),
  })

  const mine = (data ?? []).filter((r) => r.client?.id === user?.id)
  const filtered = filter === 'all' ? mine : mine.filter((r) => r.type === filter)

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-encre-900">Mes demandes</h1>
          <p className="text-sm text-encre-600">{mine.length} demande(s) publiée(s)</p>
        </div>
        <Button size="sm" icon={<Plus className="h-4 w-4" />} onClick={() => location.assign('/app/demandes/nouvelle')}>
          Nouvelle
        </Button>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label="Filtrer par type">
        {(['all', 'course', 'service', 'house', 'construction'] as const).map((t) => (
          <button
            key={t}
            role="tab"
            aria-selected={filter === t}
            onClick={() => setFilter(t)}
            className={`min-h-11 shrink-0 rounded-full px-4 text-sm font-bold transition-colors ${
              filter === t ? 'bg-nuit-900 text-white' : 'bg-white text-encre-600 ring-1 ring-sable-200'
            }`}
          >
            {t === 'all' ? 'Toutes' : typeLabel[t]}
          </button>
        ))}
      </div>

      {isLoading ? (
        <ListSkeleton rows={4} />
      ) : isError ? (
        <ErrorState onRetry={() => refetch()} />
      ) : filtered.length === 0 ? (
        <EmptyState
          title="Aucune demande"
          message="Publiez votre première demande en moins de 3 minutes."
          action={<Button size="sm" onClick={() => location.assign('/app/demandes/nouvelle')}>Publier</Button>}
        />
      ) : (
        <ul className="space-y-3">
          {filtered.map((r) => {
            const Icon = typeIcon[r.type]
            return (
              <li key={r.id}>
                <Link to={`/app/demandes/${r.id}`}>
                  <Card className="flex items-center gap-4 p-4 transition-shadow hover:shadow-douce">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-nuit-50 text-nuit-900">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-bold text-encre-900">{r.title}</p>
                      <p className="mt-0.5 text-xs text-encre-400">
                        {r.location_text ?? 'Lieu à préciser'} · {r.offers_count ?? 0} offre(s) · {timeAgo(r.created_at ?? '')}
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1">
                      <RequestBadge state={r.state} />
                      {r.budget_cap_xof && <span className="text-xs font-bold text-encre-600">{formatXof(r.budget_cap_xof)}</span>}
                    </div>
                  </Card>
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
