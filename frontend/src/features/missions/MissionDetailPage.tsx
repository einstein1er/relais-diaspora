import { Link, useParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiService } from '@/api'
import { useAuth } from '@/lib/auth'
import { Card } from '@/components/Card'
import { Avatar } from '@/components/Avatar'
import { ListSkeleton, ErrorState } from '@/components/States'
import { Timeline } from '@/components/Timeline'
import { RequestDetailsView } from '@/components/RequestDetails'
import { MissionBadge } from '@/components/StatusBadge'
import { ChatPanel } from './ChatPanel'
import { PaymentPanel } from './PaymentPanel'
import { StepPanel } from './StepPanel'
import { CallButton } from './CallButton'
import { formatXof, formatDate } from '@/lib/format'
import { MapPin, CalendarDays, ShieldCheck, Ban } from 'lucide-react'
import { useToast } from '@/components/Toast'
import { Button } from '@/components/Button'
import { ApiError } from '@/api'
import { useState } from 'react'

export default function MissionDetailPage() {
  const { id } = useParams<{ id: string }>()
  const { user } = useAuth()
  const qc = useQueryClient()
  const toast = useToast()
  const [tab, setTab] = useState<'suivi' | 'echanges'>('suivi')
  const [confirmCancel, setConfirmCancel] = useState(false)

  const missionQ = useQuery({
    queryKey: ['mission', id],
    queryFn: () => apiService.getMission(Number(id)),
    enabled: !!id,
    refetchInterval: 20_000, // repli temps réel en attendant Echo
  })

  const cancel = useMutation({
    mutationFn: () => apiService.cancelMission(Number(id)),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['mission', id] })
      qc.invalidateQueries({ queryKey: ['missions'] })
      setConfirmCancel(false)
      toast('info', 'Mission annulée.')
    },
    onError: (e) => toast('error', e instanceof ApiError ? e.message : 'Annulation impossible.'),
  })

  if (missionQ.isLoading) return <ListSkeleton rows={4} />
  if (missionQ.isError || !missionQ.data) {
    const msg = missionQ.error instanceof ApiError ? missionQ.error.message : undefined
    return <ErrorState message={msg} onRetry={() => missionQ.refetch()} backTo="/app/missions" />
  }

  const m = missionQ.data
  const other = m.client.id === user?.id ? m.provider : m.client
  // La note n'existe que côté intervenant — visible quand c'est lui "l'autre".
  const otherRating = m.client.id === user?.id ? (m.provider.rating ?? undefined) : undefined
  const isActive = !['confirmed', 'cancelled'].includes(m.state)
  const isParty = m.client.id === user?.id || m.provider.id === user?.id

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <Link to="/app/missions" className="text-sm font-bold text-nuit-900">← Mes missions</Link>

      {/* En-tête */}
      <Card className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <Avatar pseudo={other.pseudo} url={other.avatar_url} size="lg" />
            <div>
              <p className="text-[11px] font-bold uppercase tracking-widest text-encre-400">
                Détail de la mission · N° MIS-{String(m.id).padStart(4, '0')}
              </p>
              <div className="mt-1.5"><MissionBadge state={m.state} /></div>
              <h1 className="mt-1 font-display text-xl font-bold text-encre-900">{m.request.title}</h1>
              <p className="text-sm text-encre-600">
                {m.client.id === user?.id ? 'avec' : 'pour'} {other.pseudo}
                {otherRating != null && <span className="text-soleil-700"> · ★ {otherRating}</span>}
              </p>
            </div>
          </div>
          <CallButton mission={m} />
        </div>

        <dl className="mt-4 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
          <div><dt className="text-xs text-encre-400">Montant</dt><dd className="font-bold">{formatXof(m.offer.price_xof)}</dd></div>
          <div><dt className="text-xs text-encre-400">Lieu</dt><dd className="flex items-center gap-1 font-bold"><MapPin className="h-3.5 w-3.5" aria-hidden="true" />{m.request.location_text ?? '—'}</dd></div>
          <div><dt className="text-xs text-encre-400">Délai souhaité</dt><dd className="flex items-center gap-1 font-bold"><CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />{m.request.deadline_at ? formatDate(m.request.deadline_at) : '—'}</dd></div>
          <div><dt className="text-xs text-encre-400">Depuis</dt><dd className="font-bold">{formatDate(m.created_at)}</dd></div>
        </dl>

        {m.request.description && <p className="mt-3 text-sm text-encre-600">{m.request.description}</p>}

        <p className="mt-3 flex items-center gap-1.5 text-xs text-encre-400">
          <ShieldCheck className="h-4 w-4 text-palme-500" aria-hidden="true" />
          Les coordonnées des deux parties restent confidentielles. Signalez tout comportement suspect.
        </p>

        {isParty && isActive && (
          <div className="mt-4 border-t border-sable-200 pt-3">
            {!confirmCancel ? (
              <Button variant="ghost" size="sm" icon={<Ban className="h-4 w-4 text-argile-500" aria-hidden="true" />} onClick={() => setConfirmCancel(true)}>
                Annuler la mission
              </Button>
            ) : (
              <div className="flex items-center gap-2 rounded-xl bg-argile-50 p-3">
                <p className="flex-1 text-xs font-semibold text-argile-600">Annuler définitivement cette mission ?</p>
                <Button size="sm" variant="danger" loading={cancel.isPending} onClick={() => cancel.mutate()}>Oui</Button>
                <Button size="sm" variant="ghost" onClick={() => setConfirmCancel(false)}>Non</Button>
              </div>
            )}
          </div>
        )}
      </Card>

      {/* Onglets Suivi / Échanges */}
      <div className="flex gap-1 rounded-2xl bg-sable-100 p-1" role="tablist" aria-label="Mission">
        {(['suivi', 'echanges'] as const).map((t) => (
          <button
            key={t}
            role="tab"
            aria-selected={tab === t}
            onClick={() => setTab(t)}
            className={`min-h-11 flex-1 rounded-xl text-sm font-bold transition-colors ${tab === t ? 'bg-white text-encre-900 shadow-carte' : 'text-encre-600'}`}
          >
            {t === 'suivi' ? 'Suivi' : 'Messages'}
          </button>
        ))}
      </div>

      {tab === 'suivi' ? (
        <div className="grid gap-5 lg:grid-cols-2">
          <Card className="min-w-0 p-5">
            <h2 className="font-display text-lg font-bold text-encre-900">Avancement</h2>
            <div className="mt-4"><Timeline state={m.state} /></div>
          </Card>
          <div className="min-w-0 space-y-5">
            {m.request.details && Object.keys(m.request.details).length > 0 && (
              <Card className="p-5">
                <h2 className="font-display text-lg font-bold text-encre-900">Détails de la demande</h2>
                <RequestDetailsView details={m.request.details} type={m.request.type} />
              </Card>
            )}
            <StepPanel mission={m} />
            {isParty && <PaymentPanel mission={m} />}
          </div>
        </div>
      ) : (
        <ChatPanel mission={m} />
      )}
    </div>
  )
}
