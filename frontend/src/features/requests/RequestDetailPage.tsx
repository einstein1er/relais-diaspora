import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiService, ApiError } from '@/api'
import { Card } from '@/components/Card'
import { Button } from '@/components/Button'
import { Modal } from '@/components/Modal'
import { Avatar } from '@/components/Avatar'
import { Badge } from '@/components/Badge'
import { ListSkeleton, ErrorState, EmptyState } from '@/components/States'
import { RequestDetailsView, requestServiceLabel } from '@/components/RequestDetails'
import { RequestBadge } from '@/components/StatusBadge'
import type { OfferStatus } from '@/api/types'
import { useToast } from '@/components/Toast'
import { useAuth } from '@/lib/auth'
import { useOnline } from '@/lib/offline'
import { formatXof, formatDate, timeAgo } from '@/lib/format'
import { Star, CalendarDays, ShieldCheck } from 'lucide-react'
import type { Offer } from '@/api/types'

const offerTones: Record<OfferStatus, { tone: 'nuit' | 'soleil' | 'palme' | 'argile' | 'sable' | 'neutral'; label: string }> = {
  pending: { tone: 'soleil', label: 'En attente' },
  accepted: { tone: 'palme', label: 'Acceptée' },
  rejected: { tone: 'neutral', label: 'Refusée' },
}

const providerName = (o: Offer) => o.provider?.pseudo ?? `Intervenant #${o.provider_id ?? o.id}`

function OfferCard({ offer, onAccept, busy }: { offer: Offer; onAccept: (o: Offer) => void; busy: boolean }) {
  const [confirm, setConfirm] = useState(false)
  const pseudo = providerName(offer)
  return (
    <li>
      <Card className="p-4">
        <div className="flex items-start gap-3">
          <Avatar pseudo={pseudo} url={offer.provider?.avatar_url} size="lg" />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <p className="font-bold text-encre-900">{pseudo}</p>
              {offer.provider?.rating != null && (
                <span className="flex items-center gap-1 text-xs font-bold text-soleil-700">
                  <Star className="h-3.5 w-3.5 fill-current" aria-hidden="true" /> {offer.provider.rating}/5
                </span>
              )}
            </div>
            {offer.message && <p className="mt-1 text-sm text-encre-600">« {offer.message} »</p>}
            <dl className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-xs text-encre-400">
              <div className="flex items-center gap-1"><CalendarDays className="h-3.5 w-3.5" aria-hidden="true" /> {offer.delay_hours >= 24 ? `${Math.round(offer.delay_hours / 24)} jour(s)` : `${offer.delay_hours} h`}</div>
              <div>{timeAgo(offer.created_at ?? '')}</div>
            </dl>
          </div>
          <div className="flex shrink-0 flex-col items-end gap-2">
            <p className="font-display text-xl font-bold text-nuit-900">{formatXof(offer.price_xof)}</p>
            <Badge tone={offerTones[offer.status].tone}>{offerTones[offer.status].label}</Badge>
            {offer.status === 'pending' && (
              <Button size="sm" onClick={() => setConfirm(true)} disabled={busy}>Choisir</Button>
            )}
          </div>
        </div>
      </Card>

      <Modal open={confirm} onClose={() => setConfirm(false)} title="Choisir cet intervenant ?">
        <p className="text-sm text-encre-600">
          Vous confiez cette mission à <strong>{pseudo}</strong> pour{' '}
          <strong>{formatXof(offer.price_xof)}</strong>. Le paiement sera séquestré et versé après votre confirmation.
        </p>
        <div className="mt-3 flex items-start gap-2 rounded-xl bg-sable-100 p-3 text-xs text-encre-600">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-palme-500" aria-hidden="true" />
          Ses coordonnées restent confidentielles. Vous pourrez suivre chaque étape en temps réel.
        </div>
        <div className="mt-4 flex gap-3">
          <Button variant="outline" className="flex-1" onClick={() => setConfirm(false)}>Annuler</Button>
          <Button
            className="flex-1"
            loading={busy}
            onClick={() => { setConfirm(false); onAccept(offer) }}
          >
            Confirmer le choix
          </Button>
        </div>
      </Modal>
    </li>
  )
}

export default function RequestDetailPage() {
  const { id } = useParams<{ id: string }>()
  const { user } = useAuth()
  const navigate = useNavigate()
  const qc = useQueryClient()
  const toast = useToast()
  const online = useOnline()
  const [sort, setSort] = useState<'price' | 'rating' | 'delay'>('price')

  const reqId = Number(id)
  const requestQ = useQuery({ queryKey: ['request', reqId], queryFn: () => apiService.getRequest(reqId), enabled: !!id && !Number.isNaN(reqId) })
  const offersQ = useQuery({ queryKey: ['offers', reqId], queryFn: () => apiService.listOffers(reqId), enabled: !!requestQ.data })

  const accept = useMutation({
    mutationFn: (offerId: number) => apiService.acceptOffer(offerId),
    onSuccess: (mission) => {
      qc.invalidateQueries({ queryKey: ['request', reqId] })
      qc.invalidateQueries({ queryKey: ['offers', reqId] })
      qc.invalidateQueries({ queryKey: ['missions'] })
      toast('success', 'Intervenant choisi ! La mission commence.')
      navigate(`/app/missions/${mission.id}`)
    },
    onError: (e) => toast('error', e instanceof ApiError ? e.message : 'Action impossible.'),
  })

  if (requestQ.isLoading) return <ListSkeleton />
  if (requestQ.isError || !requestQ.data) {
    const msg = requestQ.error instanceof ApiError ? requestQ.error.message : undefined
    return <ErrorState message={msg} onRetry={() => requestQ.refetch()} backTo="/app/demandes" />
  }

  const req = requestQ.data
  const isOwner = req.client?.id === user?.id
  const offers = [...(offersQ.data ?? [])].filter((o) => o.status === 'pending' || o.status === 'accepted')
  const sorted = [...offers].sort((a, b) => {
    if (sort === 'price') return a.price_xof - b.price_xof
    if (sort === 'rating') return (b.provider?.rating ?? 0) - (a.provider?.rating ?? 0)
    return a.delay_hours - b.delay_hours
  })
  const accepted = offers.find((o) => o.status === 'accepted')

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <Link to="/app/demandes" className="text-sm font-bold text-nuit-900">← Mes demandes</Link>

      <Card className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-widest text-encre-400">
              Détail de la demande · N° DEM-{String(req.id).padStart(4, '0')}
            </p>
            <div className="mt-1.5 flex items-center gap-2">
              <RequestBadge state={req.state} />
              <span className="rounded-full bg-nuit-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-nuit-700">{requestServiceLabel(req)}</span>
            </div>
            <h1 className="mt-2 font-display text-xl font-bold text-encre-900">{req.title}</h1>
            <p className="mt-1 text-sm text-encre-600">{req.description}</p>
          </div>
        </div>
        <dl className="mt-4 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
          <div><dt className="text-xs text-encre-400">Budget</dt><dd className="font-bold">{req.budget_cap_xof ? formatXof(req.budget_cap_xof) : 'Libre'}</dd></div>
          <div><dt className="text-xs text-encre-400">Délai</dt><dd className="font-bold">{req.deadline_at ? formatDate(req.deadline_at) : 'Dès que possible'}</dd></div>
          <div><dt className="text-xs text-encre-400">Lieu</dt><dd className="font-bold">{req.location_text ?? '—'}</dd></div>
          <div><dt className="text-xs text-encre-400">Publiée</dt><dd className="font-bold">{timeAgo(req.created_at ?? '')}</dd></div>
        </dl>
        {req.details && Object.keys(req.details).length > 0 && (
          <RequestDetailsView details={req.details} type={req.type} />
        )}
        {isOwner && (
          <p className="mt-3 flex items-start gap-1.5 rounded-xl bg-sable-100 px-3 py-2 text-xs text-encre-600">
            <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-nuit-900" aria-hidden="true" />
            Une fois publiée, votre demande ne peut pas être supprimée — elle reste dans l'historique de la plateforme pour la traçabilité.
          </p>
        )}
      </Card>

      {accepted && (
        <Card className="border-palme-500/30 bg-palme-50/50 p-4">
          <p className="font-bold text-palme-700">Offre acceptée : {providerName(accepted)} — {formatXof(accepted.price_xof)}</p>
          <Button size="sm" className="mt-2" onClick={() => navigate(`/app/missions/${accepted.id}`)}>Voir la mission</Button>
        </Card>
      )}

      {/* Offres */}
      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-display text-lg font-bold text-encre-900">
            Offres reçues {offersQ.data ? `(${offers.length})` : ''}
          </h2>
          {isOwner && offers.length > 1 && (
            <div className="flex gap-1" role="group" aria-label="Trier les offres">
              {(['price', 'rating', 'delay'] as const).map((s) => (
                <button
                  key={s}
                  onClick={() => setSort(s)}
                  aria-pressed={sort === s}
                  className={`min-h-9 rounded-lg px-3 text-xs font-bold ${sort === s ? 'bg-nuit-900 text-white' : 'bg-white text-encre-600 ring-1 ring-sable-200'}`}
                >
                  {s === 'price' ? 'Prix' : s === 'rating' ? 'Note' : 'Délai'}
                </button>
              ))}
            </div>
          )}
        </div>

        {offersQ.isLoading ? (
          <ListSkeleton />
        ) : offersQ.isError ? (
          <ErrorState onRetry={() => offersQ.refetch()} />
        ) : sorted.length === 0 ? (
          <EmptyState
            title="Aucune offre pour le moment"
            message={isOwner ? 'Les intervenants validés verront votre demande et pourront faire une offre.' : 'Cette demande n\'accepte plus d\'offres.'}
          />
        ) : (
          <ul className="space-y-3">
            {sorted.map((o) => (
              <OfferCard key={o.id} offer={o} busy={accept.isPending || !online} onAccept={(off) => online ? accept.mutate(off.id) : toast('error', 'Hors connexion — action impossible.')} />
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
