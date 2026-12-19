import { Link } from 'react-router-dom'
import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { apiService } from '@/api'
import { useAuth } from '@/lib/auth'
import { ListToolbar } from '@/components/ListToolbar'
import { Card } from '@/components/Card'
import { Avatar } from '@/components/Avatar'
import { ListSkeleton, EmptyState, ErrorState } from '@/components/States'
import { MissionBadge } from '@/components/StatusBadge'
import { formatXof } from '@/lib/format'
import { DeliveryScene } from '@/components/Illustrations'
import { ClipboardList } from 'lucide-react'

export default function MissionsPage() {
  const { user } = useAuth()
  const [search, setSearch] = useState('')
  const [sort, setSort] = useState('recent')
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['missions'],
    queryFn: () => apiService.listMissions(),
    // Polling léger en attendant Echo — les missions restent à jour.
    refetchInterval: 30_000,
  })

  const owned = (data ?? []).filter((m) => m.client.id === user?.id || m.provider.id === user?.id)
  const q = search.trim().toLowerCase()
  const searched = q
    ? owned.filter((m) =>
        m.request.title.toLowerCase().includes(q) ||
        m.client.pseudo.toLowerCase().includes(q) ||
        m.provider.pseudo.toLowerCase().includes(q) ||
        String(m.id).includes(q.replace(/\D/g, '')))
    : owned
  const mine = [...searched].sort((a, b) => {
    if (sort === 'old') return (a.created_at ?? '').localeCompare(b.created_at ?? '')
    if (sort === 'amount') return b.offer.price_xof - a.offer.price_xof
    return (b.created_at ?? '').localeCompare(a.created_at ?? '')
  })
  const active = mine.filter((m) => !['confirmed', 'cancelled'].includes(m.state))
  const past = mine.filter((m) => ['confirmed', 'cancelled'].includes(m.state))

  const Row = ({ m }: { m: (typeof mine)[number] }) => {
    const other = m.client.id === user?.id ? m.provider : m.client
    const isClient = m.client.id === user?.id
    return (
      <li>
        <Link to={`/app/missions/${m.id}`}>
          <Card className="flex items-center gap-4 p-4 transition-shadow hover:shadow-douce">
            <Avatar pseudo={other.pseudo} url={other.avatar_url} />
            <div className="min-w-0 flex-1">
              <p className="truncate font-bold text-encre-900">{m.request.title}</p>
              <p className="mt-0.5 text-xs text-encre-400">
                {isClient ? `avec ${other.pseudo}` : `pour ${other.pseudo}`} · {formatXof(m.offer.price_xof)}
              </p>
            </div>
            <MissionBadge state={m.state} />
          </Card>
        </Link>
      </li>
    )
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <h1 className="font-display text-2xl font-bold text-encre-900">Mes missions</h1>

      {mine.length > 0 && (
        <ListToolbar
          search={search}
          onSearch={setSearch}
          searchPlaceholder="Rechercher par titre, personne ou n°…"
          sort={sort}
          onSort={setSort}
          sortOptions={[
            { value: 'recent', label: 'Plus récent' },
            { value: 'old', label: 'Plus ancien' },
            { value: 'amount', label: 'Montant décroissant' },
          ]}
          onReset={() => { setSearch(''); setSort('recent') }}
          hasActiveFilters={!!search || sort !== 'recent'}
        />
      )}

      {isLoading ? (
        <ListSkeleton rows={3} />
      ) : isError ? (
        <ErrorState onRetry={() => refetch()} />
      ) : mine.length === 0 ? (
        <EmptyState
          title="Aucune mission"
          message="Vos missions attribuées apparaîtront ici, avec leur suivi en temps réel."
          illustration={<div className="w-44"><DeliveryScene /></div>}
          action={user?.role === 'client'
            ? <Link to="/app/demandes/nouvelle" className="text-sm font-bold text-nuit-900 underline">Publier une demande</Link>
            : user?.role === 'provider'
              ? <Link to="/app/intervenant/demandes" className="text-sm font-bold text-nuit-900 underline">Voir les demandes à pourvoir</Link>
              : undefined}
        />
      ) : (
        <>
          {active.length > 0 && (
            <section aria-labelledby="actives">
              <h2 id="actives" className="mb-3 font-display text-lg font-bold text-encre-900">En cours</h2>
              <ul className="space-y-3">{active.map((m) => <Row key={m.id} m={m} />)}</ul>
            </section>
          )}
          {past.length > 0 && (
            <section aria-labelledby="passees">
              <h2 id="passees" className="mb-3 font-display text-lg font-bold text-encre-900">Terminées</h2>
              <ul className="space-y-3">{past.map((m) => <Row key={m.id} m={m} />)}</ul>
            </section>
          )}
        </>
      )}

      <p className="flex items-center gap-2 text-xs text-encre-400">
        <ClipboardList className="h-4 w-4" aria-hidden="true" />
        Le suivi se met à jour automatiquement. Vous êtes toujours notifié à chaque étape.
      </p>
    </div>
  )
}
