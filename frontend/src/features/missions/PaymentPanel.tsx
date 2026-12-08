import { useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiService, ApiError, USE_MOCKS, type Mission } from '@/api'
import { Card } from '@/components/Card'
import { Button } from '@/components/Button'
import { Input } from '@/components/Input'
import { Modal } from '@/components/Modal'
import { PaymentBadge } from '@/components/StatusBadge'
import { useToast } from '@/components/Toast'
import { useAuth } from '@/lib/auth'
import { useOnline } from '@/lib/offline'
import { formatXof } from '@/lib/format'
import { ShieldCheck, Scale, Landmark } from 'lucide-react'

/**
 * Paiement simulé — la machine à états vient toujours du serveur :
 * initié → attente de fonds → séquestré → versement envoyé →
 * attente confirmation → clôturé. On n'affiche que les actions autorisées.
 */
export function PaymentPanel({ mission }: { mission: Mission }) {
  const { user } = useAuth()
  const qc = useQueryClient()
  const toast = useToast()
  const online = useOnline()
  const { data: commissions } = useQuery({
    queryKey: ['commissions'],
    queryFn: () => apiService.getCommissions(),
    staleTime: 60_000,
  })
  const [showDispute, setShowDispute] = useState(false)
  const [showOtp, setShowOtp] = useState(false)
  const [disputeReason, setDisputeReason] = useState('')
  const [otp, setOtp] = useState('')

  const isClient = mission.client.id === user?.id
  const isProvider = mission.provider.id === user?.id
  const pay = mission.payment
  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ['mission', mission.id] })
    qc.invalidateQueries({ queryKey: ['missions'] })
  }

  const createPay = useMutation({
    mutationFn: () => apiService.createPayment({ mission_id: mission.id, idempotency_key: crypto.randomUUID() }),
    onSuccess: () => { invalidate(); toast('success', 'Paiement initié.') },
    onError: (e) => toast('error', e instanceof ApiError ? e.message : 'Paiement impossible.'),
  })
  const simulate = useMutation({
    mutationFn: (outcome: 'success' | 'failure' | 'late') => apiService.simulatePayment(pay!.id, outcome),
    onSuccess: invalidate,
    onError: (e) => toast('error', e instanceof ApiError ? e.message : 'Simulation impossible.'),
  })
  const confirm = useMutation({
    mutationFn: () => apiService.confirmPayment(pay!.id, { otp }),
    onSuccess: () => { invalidate(); setShowOtp(false); toast('success', 'Mission clôturée. Merci !') },
    onError: (e) => toast('error', e instanceof ApiError ? e.message : 'Confirmation impossible.'),
  })
  const dispute = useMutation({
    mutationFn: () => apiService.disputePayment(pay!.id, { reason: disputeReason.trim() }),
    onSuccess: () => { invalidate(); setShowDispute(false); toast('info', 'Litige ouvert — le responsable va examiner les preuves.') },
    onError: (e) => toast('error', e instanceof ApiError ? e.message : 'Litige impossible.'),
  })

  // Écritures suspendues hors connexion (argent sensible : jamais de file d'attente).
  const guard = () => {
    if (!online) {
      toast('error', 'Vous êtes hors connexion — cette action de paiement est suspendue.')
      return false
    }
    return true
  }

  const canPay = isClient && !pay && ['assigned', 'in_progress'].includes(mission.state)
  const canDispute = pay && (pay.state === 'escrowed' || pay.state === 'awaiting_confirmation')
  // Double confirmation (CDC §04.B) : le client valide la remise (code de
  // livraison), puis l'intervenant confirme la réception des fonds (OTP).
  // « séquestré » = fonds bloqués en attendant la confirmation.
  // En démo le flux saute directement de séquestré à clôturé après OTP.
  const canConfirm = (isClient || isProvider) && pay && (pay.state === 'awaiting_confirmation' || pay.state === 'escrowed')

  return (
    <Card className="p-5">
      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-2 font-display text-lg font-bold text-encre-900">
          <Landmark className="h-5 w-5 text-nuit-900" aria-hidden="true" /> Paiement
        </h2>
        {pay && <PaymentBadge state={pay.state} />}
      </div>

      {!pay ? (
        <div className="mt-3">
          <p className="text-sm text-encre-600">
            Montant convenu : <strong className="text-encre-900">{formatXof(mission.offer.price_xof)}</strong>
          </p>
          {canPay ? (
            <>
              <Button className="mt-4 w-full" loading={createPay.isPending} disabled={!online} onClick={() => guard() && createPay.mutate()}>
                Sécuriser le paiement
              </Button>
              <p className="mt-2 flex items-center gap-1.5 text-xs text-encre-400">
                <ShieldCheck className="h-3.5 w-3.5 text-palme-500" aria-hidden="true" />
                L'argent est séquestré et versé à l'intervenant uniquement après votre confirmation.
              </p>
            </>
          ) : (
            <p className="mt-3 text-sm text-encre-400">Le paiement s'ouvrira à l'attribution de la mission.</p>
          )}
        </div>
      ) : (
        <div className="mt-3 space-y-3">
          <dl className="rounded-xl bg-sable-100 p-4 text-sm">
            <div className="flex justify-between">
              <dt className="text-encre-600">Montant</dt>
              <dd className="font-bold text-encre-900">{formatXof(pay.amount_xof)}</dd>
            </div>
            {commissions && (
              <>
                <div className="mt-1 flex justify-between">
                  <dt className="text-encre-600">Commission plateforme ({commissions.platform_pct} %)</dt>
                  <dd className="font-semibold text-encre-700">−{formatXof(Math.round((pay.amount_xof * commissions.platform_pct) / 100))}</dd>
                </div>
                <div className="mt-1 flex justify-between">
                  <dt className="text-encre-600">Part contractuelle intervenant ({commissions.provider_pct} %)</dt>
                  <dd className="font-semibold text-encre-700">{formatXof(Math.round((pay.amount_xof * commissions.provider_pct) / 100))}</dd>
                </div>
                <div className="mt-1 flex justify-between border-t border-sable-200 pt-1.5">
                  <dt className="font-bold text-encre-900">Net versé à l'intervenant</dt>
                  <dd className="font-bold text-palme-700">
                    {formatXof(pay.amount_xof - Math.round((pay.amount_xof * commissions.platform_pct) / 100))}
                  </dd>
                </div>
              </>
            )}
            <div className="mt-1 flex justify-between">
              <dt className="text-encre-600">État</dt>
              <dd className="font-bold capitalize">{pay.state.replace(/_/g, ' ')}</dd>
            </div>
            {pay.dispute_reason && (
              <div className="mt-2 border-t border-sable-200 pt-2">
                <dt className="text-encre-600">Motif du litige</dt>
                <dd className="font-semibold text-argile-600">{pay.dispute_reason}</dd>
              </div>
            )}
          </dl>

          {/* Machine à états — boutons selon l'état courant uniquement */}
          {USE_MOCKS && (pay.state === 'initiated' || pay.state === 'awaiting_funds') && (
            <div className="rounded-xl border border-dashed border-sable-300 p-3">
              <p className="mb-2 text-xs font-bold uppercase tracking-wide text-encre-400">Simulation (démo)</p>
              <div className="flex gap-2">
                <Button size="sm" variant="secondary" className="flex-1" loading={simulate.isPending} disabled={!online} onClick={() => guard() && simulate.mutate('success')}>
                  Fonds reçus
                </Button>
                <Button size="sm" variant="outline" className="flex-1" loading={simulate.isPending} disabled={!online} onClick={() => guard() && simulate.mutate('late')}>
                  Fonds tardifs
                </Button>
              </div>
            </div>
          )}

          {canConfirm && (
            <Button className="w-full" disabled={!online} onClick={() => setShowOtp(true)}>
              {isProvider ? 'Confirmer la réception des fonds' : 'Confirmer la clôture'}
            </Button>
          )}

          {canDispute && (
            <Button variant="outline" className="w-full" icon={<Scale className="h-4 w-4" />} onClick={() => setShowDispute(true)}>
              Signaler un litige
            </Button>
          )}

          {pay.state === 'closed' && (
            <p className="rounded-xl bg-palme-50 px-4 py-3 text-sm font-semibold text-palme-600">
              Mission clôturée — le versement a été effectué.
            </p>
          )}
          {pay.state === 'disputed' && (
            <p className="rounded-xl bg-argile-50 px-4 py-3 text-sm font-semibold text-argile-600">
              Litige en cours d'examen par le responsable.
            </p>
          )}
          {pay.state === 'refunded' && (
            <p className="rounded-xl bg-sable-100 px-4 py-3 text-sm font-semibold text-encre-600">
              Litige résolu : remboursement effectué.
            </p>
          )}
        </div>
      )}

      {/* Modale litige */}
      <Modal open={showDispute} onClose={() => setShowDispute(false)} title="Ouvrir un litige">
        <p className="text-sm text-encre-600">
          Décrivez le problème (preuve non conforme, travail incomplet…). Le responsable examinera les photos et le suivi avant de trancher :
          <strong> verser</strong> à l'intervenant ou <strong>rembourser</strong>.
        </p>
        <form
          className="mt-4 space-y-3"
          onSubmit={(e: FormEvent) => { e.preventDefault(); if (disputeReason.trim().length >= 10) dispute.mutate() }}
        >
          <label htmlFor="dispute-reason" className="text-sm font-bold text-encre-900">Motif du litige</label>
          <textarea
            id="dispute-reason"
            value={disputeReason}
            onChange={(e) => setDisputeReason(e.target.value)}
            rows={4}
            minLength={10}
            required
            placeholder="Ex. La livraison ne correspond pas à la liste d'articles…"
            className="w-full rounded-xl border border-sable-200 bg-sable-50 px-4 py-3 text-sm text-encre-900 placeholder:text-encre-400 focus:border-nuit-900 focus:outline-none focus:ring-2 focus:ring-nuit-900/20"
          />
          <div className="flex gap-3">
            <Button type="button" variant="outline" className="flex-1" onClick={() => setShowDispute(false)}>Annuler</Button>
            <Button type="submit" variant="danger" className="flex-1" loading={dispute.isPending} disabled={!online || disputeReason.trim().length < 10}>
              Ouvrir le litige
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modale OTP de confirmation */}
      <Modal open={showOtp} onClose={() => setShowOtp(false)} title="Confirmer la clôture">
        <p className="text-sm text-encre-600">
          {isProvider
            ? 'Le client a validé la remise. Saisissez le code à 6 chiffres reçu pour confirmer la réception des fonds et clôturer la mission.'
            : 'Saisissez le code à 6 chiffres reçu pour valider la fin de la mission et déclencher le versement.'}
          {USE_MOCKS && <span className="mt-1 block font-bold text-nuit-900">Démo : code 123456 accepté.</span>}
        </p>
        <form
          className="mt-4 space-y-3"
          onSubmit={(e: FormEvent) => { e.preventDefault(); confirm.mutate() }}
        >
          <Input
            label="Code de confirmation"
            inputMode="numeric"
            autoComplete="one-time-code"
            value={otp}
            onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
            placeholder="••••••"
            required
          />
          <div className="flex gap-3">
            <Button type="button" variant="outline" className="flex-1" onClick={() => setShowOtp(false)}>Annuler</Button>
            <Button type="submit" className="flex-1" loading={confirm.isPending} disabled={!online || otp.length !== 6}>
              Valider
            </Button>
          </div>
        </form>
      </Modal>
    </Card>
  )
}
