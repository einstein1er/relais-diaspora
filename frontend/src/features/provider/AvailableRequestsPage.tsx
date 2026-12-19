import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiService, ApiError, type MissionRequest, type RequestType } from '@/api'
import { ListToolbar } from '@/components/ListToolbar'
import { useAuth } from '@/lib/auth'
import { Card } from '@/components/Card'
import { Button } from '@/components/Button'
import { Input, Textarea } from '@/components/Input'
import { Modal } from '@/components/Modal'
import { ListSkeleton, EmptyState, ErrorState } from '@/components/States'
import { RequestBadge } from '@/components/StatusBadge'
import { RequestDetailsSummary, requestServiceLabel } from '@/components/RequestDetails'
import { useToast } from '@/components/Toast'
import { useOnline } from '@/lib/offline'
import { TeamScene } from '@/components/Illustrations'
import { formatXof, formatDate, timeAgo } from '@/lib/format'
import { ShoppingCart, Wrench, Home as HomeIcon, Building2, MapPin, CalendarDays, HandCoins, ShieldAlert } from 'lucide-react'

const typeIcon: Record<RequestType, typeof ShoppingCart> = {
  course: ShoppingCart, service: Wrench, house: HomeIcon, construction: Building2,
}
const typeLabel: Record<RequestType, string> = {
  course: 'Course', service: 'Service', house: 'Maison vide', construction: 'Construction',
}

/**
 * Demandes publiées visibles par les intervenants.
 * Le serveur filtre déjà ce qui est visible ; le front ajoute juste
 * les filtres d'affichage (type, budget).
 */
export default function AvailableRequestsPage() {
  const { user } = useAuth()
  const qc = useQueryClient()
  const toast = useToast()
  const [typeFilter, setTypeFilter] = useState<RequestType | 'all'>('all')
  const [search, setSearch] = useState('')
  const [sort, setSort] = useState('recent')
  const [offerTarget, setOfferTarget] = useState<MissionRequest | null>(null)

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['requests', 'available'],
    queryFn: () => apiService.listRequests(),
    refetchInterval: 30_000,
  })
  const profileQ = useQuery({ queryKey: ['my-provider-profile'], queryFn: () => apiService.myProviderProfile() })
  const approved = profileQ.data?.status === 'approved'

  // Ne pas proposer ses propres demandes (sécurité côté client aussi).
  const available = (data ?? []).filter((r) => {
    if (r.state !== 'published' || r.client?.id === user?.id) return false
    const d = r.details as Record<string, unknown> | null | undefined
    return !(d && d.custom_private === true)
  })
  const byType = typeFilter === 'all' ? available : available.filter((r) => r.type === typeFilter)
  const q = search.trim().toLowerCase()
  const searched = q
    ? byType.filter((r) => r.title.toLowerCase().includes(q) || (r.location_text ?? '').toLowerCase().includes(q) || r.client?.pseudo.toLowerCase().includes(q))
    : byType
  const filtered = [...searched].sort((a, b) => {
    if (sort === 'old') return (a.created_at ?? '').localeCompare(b.created_at ?? '')
    if (sort === 'amount') return (b.budget_cap_xof ?? 0) - (a.budget_cap_xof ?? 0)
    return (b.created_at ?? '').localeCompare(a.created_at ?? '')
  })

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div>
        <h1 className="font-display text-2xl font-bold text-encre-900">Demandes disponibles</h1>
        <p className="text-sm text-encre-600">Les clients restent anonymes — vous ne voyez que leur pseudonyme.</p>
      </div>

      {profileQ.data && profileQ.data.status !== 'approved' && (
        <Card className="flex items-start gap-3 border-soleil-500/40 bg-soleil-300/20 p-4">
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-soleil-600" aria-hidden="true" />
          <div className="text-sm">
            <p className="font-bold text-encre-900">Compte en attente de validation</p>
            <p className="text-encre-600">Vous pourrez faire des offres dès que le responsable aura vérifié votre pièce justificative.</p>
            <Link to="/app/intervenant/statut" className="font-bold text-nuit-900 underline">Voir mon statut</Link>
          </div>
        </Card>
      )}

      <ListToolbar
        search={search}
        onSearch={setSearch}
        searchPlaceholder="Rechercher par titre, lieu ou client…"
        sort={sort}
        onSort={setSort}
        sortOptions={[
          { value: 'recent', label: 'Plus récent' },
          { value: 'old', label: 'Plus ancien' },
          { value: 'amount', label: 'Budget décroissant' },
        ]}
        onReset={() => { setSearch(''); setSort('recent'); setTypeFilter('all') }}
        hasActiveFilters={!!search || sort !== 'recent' || typeFilter !== 'all'}
      />

      <div className="flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label="Filtrer par type">
        {(['all', 'course', 'service', 'house', 'construction'] as const).map((t) => (
          <button
            key={t}
            role="tab"
            aria-selected={typeFilter === t}
            onClick={() => setTypeFilter(t)}
            className={`min-h-11 shrink-0 rounded-full px-4 text-sm font-bold transition-colors ${
              typeFilter === t ? 'bg-nuit-900 text-white' : 'bg-white text-encre-600 ring-1 ring-sable-200'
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
          message="Revenez plus tard — de nouvelles missions sont publiées chaque jour."
          illustration={<div className="w-44"><TeamScene /></div>}
        />
      ) : (
        <ul className="space-y-3">
          {filtered.map((r) => {
            const Icon = typeIcon[r.type]
            return (
              <li key={r.id}>
                <Card className="p-4">
                  <div className="flex items-start gap-3">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-nuit-50 text-nuit-900">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <RequestBadge state={r.state} />
                        <span className="rounded-full bg-nuit-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-nuit-700">{requestServiceLabel(r)}</span>
                      </div>
                      <Link to={`/app/demandes/${r.id}`} className="mt-1 block">
                        <p className="font-bold text-encre-900 hover:underline">{r.title}</p>
                      </Link>
                      {r.description && <p className="mt-0.5 line-clamp-2 text-sm text-encre-600">{r.description}</p>}
                      <dl className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-encre-400">
                        <div className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5" aria-hidden="true" />{r.location_text ?? 'Lieu à préciser'}</div>
                        <div className="flex items-center gap-1"><CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />{r.deadline_at ? formatDate(r.deadline_at) : 'Dès que possible'}</div>
                        <div className="font-bold text-encre-600">{r.budget_cap_xof ? `jusqu'à ${formatXof(r.budget_cap_xof)}` : 'budget libre'}</div>
                        <div>{timeAgo(r.created_at ?? '')}</div>
                      </dl>
                      {r.details && <p className="mt-1.5 text-xs font-semibold text-encre-600"><RequestDetailsSummary details={r.details} type={r.type} /></p>}
                    </div>
                    <Button
                      size="sm"
                      disabled={!approved}
                      onClick={() => setOfferTarget(r)}
                    >
                      Faire une offre
                    </Button>
                  </div>
                </Card>
              </li>
            )
          })}
        </ul>
      )}

      {offerTarget && (
        <OfferModal
          request={offerTarget}
          onClose={() => setOfferTarget(null)}
          onDone={() => {
            setOfferTarget(null)
            qc.invalidateQueries({ queryKey: ['requests'] })
            toast('success', 'Offre envoyée ! Le client comparera les propositions.')
          }}
        />
      )}
    </div>
  )
}

function OfferModal({ request, onClose, onDone }: { request: MissionRequest; onClose: () => void; onDone: () => void }) {
  const toast = useToast()
  const online = useOnline()
  const [price, setPrice] = useState('')
  const [delayHours, setDelayHours] = useState('24')
  const [message, setMessage] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})

  const offer = useMutation({
    mutationFn: () => apiService.createOffer(request.id, {
      price_xof: Number(price),
      delay_hours: Number(delayHours),
      message: message || undefined,
    }),
    onSuccess: onDone,
    onError: (e) => {
      if (e instanceof ApiError) {
        setErrors(Object.fromEntries(Object.entries(e.fieldErrors).map(([k, v]) => [k, v[0] ?? 'Invalide'])))
      }
      toast('error', e instanceof ApiError ? e.message : 'Offre impossible.')
    },
  })

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const errs: Record<string, string> = {}
    if (!price || Number(price) <= 0) errs.price_xof = 'Prix requis (entier FCFA).'
    if (request.budget_cap_xof && Number(price) > request.budget_cap_xof) errs.price_xof = `Au-dessus du budget plafond (${formatXof(request.budget_cap_xof)}).`
    if (!delayHours || Number(delayHours) <= 0) errs.delay_hours = 'Délai requis.'
    setErrors(errs)
    if (Object.keys(errs).length > 0) return
    if (!online) {
      toast('error', 'Vous êtes hors connexion — l\u2019offre n\u2019a pas pu être envoyée.')
      return
    }
    offer.mutate()
  }

  return (
    <Modal open onClose={onClose} title={`Offre — ${request.title}`}>
      <form onSubmit={submit} className="space-y-4">
        {request.budget_cap_xof && (
          <p className="rounded-xl bg-sable-100 px-4 py-2 text-sm text-encre-600">
            Budget plafond du client : <strong>{formatXof(request.budget_cap_xof)}</strong>
          </p>
        )}
        <Input
          label="Votre prix (FCFA)"
          type="number"
          min="1"
          required
          value={price}
          onChange={(e) => setPrice(e.target.value)}
          placeholder="Ex. 35000"
          error={errors.price_xof}
          hint="Montant total, simulation — aucun paiement réel."
        />
        <Input
          label="Délai estimé (heures)"
          type="number"
          min="1"
          required
          value={delayHours}
          onChange={(e) => setDelayHours(e.target.value)}
          placeholder="Ex. 24"
          error={errors.delay_hours}
        />
        <Textarea
          label="Message au client (optionnel)"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          rows={3}
          maxLength={500}
          placeholder="Votre expérience, disponibilités…"
          hint="Pas de téléphone ni d'e-mail — le message sera analysé."
        />
        {offer.isError && <p role="alert" className="text-sm font-semibold text-argile-600">{(offer.error as ApiError).message}</p>}
        <div className="flex gap-3">
          <Button type="button" variant="outline" className="flex-1" onClick={onClose}>Annuler</Button>
          <Button type="submit" className="flex-1" loading={offer.isPending} disabled={!online}>
            <HandCoins className="h-4 w-4" aria-hidden="true" /> Envoyer l'offre
          </Button>
        </div>
      </form>
    </Modal>
  )
}
