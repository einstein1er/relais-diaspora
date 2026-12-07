import type { MissionState } from '@/api/types'
import { Check } from 'lucide-react'

const steps: { key: MissionState; label: string }[] = [
  { key: 'assigned', label: 'Mission attribuée' },
  { key: 'in_progress', label: 'Travail en cours' },
  { key: 'proof_uploaded', label: 'Preuve déposée' },
  { key: 'en_route', label: 'En route' },
  { key: 'delivered', label: 'Livrée' },
  { key: 'confirmed', label: 'Confirmée par le client' },
]

const order: MissionState[] = ['assigned', 'in_progress', 'proof_uploaded', 'en_route', 'delivered', 'confirmed']

/** Frise verticale temps réel des états de mission. */
export function Timeline({ state }: { state: MissionState }) {
  const currentIdx = order.indexOf(state)
  const cancelled = state === 'cancelled'

  return (
    <ol className="relative space-y-0" aria-label="Étapes de la mission">
      {steps.map((s, i) => {
        const done = !cancelled && i <= currentIdx
        const current = !cancelled && i === currentIdx
        return (
          <li key={s.key} className="relative flex gap-4 pb-6 last:pb-0">
            {i < steps.length - 1 && (
              <span
                className={`absolute left-[15px] top-8 h-[calc(100%-2rem)] w-0.5 ${done ? 'bg-palme-500' : 'bg-sable-200'}`}
                aria-hidden="true"
              />
            )}
            <span
              className={`z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 text-xs font-bold transition-colors ${
                done ? 'border-palme-500 bg-palme-500 text-white' : 'border-sable-200 bg-white text-encre-400'
              } ${current ? 'ring-4 ring-palme-500/20' : ''}`}
              aria-current={current ? 'step' : undefined}
            >
              {done ? <Check className="h-4 w-4" aria-hidden="true" /> : i + 1}
            </span>
            <div className="pt-1">
              <p className={`text-sm font-bold ${done ? 'text-encre-900' : 'text-encre-400'}`}>{s.label}</p>
            </div>
          </li>
        )
      })}
      {cancelled && (
        <li className="flex items-center gap-3 rounded-xl bg-argile-50 px-4 py-3 text-sm font-semibold text-argile-600">
          Mission annulée
        </li>
      )}
    </ol>
  )
}
