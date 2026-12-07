import { useRef, useState, type FormEvent } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { apiService, ApiError, type Mission, type MissionState } from '@/api'
import { useAuth } from '@/lib/auth'
import { Card } from '@/components/Card'
import { Button } from '@/components/Button'
import { Input } from '@/components/Input'
import { Modal } from '@/components/Modal'
import { useToast } from '@/components/Toast'
import { useOnline } from '@/lib/offline'
import { formatDateTime } from '@/lib/format'
import { Camera, KeyRound, Star, ImageIcon } from 'lucide-react'

/**
 * Étapes de mission :
 * - Provider : déclare in_progress / proof_uploaded (photo) / en_route.
 * - Client : voit les preuves horodatées, saisit le code de remise,
 *   confirme la livraison, puis laisse un avis après clôture.
 */
export function StepPanel({ mission }: { mission: Mission }) {
  const { user } = useAuth()
  const qc = useQueryClient()
  const toast = useToast()
  const online = useOnline()
  const [proofView, setProofView] = useState<string | null>(null)
  const isProvider = mission.provider.id === user?.id
  const isClient = mission.client.id === user?.id

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ['mission', mission.id] })
    qc.invalidateQueries({ queryKey: ['missions'] })
  }

  // --- Déclaration d'étape (provider) ---
  const [note, setNote] = useState('')
  const [proof, setProof] = useState<File | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  const declare = useMutation({
    mutationFn: (state: 'in_progress' | 'proof_uploaded' | 'en_route') =>
      apiService.declareStep(mission.id, { state, note: note || undefined, proof }),
    onSuccess: () => { setNote(''); setProof(null); invalidate(); toast('success', 'Étape enregistrée.') },
    onError: (e) => toast('error', e instanceof ApiError ? e.message : 'Étape refusée.'),
  })

  // --- Code de remise (client) ---
  const [deliverCode, setDeliverCode] = useState('')
  const deliver = useMutation({
    mutationFn: () => apiService.deliver(mission.id, deliverCode.trim()),
    onSuccess: () => { invalidate(); toast('success', 'Livraison confirmée !') },
    onError: (e) => toast('error', e instanceof ApiError ? e.message : 'Code incorrect.'),
  })

  // --- Avis (client, après clôture) ---
  const [reviewOpen, setReviewOpen] = useState(false)
  const [rating, setRating] = useState(5)
  const [comment, setComment] = useState('')
  const review = useMutation({
    mutationFn: () => apiService.submitReview(mission.id, { rating, comment: comment || undefined }),
    onSuccess: () => { setReviewOpen(false); toast('success', 'Merci pour votre avis !') },
    onError: (e) => toast('error', e instanceof ApiError ? e.message : 'Avis non enregistré.'),
  })

  const state = mission.state
  // Transitions autorisées côté provider (miroir de la machine à états serveur)
  const canDeclare: Partial<Record<MissionState, { state: 'in_progress' | 'proof_uploaded' | 'en_route'; label: string; needsPhoto?: boolean }[]>> = {
    assigned: [{ state: 'in_progress', label: 'Démarrer la mission' }],
    in_progress: [
      { state: 'proof_uploaded', label: 'Déposer une preuve photo', needsPhoto: true },
      { state: 'en_route', label: 'Je suis en route' },
    ],
    proof_uploaded: [{ state: 'en_route', label: 'Je suis en route' }],
  }
  const nextSteps = isProvider ? (canDeclare[state] ?? []) : []
  const canDeliver = isClient && ['en_route', 'proof_uploaded', 'in_progress'].includes(state)
  const canReview = isClient && state === 'confirmed'

  const submitStep = (e: FormEvent) => {
    e.preventDefault()
    const target = nextSteps[0]
    if (!target) return
    if (!online) {
      toast('error', 'Vous êtes hors connexion — l\u2019étape n\u2019a pas pu être enregistrée.')
      return
    }
    declare.mutate(target.state)
  }

  return (
    <div className="space-y-4">
      {/* Preuves déposées */}
      {mission.steps.length > 0 && (
        <Card className="p-5">
          <h2 className="font-display text-lg font-bold text-encre-900">Suivi des étapes</h2>
          <ul className="mt-3 space-y-3">
            {mission.steps.map((s) => (
              <li key={s.id} className="flex gap-3 rounded-xl border border-sable-200 p-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-nuit-50 text-nuit-900">
                  {s.state === 'proof_uploaded' ? <ImageIcon className="h-4 w-4" aria-hidden="true" /> : <Camera className="h-4 w-4" aria-hidden="true" />}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-encre-900">
                    {s.state === 'in_progress' ? 'Travail commencé' : s.state === 'proof_uploaded' ? 'Preuve photo déposée' : 'En route vers la livraison'}
                  </p>
                  <p className="text-xs text-encre-400">{formatDateTime(s.created_at)}</p>
                  {s.note && <p className="mt-1 text-sm text-encre-600">{s.note}</p>}
                  {s.proof_url && (
                    <button
                      type="button"
                      onClick={() => setProofView(s.proof_url!)}
                      className="mt-1 inline-flex items-center gap-1 text-xs font-bold text-nuit-900 underline"
                    >
                      <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" /> Voir la preuve
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {/* Déclaration d'étape — provider */}
      {nextSteps.length > 0 && (
        <Card className="p-5">
          <h2 className="font-display text-lg font-bold text-encre-900">Déclarer une étape</h2>
          <form onSubmit={submitStep} className="mt-3 space-y-3">
            <Input
              label="Note (optionnel)"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Ex. Fondations coulées, photos jointes…"
              maxLength={280}
            />
            <div>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                className="sr-only"
                aria-label="Photo de preuve"
                onChange={(e) => setProof(e.target.files?.[0] ?? null)}
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                icon={<Camera className="h-4 w-4" aria-hidden="true" />}
                onClick={() => fileRef.current?.click()}
              >
                {proof ? proof.name : 'Joindre une photo'}
              </Button>
              {nextSteps[0]?.needsPhoto && !proof && (
                <p className="mt-1 text-xs font-semibold text-argile-600">Une photo est requise pour cette étape.</p>
              )}
            </div>
            <div className="flex flex-col gap-2">
              {nextSteps.map((s) => (
                <Button
                  key={s.state}
                  type={s === nextSteps[0] ? 'submit' : 'button'}
                  variant={s === nextSteps[0] ? 'primary' : 'outline'}
                  loading={declare.isPending}
                  disabled={!online || (s.needsPhoto && !proof)}
                  onClick={s === nextSteps[0] ? undefined : () => (online ? declare.mutate(s.state) : toast('error', 'Hors connexion — action impossible.'))}
                >
                  {s.label}
                </Button>
              ))}
            </div>
          </form>
        </Card>
      )}

      {/* Code de remise + confirmation livraison — client */}
      {canDeliver && (
        <Card className="border-palme-500/30 p-5">
          <h2 className="flex items-center gap-2 font-display text-lg font-bold text-encre-900">
            <KeyRound className="h-5 w-5 text-palme-500" aria-hidden="true" /> Validation de la livraison
          </h2>
          <p className="mt-1 text-sm text-encre-600">
            Quand l'intervenant arrive, demande-lui le <strong>code de remise à usage unique</strong> et saisissez-le ici.
          </p>
          {mission.delivery_code && (
            <p className="mt-3 rounded-xl bg-sable-100 px-4 py-3 text-center font-mono text-2xl font-bold tracking-[0.3em] text-nuit-900">
              {mission.delivery_code}
            </p>
          )}
          <form
            className="mt-3 flex gap-2"
            onSubmit={(e: FormEvent) => { e.preventDefault(); if (!online) { toast('error', 'Hors connexion — code non envoyé.'); return } deliver.mutate() }}
          >
            <label htmlFor="deliver-code" className="sr-only">Code de remise</label>
            <input
              id="deliver-code"
              size={6}
              inputMode="numeric"
              autoComplete="one-time-code"
              value={deliverCode}
              onChange={(e) => setDeliverCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
              placeholder="Code à 6 chiffres"
              className="min-h-12 min-w-0 flex-1 rounded-2xl border border-sable-200 bg-sable-50 px-4 text-center font-mono text-lg tracking-widest text-encre-900 focus:border-nuit-900 focus:outline-none focus:ring-2 focus:ring-nuit-900/20"
            />
            <Button type="submit" className="shrink-0" loading={deliver.isPending} disabled={!online || deliverCode.length !== 6}>
              Confirmer
            </Button>
          </form>
        </Card>
      )}

      {/* Adresse exacte — révélée uniquement si l'API la renvoie (provider choisi) */}
      {mission.request.exact_address && isProvider && (
        <Card className="p-5">
          <h2 className="font-display text-lg font-bold text-encre-900">Adresse de la mission</h2>
          <p className="mt-2 rounded-xl bg-palme-50 px-4 py-3 text-sm font-semibold text-palme-600">
            {mission.request.exact_address}
          </p>
          <p className="mt-1 text-xs text-encre-400">Visible uniquement pour l'intervenant choisi.</p>
        </Card>
      )}

      {/* Avis — client après clôture */}
      {canReview && (
        <Card className="p-5">
          <h2 className="font-display text-lg font-bold text-encre-900">Votre avis</h2>
          <p className="mt-1 text-sm text-encre-600">La mission est clôturée. Comment s'est passé le travail ?</p>
          {!reviewOpen ? (
            <Button variant="outline" className="mt-3" icon={<Star className="h-4 w-4" />} onClick={() => setReviewOpen(true)}>
              Laisser un avis
            </Button>
          ) : (
            <form
              className="mt-3 space-y-3"
              onSubmit={(e: FormEvent) => { e.preventDefault(); if (!online) { toast('error', 'Hors connexion — avis non envoyé.'); return } review.mutate() }}
            >
              <fieldset>
                <legend className="text-sm font-bold text-encre-900">Note</legend>
                <div className="mt-2 flex gap-1" role="radiogroup" aria-label="Note de 1 à 5">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      role="radio"
                      aria-checked={rating === n}
                      aria-label={`${n} étoile${n > 1 ? 's' : ''}`}
                      onClick={() => setRating(n)}
                      className="min-h-11 min-w-11 rounded-xl text-2xl transition-transform hover:scale-110"
                    >
                      <Star className={`h-7 w-7 ${n <= rating ? 'fill-soleil-500 text-soleil-500' : 'text-sable-200'}`} aria-hidden="true" />
                    </button>
                  ))}
                </div>
              </fieldset>
              <Input
                label="Commentaire (optionnel)"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Ponctualité, qualité…"
                maxLength={500}
              />
              <div className="flex gap-3">
                <Button type="button" variant="outline" className="flex-1" onClick={() => setReviewOpen(false)}>Annuler</Button>
                <Button type="submit" className="flex-1" loading={review.isPending} disabled={!online}>Envoyer l'avis</Button>
              </div>
            </form>
          )}
        </Card>
      )}

      {/* Aperçu photo de preuve */}
      <Modal open={proofView !== null} onClose={() => setProofView(null)} title="Preuve photo">
        {proofView && (
          <img src={proofView} alt="Preuve photo déposée par l'intervenant" className="w-full rounded-xl" />
        )}
        <p className="mt-2 text-center text-xs text-encre-400">Photo horodatée déposée lors de l'étape.</p>
      </Modal>
    </div>
  )
}
