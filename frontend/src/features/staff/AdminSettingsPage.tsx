import { useState } from 'react'
import { Card } from '@/components/Card'
import { Button } from '@/components/Button'
import { Input } from '@/components/Input'
import { useToast } from '@/components/Toast'
import { Settings2, Save } from 'lucide-react'

const KEYS = {
  disputeDelayHours: 'relais_setting_dispute_delay_hours',
  recurrenceThreshold: 'relais_setting_recurrence_threshold',
} as const

/**
 * Paramètres administrateur : seuil de récidive et délai de litige.
 * TODO back : brancher sur GET/PUT /admin/settings quand l'endpoint existera.
 * En attendant, persistés en localStorage.
 */
export default function AdminSettingsPage() {
  const toast = useToast()
  // Initialisation paresseuse depuis localStorage (évite un setState dans un effet).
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
