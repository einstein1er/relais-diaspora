import { useEffect, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiService, ApiError } from '@/api'
import { Card } from '@/components/Card'
import { Button } from '@/components/Button'
import { Input } from '@/components/Input'
import { useToast } from '@/components/Toast'
import { Settings2, Save, Percent, CalendarClock } from 'lucide-react'
import { formatDate } from '@/lib/format'

const KEYS = {
  disputeDelayHours: 'relais_setting_dispute_delay_hours',
  recurrenceThreshold: 'relais_setting_recurrence_threshold',
} as const

function CommissionsCard() {
  const qc = useQueryClient()
  const toast = useToast()
  const q = useQuery({ queryKey: ['commissions'], queryFn: () => apiService.getCommissions() })
  const [platform, setPlatform] = useState<string | null>(null)
  const [provider, setProvider] = useState<string | null>(null)
  const plat = platform ?? String(q.data?.platform_pct ?? '')
  const prov = provider ?? String(q.data?.provider_pct ?? '')

  const save = useMutation({
    mutationFn: () => apiService.updateCommissions({ platform_pct: Number(plat), provider_pct: Number(prov) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['commissions'] })
      toast('success', 'Taux de commissions enregistrés.')
    },
    onError: (e) => toast('error', e instanceof ApiError ? e.message : 'Enregistrement impossible.'),
  })

  return (
    <Card className="p-5">
      <h2 className="flex items-center gap-2 font-display text-lg font-bold text-encre-900">
        <Percent className="h-5 w-5 text-nuit-900" aria-hidden="true" /> Commissions (CDC §14)
      </h2>
      <p className="mt-1 text-xs text-encre-500">Taux appliqués à chaque paiement — le reste revient au client/intervenant selon la règle métier.</p>
      <form
        className="mt-4 grid grid-cols-2 gap-3"
        onSubmit={(e) => { e.preventDefault(); save.mutate() }}
      >
        <Input label="Commission plateforme (%)" type="number" min="0" max="50" value={plat} onChange={(e) => setPlatform(e.target.value)} />
        <Input label="Part de l'intervenant (%)" type="number" min="0" max="50" value={prov} onChange={(e) => setProvider(e.target.value)} />
        <Button type="submit" className="col-span-2" icon={<Save className="h-4 w-4" aria-hidden="true" />} loading={save.isPending}>Enregistrer</Button>
      </form>
    </Card>
  )
}

function SubscriptionCard() {
  const qc = useQueryClient()
  const toast = useToast()
  const q = useQuery({ queryKey: ['subscription'], queryFn: () => apiService.getSubscription() })
  const renew = useMutation({
    mutationFn: () => apiService.renewSubscription(),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['subscription'] })
      toast('success', 'Abonnement renouvelé pour 30 jours.')
    },
    onError: (e) => toast('error', e instanceof ApiError ? e.message : 'Renouvellement impossible.'),
  })

  const sub = q.data
  const [daysLeft, setDaysLeft] = useState<number | null>(null)
  useEffect(() => {
    if (!sub) return
    const t = setTimeout(() => {
      setDaysLeft(Math.max(0, Math.ceil((new Date(sub.ends_at).getTime() - Date.now()) / 864e5)))
    }, 0)
    return () => clearTimeout(t)
  }, [sub])

  return (
    <Card className="p-5">
      <h2 className="flex items-center gap-2 font-display text-lg font-bold text-encre-900">
        <CalendarClock className="h-5 w-5 text-nuit-900" aria-hidden="true" /> Abonnement (essai 15 j)
      </h2>
      {sub && (
        <dl className="mt-3 space-y-2 text-sm">
          <div className="flex justify-between"><dt className="text-encre-600">Statut</dt><dd className="font-bold capitalize">{sub.status}</dd></div>
          <div className="flex justify-between"><dt className="text-encre-600">Début</dt><dd className="font-bold">{formatDate(sub.started_at)}</dd></div>
          <div className="flex justify-between"><dt className="text-encre-600">Fin</dt><dd className="font-bold">{formatDate(sub.ends_at)}</dd></div>
          <div className="flex justify-between"><dt className="text-encre-600">Jours restants</dt><dd className={`font-bold ${daysLeft !== null && daysLeft <= 3 ? 'text-argile-600' : ''}`}>{daysLeft} j</dd></div>
        </dl>
      )}
      <Button size="sm" className="mt-4" onClick={() => renew.mutate()} loading={renew.isPending}>
        Renouveler / modifier (30 j)
      </Button>
    </Card>
  )
}

/**
 * Paramètres administrateur : seuil de récidive et délai de litige.
 * Commissions et abonnement branchés sur l'API (mock).
 */
export default function AdminSettingsPage() {
  const toast = useToast()
  const [disputeDelay, setDisputeDelay] = useState(() => localStorage.getItem(KEYS.disputeDelayHours) ?? '72')
  const [threshold, setThreshold] = useState(() => localStorage.getItem(KEYS.recurrenceThreshold) ?? '3')

  const save = (e: React.FormEvent) => {
    e.preventDefault()
    localStorage.setItem(KEYS.disputeDelayHours, disputeDelay)
    localStorage.setItem(KEYS.recurrenceThreshold, threshold)
    toast('success', 'Paramètres enregistrés.')
  }

  return (
    <div className="mx-auto max-w-lg space-y-5">
      <div>
        <h1 className="font-display text-2xl font-bold text-encre-900">Paramètres</h1>
        <p className="text-sm text-encre-600">Configuration de la plateforme — réservé à l'administrateur.</p>
      </div>

      <CommissionsCard />
      <SubscriptionCard />

      <Card className="p-5">
        <h2 className="flex items-center gap-2 font-display text-lg font-bold text-encre-900">
          <Settings2 className="h-5 w-5 text-nuit-900" aria-hidden="true" /> Règles de la plateforme
        </h2>
        <form onSubmit={save} className="mt-4 space-y-4">
          <Input
            label="Délai de litige (heures)"
            type="number"
            min="1"
            value={disputeDelay}
            onChange={(e) => setDisputeDelay(e.target.value)}
            hint="Un litige peut être ouvert depuis « séquestré » ou après ce délai en « attente de confirmation »."
          />
          <Input
            label="Seuil de récidive (alertes)"
            type="number"
            min="1"
            value={threshold}
            onChange={(e) => setThreshold(e.target.value)}
            hint="Nombre d'alertes avant restriction automatique du compte."
          />
          <Button type="submit" icon={<Save className="h-4 w-4" aria-hidden="true" />}>Enregistrer</Button>
        </form>
      </Card>

      <Card className="p-5">
        <h2 className="font-display text-lg font-bold text-encre-900">À propos</h2>
        <dl className="mt-3 space-y-2 text-sm">
          <div className="flex justify-between"><dt className="text-encre-600">Version</dt><dd className="font-bold">0.1.0 (PWA)</dd></div>
          <div className="flex justify-between"><dt className="text-encre-600">Mode données</dt><dd className="font-bold">{import.meta.env.VITE_USE_MOCKS === 'true' ? 'Simulées' : 'API réelle'}</dd></div>
          <div className="flex justify-between"><dt className="text-encre-600">Argent</dt><dd className="font-bold">100 % simulé</dd></div>
        </dl>
      </Card>
    </div>
  )
}
