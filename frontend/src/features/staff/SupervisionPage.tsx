import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { apiService } from '@/api'
import { Card } from '@/components/Card'
import { ListSkeleton, ErrorState } from '@/components/States'
import { Users, UserCheck, Briefcase, Route, CheckCircle2, Wallet } from 'lucide-react'

/** Supervision de la plateforme — indicateurs temps réel (CDC §7). */
export default function SupervisionPage() {
  const providersQ = useQuery({ queryKey: ['providers'], queryFn: () => apiService.listProviders(), refetchInterval: 30_000 })
  const requestsQ = useQuery({ queryKey: ['requests'], queryFn: () => apiService.listRequests(), refetchInterval: 30_000 })
  const missionsQ = useQuery({ queryKey: ['missions'], queryFn: () => apiService.listMissions(), refetchInterval: 30_000 })

  if (providersQ.isLoading || requestsQ.isLoading || missionsQ.isLoading) return <ListSkeleton rows={4} />
  if (providersQ.isError || requestsQ.isError || missionsQ.isError) return <ErrorState onRetry={() => { providersQ.refetch(); requestsQ.refetch(); missionsQ.refetch() }} />

  const providers = providersQ.data ?? []
  const approved = providers.filter((p) => p.status === 'approved')
  const online = approved.filter((p) => p.is_online)
  const busy = approved.filter((p) => p.activity === 'busy')
  const available = approved.filter((p) => p.activity === 'available')
  const offline = approved.filter((p) => !p.is_online || p.activity === 'offline')

  const requests = requestsQ.data ?? []
  const missions = missionsQ.data ?? []
  const pendingRequests = requests.filter((r) => r.state === 'published')
  const activeMissions = missions.filter((m) => m.state !== 'confirmed' && m.state !== 'cancelled')
  const doneMissions = missions.filter((m) => m.state === 'confirmed')
  const paidMissions = missions.filter((m) => m.payment?.state === 'closed')

  const stats: { label: string; value: number; icon: typeof Users; tone: string; to?: string }[] = [
    { label: 'Intervenants (total)', value: providers.length, icon: Users, tone: 'text-nuit-700', to: '/app/responsable' },
    { label: 'En ligne', value: online.length, icon: UserCheck, tone: 'text-palme-600' },
    { label: 'Disponibles', value: available.length, icon: UserCheck, tone: 'text-palme-600' },
    { label: 'En activité', value: busy.length, icon: Briefcase, tone: 'text-soleil-600' },
    { label: 'Hors ligne', value: offline.length, icon: Users, tone: 'text-encre-500' },
    { label: 'Demandes en attente', value: pendingRequests.length, icon: Route, tone: 'text-argile-600', to: '/app/demandes' },
    { label: 'Missions en cours', value: activeMissions.length, icon: Briefcase, tone: 'text-nuit-700', to: '/app/missions' },
    { label: 'Missions terminées', value: doneMissions.length, icon: CheckCircle2, tone: 'text-palme-700', to: '/app/missions' },
    { label: 'Paiements effectués', value: paidMissions.length, icon: Wallet, tone: 'text-palme-600', to: '/app/missions' },
  ]

  return (
    <div className="mx-auto max-w-4xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-encre-900">Supervision</h1>
          <p className="text-sm text-encre-600">État de la plateforme — actualisé toutes les 30 s.</p>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
        {stats.map((s) => {
          const Icon = s.icon
          const inner = (
            <Card className={`flex items-center gap-3 p-4 ${s.to ? 'transition hover:shadow-md' : ''}`}>
              <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sable-100 ${s.tone}`}>
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="font-display text-2xl font-bold leading-none text-encre-900">{s.value}</p>
                <p className="mt-1 truncate text-xs font-semibold text-encre-500">{s.label}</p>
              </div>
            </Card>
          )
          return s.to ? <Link key={s.label} to={s.to}>{inner}</Link> : <div key={s.label}>{inner}</div>
        })}
      </div>

      <Card className="mt-5 p-5">
        <h2 className="font-display text-lg font-bold text-encre-900">Intervenants en détail</h2>
        <ul className="mt-3 divide-y divide-sable-100">
          {approved.length === 0 && <li className="py-3 text-sm text-encre-400">Aucun intervenant approuvé.</li>}
          {approved.map((p) => (
            <li key={p.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
              <div className="min-w-0">
                <p className="truncate font-bold text-encre-900">{p.user.pseudo}</p>
                <p className="text-xs text-encre-400">{p.category ?? 'Sans catégorie'}</p>
              </div>
              <div className="flex shrink-0 items-center gap-2 text-xs font-bold">
                <span className={`rounded-full px-2 py-0.5 ${p.is_online ? 'bg-palme-50 text-palme-700' : 'bg-sable-100 text-encre-500'}`}>
                  {p.is_online ? 'En ligne' : 'Hors ligne'}
                </span>
                <span className={`rounded-full px-2 py-0.5 ${p.activity === 'busy' ? 'bg-soleil-300/20 text-soleil-700' : p.activity === 'available' ? 'bg-palme-50 text-palme-700' : 'bg-sable-100 text-encre-500'}`}>
                  {p.activity === 'busy' ? 'En activité' : p.activity === 'available' ? 'Disponible' : 'Indisponible'}
                </span>
              </div>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  )
}
