import { useMemo, useState, type FormEvent } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiService, type CreateRequestPayload, type RequestType, type RequestDetails, type VehicleType } from '@/api'
import { Card } from '@/components/Card'
import { Button } from '@/components/Button'
import { Input, Textarea, Select } from '@/components/Input'
import { useToast } from '@/components/Toast'
import { formatXof } from '@/lib/format'
import { useOnline } from '@/lib/offline'
import { ApiError } from '@/api'
import { ShoppingCart, Wrench, Home as HomeIcon, Building2, Check, ChevronLeft, ChevronRight, Plus, Trash2 } from 'lucide-react'
import { getService } from '@/features/services/servicesData'

const types: { id: RequestType; label: string; icon: typeof ShoppingCart; desc: string }[] = [
  { id: 'course', label: 'Course', icon: ShoppingCart, desc: 'Achats, courses, récupération de colis' },
  { id: 'service', label: 'Service', icon: Wrench, desc: 'Plomberie, électricité, ménage…' },
  { id: 'house', label: 'Maison vide', icon: HomeIcon, desc: 'Garde, arrosage, relevé de courrier' },
  { id: 'construction', label: 'Construction', icon: Building2, desc: 'Suivi de chantier, photos datées' },
]

interface WizardState {
  type: RequestType | null
  title: string
  description: string
  location: string
  budget: string
  deadline: string
  // course — achat/courses, récupération de colis OU transport en véhicule
  courseMode: 'achat' | 'colis' | 'transport'
  items: { name: string; quantity: string }[]
  // course transport — véhicule, trajet et tarif (CDC §10-12)
  vehicle: VehicleType | ''
  rideDeparture: string
  rideDestination: string
  rideDistance: string
  // service
  category: string
  // house
  periodStart: string
  periodEnd: string
  housePhotos: string
  // construction
  milestones: { label: string; amount: string }[]
}

const empty: WizardState = {
  type: null, title: '', description: '', location: '', budget: '', deadline: '',
  courseMode: 'achat', items: [{ name: '', quantity: '1' }], category: '',
  vehicle: '', rideDeparture: '', rideDestination: '', rideDistance: '',
  periodStart: '', periodEnd: '', housePhotos: '', milestones: [{ label: '', amount: '' }],
}

const STEPS = ['Type', 'Détails', 'Lieu & délai', 'Récapitulatif'] as const

export default function NewRequestPage() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const qc = useQueryClient()
  const toast = useToast()
  const online = useOnline()
  const [step, setStep] = useState(0)
  const [s, setS] = useState<WizardState>({
    ...empty,
    type: (params.get('type') as RequestType) ?? null,
    courseMode: (['achat', 'colis', 'transport'] as const).includes(params.get('mode') as 'achat')
      ? (params.get('mode') as 'achat' | 'colis' | 'transport')
      : 'achat',
    category: params.get('category') ?? '',
  })
  const [errors, setErrors] = useState<Record<string, string>>({})

  // Grille tarifaire (véhicules activés) — catalogue côté API.
  const tariffsQ = useQuery({
    queryKey: ['tariffs'],
    queryFn: () => apiService.listTariffs(),
    enabled: s.type === 'course' && s.courseMode === 'transport',
    staleTime: 60_000,
  })
  const vehicles = (tariffsQ.data ?? []).filter((t) => t.enabled)

  // Estimation du prix dès que véhicule + distance sont valides (calcul côté API).
  const rideKm = Number(s.rideDistance)
  const rideQ = useQuery({
    queryKey: ['ride-estimate', s.vehicle, rideKm],
    queryFn: () => apiService.estimateRide({ vehicle: s.vehicle as VehicleType, distance_km: rideKm }),
    enabled: s.courseMode === 'transport' && !!s.vehicle && rideKm >= 1,
    staleTime: 30_000,
    retry: false,
  })
  const ride = rideQ.data ?? null

  const mutation = useMutation({
    mutationFn: (p: CreateRequestPayload) => apiService.createRequest(p),
    onSuccess: (req) => {
      qc.invalidateQueries({ queryKey: ['requests'] })
      toast('success', 'Demande publiée ! Les intervenants peuvent faire des offres.')
      navigate(`/app/demandes/${req.id}`, { replace: true })
    },
    onError: (e) => {
      if (e instanceof ApiError) {
        setErrors(Object.fromEntries(Object.entries(e.fieldErrors).map(([k, v]) => [k, v[0] ?? 'Invalide'])))
        toast('error', e.message)
      } else toast('error', 'Publication impossible.')
    },
  })

  const typeMeta = useMemo(() => types.find((t) => t.id === s.type), [s.type])

  // Nom du service choisi (catalogue → ?service=slug) ou déduit du type/mode.
  const serviceLabel = useMemo(() => {
    const fromCatalogue = getService(params.get('service') ?? undefined)?.name
    if (fromCatalogue) return fromCatalogue
    if (s.type === 'course') {
      return { achat: 'Transport & courses', colis: 'Récupération de colis', transport: 'Course en véhicule' }[s.courseMode]
    }
    if (s.type === 'service' && s.category) return s.category.charAt(0).toUpperCase() + s.category.slice(1)
    if (s.type === 'house') return 'Garde de maison'
    if (s.type === 'construction') return 'Construction & chantier'
    return null
  }, [params, s.type, s.courseMode, s.category])

  const validateStep = (): boolean => {
    const errs: Record<string, string> = {}
    if (step === 0 && !s.type) errs.type = 'Choisissez un type de demande.'
    if (step === 1) {
      if (!s.title.trim()) errs.title = 'Le titre est requis.'
      if (s.type === 'course' && s.courseMode === 'achat' && !s.items.some((i) => i.name.trim())) errs.items = 'Ajoutez au moins un article.'
      if (s.type === 'course' && s.courseMode === 'transport') {
        if (!s.vehicle) errs.vehicle = 'Choisissez un véhicule.'
        if (!s.rideDeparture.trim()) errs.rideDeparture = 'Le point de départ est requis.'
        if (!s.rideDestination.trim()) errs.rideDestination = 'La destination est requise.'
        const km = Number(s.rideDistance)
        if (!km || km < 1) errs.rideDistance = 'Indiquez la distance estimée en km.'
        else if (!ride) errs.rideDistance = 'Estimation du prix en cours…'
      }
      if (s.type === 'service' && !s.category) errs.category = 'Choisissez une catégorie.'
    }
    if (step === 2) {
      if (!s.location.trim()) errs.location = 'Le lieu est requis.'
      if (s.budget && (Number(s.budget) <= 0 || Number(s.budget) > 10_000_000)) errs.budget = 'Budget invalide (max 10 000 000 FCFA).'
    }
    setErrors(errs)
    return Object.keys(errs).length === 0
  }

  const next = () => validateStep() && setStep((v) => Math.min(v + 1, 3))
  const prev = () => setStep((v) => Math.max(v - 1, 0))

  const buildDetails = (): RequestDetails | undefined => {
    if (s.type === 'course') {
      if (s.courseMode === 'transport') {
        return {
          items: [],
          receipt_required: false,
          vehicle: s.vehicle || undefined,
          departure: s.rideDeparture.trim() || undefined,
          destination: s.rideDestination.trim() || undefined,
          distance_km: ride?.distance_km,
          ride: ride ?? undefined,
          service_label: serviceLabel ?? undefined,
        }
      }
      return {
        items: s.items.filter((i) => i.name.trim()).map((i) => ({ name: i.name.trim(), quantity: Number(i.quantity) || 1 })),
        // Reçu exigé uniquement pour un vrai achat — un colis n'achète rien.
        receipt_required: s.courseMode === 'achat',
        service_label: serviceLabel ?? undefined,
      }
    }
    if (s.type === 'service')
      return { category: s.category, appointment_at: s.deadline || undefined, report_expected: true, service_label: serviceLabel ?? undefined }
    if (s.type === 'house')
      return {
        period_start: s.periodStart || undefined,
        period_end: s.periodEnd || undefined,
        photos_count: Number(s.housePhotos) || undefined,
        service_label: serviceLabel ?? undefined,
      }
    if (s.type === 'construction')
      return {
        milestones: s.milestones.filter((m) => m.label.trim()).map((m) => ({ label: m.label.trim(), amount_xof: Number(m.amount) || undefined })),
        dated_proofs: true,
        service_label: serviceLabel ?? undefined,
      }
    return undefined
  }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!s.type) return
    if (!online) {
      toast('error', 'Vous êtes hors connexion — la demande n\u2019a pas pu être publiée.')
      return
    }
    mutation.mutate({
      type: s.type,
      title: s.title.trim(),
      description: s.description.trim() || undefined,
      location_text: s.location.trim() || undefined,
      budget_cap_xof: s.budget ? Number(s.budget) : undefined,
      deadline_at: s.deadline || undefined,
      details: buildDetails(),
    })
  }

  return (
    <div className="mx-auto max-w-lg">
      <h1 className="font-display text-2xl font-bold text-encre-900">
        Nouvelle demande{serviceLabel ? ` — ${serviceLabel}` : ''}
      </h1>
      <p className="mt-1 text-sm text-encre-600">En moins de 3 minutes, un intervenant vous répond.</p>

      {/* Stepper */}
      <ol className="mt-5 flex items-center gap-1.5" aria-label="Étapes">
        {STEPS.map((label, i) => (
          <li key={label} className="flex flex-1 flex-col items-center gap-1">
            <span
              className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold ${
                i < step ? 'bg-palme-500 text-white' : i === step ? 'bg-nuit-900 text-white' : 'bg-sable-100 text-encre-400'
              }`}
              aria-current={i === step ? 'step' : undefined}
            >
              {i < step ? <Check className="h-3.5 w-3.5" /> : i + 1}
            </span>
            <span className={`text-[10px] font-bold ${i === step ? 'text-encre-900' : 'text-encre-400'}`}>{label}</span>
          </li>
        ))}
      </ol>

      <Card className="mt-4 p-5">
        <form onSubmit={submit}>
          {/* ÉTAPE 1 — type */}
          {step === 0 && (
            <div className="grid gap-3" role="radiogroup" aria-label="Type de demande">
              {types.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  role="radio"
                  aria-checked={s.type === t.id}
                  onClick={() => setS((v) => ({ ...v, type: t.id }))}
                  className={`flex items-center gap-4 rounded-2xl border-2 p-4 text-left transition-colors ${
                    s.type === t.id ? 'border-nuit-900 bg-nuit-50' : 'border-sable-200 bg-white hover:border-nuit-900/30'
                  }`}
                >
                  <span className={`flex h-12 w-12 items-center justify-center rounded-xl ${s.type === t.id ? 'bg-nuit-900 text-soleil-400' : 'bg-sable-100 text-encre-600'}`}>
                    <t.icon className="h-6 w-6" aria-hidden="true" />
                  </span>
                  <span>
                    <span className="block font-bold text-encre-900">{t.label}</span>
                    <span className="block text-sm text-encre-600">{t.desc}</span>
                  </span>
                </button>
              ))}
              {errors.type && <p role="alert" className="text-sm font-semibold text-argile-600">{errors.type}</p>}
            </div>
          )}

          {/* ÉTAPE 2 — détails */}
          {step === 1 && (
            <div className="space-y-4">
              <Input label="Titre de la demande" required value={s.title} onChange={(e) => setS({ ...s, title: e.target.value })} placeholder="Ex. Course supermarché ce soir" error={errors.title} />
              <Textarea label="Description (optionnel)" value={s.description} onChange={(e) => setS({ ...s, description: e.target.value })} placeholder="Précisez ce dont vous avez besoin…" rows={3} />

              {s.type === 'course' && (
                <div className="space-y-3">
                  {/* Achat/courses ou simple récupération de colis — pas d'achat → pas de reçu */}
                  <fieldset>
                    <legend className="text-sm font-bold text-encre-900">Type de course</legend>
                    <div className="mt-2 grid grid-cols-3 gap-2" role="radiogroup" aria-label="Type de course">
                      {([
                        { id: 'achat', label: 'Achat / courses', desc: 'Achats → reçu exigé' },
                        { id: 'colis', label: 'Colis', desc: 'Récupération, pas de reçu' },
                        { id: 'transport', label: 'Transport', desc: 'Course en véhicule, tarif au km' },
                      ] as const).map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          role="radio"
                          aria-checked={s.courseMode === m.id}
                          onClick={() => setS({ ...s, courseMode: m.id })}
                          className={`rounded-2xl border p-3 text-left transition-colors ${
                            s.courseMode === m.id ? 'border-nuit-900 bg-nuit-50' : 'border-sable-200 bg-white hover:border-nuit-900/30'
                          }`}
                        >
                          <span className="block text-xs font-bold text-encre-900">{m.label}</span>
                          <span className="mt-0.5 block text-[11px] leading-tight text-encre-600">{m.desc}</span>
                        </button>
                      ))}
                    </div>
                  </fieldset>
                  {s.courseMode === 'transport' ? (
                    <div className="space-y-3 rounded-2xl border border-sable-200 bg-sable-50/60 p-3">
                      <p className="text-sm font-bold text-encre-900">Course en véhicule</p>
                      <Select
                        label="Véhicule"
                        required
                        value={s.vehicle}
                        onChange={(e) => setS({ ...s, vehicle: e.target.value as VehicleType })}
                        placeholder={tariffsQ.isLoading ? 'Chargement des tarifs…' : 'Choisir…'}
                        error={errors.vehicle}
                        options={vehicles.map((t) => ({
                          value: t.vehicle,
                          label: `${t.label} — ${formatXof(t.pickup_applied)} + ${formatXof(t.perkm_applied)}/km`,
                        }))}
                      />
                      {vehicles.length === 0 && !tariffsQ.isLoading && (
                        <p className="text-xs font-semibold text-argile-600">Aucun véhicule disponible pour le moment.</p>
                      )}
                      <div className="grid grid-cols-2 gap-2">
                        <Input label="Départ" required value={s.rideDeparture} onChange={(e) => setS({ ...s, rideDeparture: e.target.value })} placeholder="Ex. Arrêt Lomé" error={errors.rideDeparture} />
                        <Input label="Destination" required value={s.rideDestination} onChange={(e) => setS({ ...s, rideDestination: e.target.value })} placeholder="Ex. Aéroport" error={errors.rideDestination} />
                      </div>
                      <Input
                        label="Distance estimée (km)"
                        type="number"
                        min="1"
                        required
                        value={s.rideDistance}
                        onChange={(e) => setS({ ...s, rideDistance: e.target.value })}
                        placeholder="Ex. 8"
                        error={errors.rideDistance}
                        hint="Le prix est calculé selon la grille tarifaire en vigueur."
                      />
                      {ride && (
                        <dl className="space-y-1 rounded-xl bg-white p-3 text-sm">
                          <div className="flex justify-between"><dt className="text-encre-600">Prise en charge (1er km)</dt><dd className="font-bold">{formatXof(ride.pickup_xof)}</dd></div>
                          <div className="flex justify-between"><dt className="text-encre-600">{ride.extra_km} km × {formatXof(ride.perkm_xof)}</dt><dd className="font-bold">{formatXof(ride.extra_km * ride.perkm_xof)}</dd></div>
                          <div className="flex justify-between border-t border-sable-200 pt-1.5"><dt className="font-bold text-encre-900">Prix estimé</dt><dd className="font-display font-bold text-nuit-900">{formatXof(ride.total_xof)}</dd></div>
                        </dl>
                      )}
                    </div>
                  ) : (
                  <div className="space-y-2">
                    <p className="text-sm font-bold text-encre-900">
                      {s.courseMode === 'achat' ? 'Articles à acheter' : 'Contenu du colis (optionnel)'}
                    </p>
                    {s.items.map((item, i) => (
                      <div key={i} className="flex gap-2">
                        <Input
                          aria-label={s.courseMode === 'achat' ? `Article ${i + 1}` : `Contenu ${i + 1}`}
                          placeholder={s.courseMode === 'achat' ? 'Ex. Riz 25 kg' : 'Ex. Carton électronique'}
                          value={item.name}
                          onChange={(e) => { const items = [...s.items]; items[i] = { ...item, name: e.target.value }; setS({ ...s, items }) }}
                          className="flex-1"
                        />
                        <Input aria-label={`Quantité ${i + 1}`} type="number" min="1" placeholder="Qté" value={item.quantity} onChange={(e) => { const items = [...s.items]; items[i] = { ...item, quantity: e.target.value }; setS({ ...s, items }) }} className="w-20" />
                        {s.items.length > 1 && (
                          <Button type="button" variant="ghost" size="sm" aria-label="Retirer" onClick={() => setS({ ...s, items: s.items.filter((_, j) => j !== i) })}>
                            <Trash2 className="h-4 w-4 text-argile-500" />
                          </Button>
                        )}
                      </div>
                    ))}
                    <Button type="button" variant="outline" size="sm" icon={<Plus className="h-4 w-4" />} onClick={() => setS({ ...s, items: [...s.items, { name: '', quantity: '1' }] })}>
                      {s.courseMode === 'achat' ? 'Ajouter un article' : 'Ajouter un contenu'}
                    </Button>
                    {s.courseMode === 'colis' && (
                      <p className="text-xs text-encre-400">Simple récupération : aucun achat n'est effectué, donc pas de reçu à fournir.</p>
                    )}
                    {errors.items && <p role="alert" className="text-sm font-semibold text-argile-600">{errors.items}</p>}
                  </div>
                  )}
                </div>
              )}

              {s.type === 'service' && (
                <Select
                  label="Catégorie de service"
                  required
                  value={s.category}
                  onChange={(e) => setS({ ...s, category: e.target.value })}
                  placeholder="Choisir…"
                  error={errors.category}
                  options={[
                    { value: 'plomberie', label: 'Plomberie' },
                    { value: 'electricite', label: 'Électricité' },
                    { value: 'menage', label: 'Ménage' },
                    { value: 'jardinage', label: 'Jardinage' },
                    { value: 'autre', label: 'Autre' },
                  ]}
                />
              )}

              {s.type === 'house' && (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <Input label="Début de la période" type="date" value={s.periodStart} onChange={(e) => setS({ ...s, periodStart: e.target.value })} />
                    <Input label="Fin de la période" type="date" value={s.periodEnd} onChange={(e) => setS({ ...s, periodEnd: e.target.value })} />
                  </div>
                  <Input
                    label="Photos de suivi attendues (optionnel)"
                    type="number"
                    min="0"
                    max="50"
                    value={s.housePhotos}
                    onChange={(e) => setS({ ...s, housePhotos: e.target.value })}
                    placeholder="Ex. 4"
                    hint="L'intervenant déposera une preuve photo à chaque passage."
                  />
                </div>
              )}

              {s.type === 'construction' && (
                <div className="space-y-2">
                  <p className="text-sm font-bold text-encre-900">Jalons de paiement</p>
                  {s.milestones.map((m, i) => (
                    <div key={i} className="flex gap-2">
                      <Input aria-label={`Jalon ${i + 1}`} placeholder="Ex. Fondations" value={m.label} onChange={(e) => { const ms = [...s.milestones]; ms[i] = { ...m, label: e.target.value }; setS({ ...s, milestones: ms }) }} className="flex-1" />
                      <Input aria-label={`Montant ${i + 1}`} type="number" min="0" placeholder="FCFA" value={m.amount} onChange={(e) => { const ms = [...s.milestones]; ms[i] = { ...m, amount: e.target.value }; setS({ ...s, milestones: ms }) }} className="w-28" />
                      {s.milestones.length > 1 && (
                        <Button type="button" variant="ghost" size="sm" aria-label="Retirer" onClick={() => setS({ ...s, milestones: s.milestones.filter((_, j) => j !== i) })}>
                          <Trash2 className="h-4 w-4 text-argile-500" />
                        </Button>
                      )}
                    </div>
                  ))}
                  <Button type="button" variant="outline" size="sm" icon={<Plus className="h-4 w-4" />} onClick={() => setS({ ...s, milestones: [...s.milestones, { label: '', amount: '' }] })}>
                    Ajouter un jalon
                  </Button>
                  <p className="text-xs text-encre-400">Les fonds sont versés jalon par jalon, après preuve photo.</p>
                </div>
              )}
            </div>
          )}

          {/* ÉTAPE 3 — lieu & délai */}
          {step === 2 && (
            <div className="space-y-4">
              <Input label="Lieu (quartier / ville)" required value={s.location} onChange={(e) => setS({ ...s, location: e.target.value })} placeholder="Ex. Bè, Lomé" error={errors.location} />
              <Input label="Budget plafond (FCFA, optionnel)" type="number" min="0" value={s.budget} onChange={(e) => setS({ ...s, budget: e.target.value })} placeholder="Ex. 50000" error={errors.budget} hint="L'intervenant verra ce plafond avant de faire son offre." />
              <Input label="Délai souhaité" type="date" value={s.deadline} onChange={(e) => setS({ ...s, deadline: e.target.value })} />
              {s.type === 'house' && (
                <p className="rounded-xl bg-nuit-50 px-4 py-3 text-xs font-semibold text-nuit-900">
                  L'adresse exacte de la maison ne sera communiquée qu'à l'intervenant que vous aurez choisi.
                </p>
              )}
            </div>
          )}

          {/* ÉTAPE 4 — récapitulatif */}
          {step === 3 && (
            <div className="space-y-4">
              <div className="flex items-center gap-3 rounded-2xl bg-nuit-50 p-4">
                {typeMeta && <typeMeta.icon className="h-8 w-8 text-nuit-900" aria-hidden="true" />}
                <div>
                  <p className="font-display text-lg font-bold text-encre-900">{typeMeta?.label}</p>
                  <p className="text-sm text-encre-600">{s.title}</p>
                </div>
              </div>
              <dl className="space-y-2 rounded-2xl border border-sable-200 p-4 text-sm">
                <div className="flex justify-between"><dt className="text-encre-600">Lieu</dt><dd className="font-semibold">{s.location || '—'}</dd></div>
                <div className="flex justify-between"><dt className="text-encre-600">Budget</dt><dd className="font-semibold">{s.budget ? `${Number(s.budget).toLocaleString('fr-FR')} FCFA` : 'Non précisé'}</dd></div>
                <div className="flex justify-between"><dt className="text-encre-600">Délai</dt><dd className="font-semibold">{s.deadline || 'Dès que possible'}</dd></div>
                {s.type === 'course' && s.courseMode === 'transport' && (
                  <div>
                    <dt className="text-encre-600">Course en véhicule</dt>
                    <dd className="mt-1 font-semibold">
                      {vehicles.find((t) => t.vehicle === s.vehicle)?.label ?? '—'}
                      {s.rideDeparture && s.rideDestination && ` · ${s.rideDeparture} → ${s.rideDestination}`}
                      {s.rideDistance && ` · ${s.rideDistance} km`}
                      {ride && <span className="ml-1 text-nuit-900">≈ {formatXof(ride.total_xof)}</span>}
                    </dd>
                  </div>
                )}
                {s.type === 'course' && s.courseMode !== 'transport' && (
                  <div>
                    <dt className="text-encre-600">{s.courseMode === 'achat' ? 'Articles' : 'Colis'}</dt>
                    <dd className="mt-1 font-semibold">
                      {s.courseMode === 'colis' && <span className="mr-1 rounded-full bg-sable-100 px-2 py-0.5 text-xs">Sans achat — pas de reçu</span>}
                      {s.items.filter(i => i.name.trim()).map(i => i.name).join(', ') || '—'}
                    </dd>
                  </div>
                )}
                {s.type === 'house' && (s.periodStart || s.periodEnd || s.housePhotos) && (
                  <div>
                    <dt className="text-encre-600">Garde</dt>
                    <dd className="mt-1 font-semibold">
                      {s.periodStart || '—'} → {s.periodEnd || '—'}
                      {s.housePhotos && ` · ${s.housePhotos} photo(s) attendue(s)`}
                    </dd>
                  </div>
                )}
                {s.type === 'construction' && s.milestones.some(m => m.label.trim()) && (
                  <div>
                    <dt className="text-encre-600">Jalons</dt>
                    <dd className="mt-1 font-semibold">
                      {s.milestones.filter(m => m.label.trim()).map(m => `${m.label}${m.amount ? ` (${Number(m.amount).toLocaleString('fr-FR')} F)` : ''}`).join(' · ')}
                    </dd>
                  </div>
                )}
                {s.description && <div><dt className="text-encre-600">Description</dt><dd className="mt-1 font-semibold">{s.description}</dd></div>}
              </dl>
              <p className="text-xs text-encre-400">
                En publiant, vous acceptez que les intervenants validés puissent vous faire des offres. Vos coordonnées restent confidentielles.
              </p>
            </div>
          )}

          {/* Navigation */}
          <div className="mt-6 flex gap-3">
            {step > 0 && (
              <Button type="button" variant="outline" onClick={prev} icon={<ChevronLeft className="h-4 w-4" />}>
                Retour
              </Button>
            )}
            {step < 3 ? (
              <Button type="button" className="flex-1" onClick={next}>
                Continuer <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            ) : (
              <Button type="submit" className="flex-1" loading={mutation.isPending} disabled={!online}>
                Publier la demande
              </Button>
            )}
          </div>
        </form>
      </Card>
    </div>
  )
}
