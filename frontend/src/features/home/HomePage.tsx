import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { apiService } from '@/api'
import { useAuth } from '@/lib/auth'
import { Card } from '@/components/Card'
import { Avatar } from '@/components/Avatar'
import { Badge } from '@/components/Badge'
import { ListSkeleton, EmptyState, ErrorState } from '@/components/States'
import { RequestBadge } from '@/components/StatusBadge'
import { formatXof, timeAgo } from '@/lib/format'
import { DeliveryScene, JourneyScene, ParcelScene } from '@/components/Illustrations'
import { ShoppingCart, Wrench, Home as HomeIcon, Building2, Plus, ArrowRight, Search } from 'lucide-react'
import type { RequestType } from '@/api/types'

const shortcuts: { type: RequestType; label: string; icon: typeof ShoppingCart; desc: string }[] = [
  { type: 'course', label: 'Course', icon: ShoppingCart, desc: 'Achats & courses' },
  { type: 'service', label: 'Service', icon: Wrench, desc: 'Plomberie, électricité…' },
  { type: 'house', label: 'Maison vide', icon: HomeIcon, desc: 'Garde & suivi' },
  { type: 'construction', label: 'Construction', icon: Building2, desc: 'Suivi de chantier' },
]

export default function HomePage() {
  const { user } = useAuth()
  const isClient = user?.role === 'client'
  const missions = useQuery({ queryKey: ['missions'], queryFn: () => apiService.listMissions() })
  const requests = useQuery({
    queryKey: ['requests', 'mine'],
    queryFn: () => apiService.listRequests(),
    enabled: isClient, // la liste « mes demandes » ne concerne que le client
  })

  const activeMissions = (missions.data ?? []).filter((m) => !['confirmed', 'cancelled'].includes(m.state))
  const myRequests = (requests.data ?? []).filter((r) => r.client?.id === user?.id)

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <Card hero className="flex items-center gap-5 p-6">
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-soleil-300">Bonjour,</p>
          <h1 className="mt-1 font-display text-2xl font-bold sm:text-3xl">{user?.pseudo}</h1>
          <p className="mt-1 text-sm text-white/75">
            {isClient ? 'Vos missions, suivies et payées en confiance.' : 'Vos missions en cours et vos prochaines opportunités.'}
          </p>
          {isClient ? (
            <Link
              to="/app/demandes/nouvelle"
              className="mt-4 inline-flex min-h-12 items-center gap-2 rounded-2xl bg-soleil-500 px-5 font-bold text-nuit-950 transition-colors hover:bg-soleil-400"
            >
              <Plus className="h-5 w-5" aria-hidden="true" /> Nouvelle demande
            </Link>
          ) : user?.role === 'provider' ? (
            <Link
              to="/app/intervenant/demandes"
              className="mt-4 inline-flex min-h-12 items-center gap-2 rounded-2xl bg-soleil-500 px-5 font-bold text-nuit-950 transition-colors hover:bg-soleil-400"
            >
              <Search className="h-5 w-5" aria-hidden="true" /> Voir les demandes à pourvoir
            </Link>
          ) : null}
        </div>
        <div className="hidden w-36 shrink-0 sm:block lg:w-44" aria-hidden="true">
          <DeliveryScene />
        </div>
      </Card>

      {/* Raccourcis 4 types — client uniquement */}
      {isClient && (
        <section aria-labelledby="types-title">
          <h2 id="types-title" className="mb-3 font-display text-lg font-bold text-encre-900">Que puis-je confier ?</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {shortcuts.map((s) => (
              <Link
                key={s.type}
                to={`/app/demandes/nouvelle?type=${s.type}`}
                className="flex flex-col items-center gap-2 rounded-2xl border border-sable-200 bg-white p-4 text-center shadow-carte transition-all hover:border-nuit-900/30 hover:shadow-douce"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-nuit-50 text-nuit-900">
                  <s.icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="text-sm font-bold text-encre-900">{s.label}</span>
                <span className="text-[11px] leading-tight text-encre-400">{s.desc}</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Missions en cours */}
      <section aria-labelledby="missions-title">
        <div className="mb-3 flex items-center justify-between">
          <h2 id="missions-title" className="font-display text-lg font-bold text-encre-900">Missions en cours</h2>
          <Link to="/app/missions" className="flex items-center gap-1 text-sm font-bold text-nuit-900">
            Tout voir <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
        {missions.isLoading ? (
          <ListSkeleton rows={2} />
        ) : missions.isError ? (
          <ErrorState onRetry={() => missions.refetch()} />
        ) : activeMissions.length === 0 ? (
          <EmptyState
            title="Aucune mission en cours"
            message="Publiez une demande et un intervenant vous répondra."
            illustration={<div className="w-44"><JourneyScene /></div>}
          />
        ) : (
          <ul className="space-y-3">
            {activeMissions.slice(0, 3).map((m) => (
              <li key={m.id}>
                <Link to={`/app/missions/${m.id}`} className="block">
                  <Card className="flex items-center gap-4 p-4 transition-shadow hover:shadow-douce">
                    <Avatar pseudo={m.provider.pseudo} url={m.provider.avatar_url} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-bold text-encre-900">{m.request.title}</p>
                      <p className="mt-0.5 flex items-center gap-2 text-xs text-encre-400">
                        avec {m.provider.pseudo} · {formatXof(m.offer.price_xof)}
                      </p>
                    </div>
                    <RequestBadge state={m.request.state} />
                  </Card>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Dernières demandes — client uniquement */}
      {isClient && (
      <section aria-labelledby="demandes-title">
        <div className="mb-3 flex items-center justify-between">
          <h2 id="demandes-title" className="font-display text-lg font-bold text-encre-900">Mes demandes</h2>
          <Link to="/app/demandes" className="flex items-center gap-1 text-sm font-bold text-nuit-900">
            Tout voir <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
        {requests.isLoading ? (
          <ListSkeleton rows={2} />
        ) : myRequests.length === 0 ? (
          <EmptyState
            title="Aucune demande"
            message="Vos demandes publiées apparaîtront ici."
            illustration={<div className="w-44"><ParcelScene /></div>}
          />
        ) : (
          <ul className="space-y-3">
            {myRequests.slice(0, 3).map((r) => (
              <li key={r.id}>
                <Link to={`/app/demandes/${r.id}`} className="block">
                  <Card className="flex items-center gap-4 p-4 transition-shadow hover:shadow-douce">
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-bold text-encre-900">{r.title}</p>
                      <p className="mt-0.5 text-xs text-encre-400">
                        {r.offers_count ?? 0} offre(s) · {timeAgo(r.created_at ?? '')}
                      </p>
                    </div>
                    <Badge tone={r.state === 'published' ? 'soleil' : 'nuit'}>
                      {r.state === 'published' ? 'Publiée' : 'Attribuée'}
                    </Badge>
                  </Card>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
      )}
    </div>
  )
}
