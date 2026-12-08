import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiService, ApiError } from '@/api'
import type { VehicleTariff, VehicleType } from '@/api/types'
import { Card } from '@/components/Card'
import { Button } from '@/components/Button'
import { Input } from '@/components/Input'
import { ListSkeleton, ErrorState } from '@/components/States'
import { useToast } from '@/components/Toast'
import { formatXof, formatDate } from '@/lib/format'
import { Car, Save, History } from 'lucide-react'

function TariffCard({ tariff }: { tariff: VehicleTariff }) {
  const qc = useQueryClient()
  const toast = useToast()
  const [pickup, setPickup] = useState(String(tariff.pickup_applied))
  const [perkm, setPerkm] = useState(String(tariff.perkm_applied))

  const save = useMutation({
    mutationFn: () =>
      apiService.updateTariff(tariff.vehicle, {
        pickup_applied: Number(pickup),
        perkm_applied: Number(perkm),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['tariffs'] })
      qc.invalidateQueries({ queryKey: ['tariff-history'] })
      toast('success', `Tarifs ${tariff.label} enregistrés.`)
    },
    onError: (e) => toast('error', e instanceof ApiError ? e.message : 'Enregistrement impossible.'),
  })

  const toggle = useMutation({
    mutationFn: (enabled: boolean) => apiService.updateTariff(tariff.vehicle, { enabled }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['tariffs'] })
      qc.invalidateQueries({ queryKey: ['tariff-history'] })
      toast('success', `${tariff.label} ${tariff.enabled ? 'désactivé' : 'activé'}.`)
    },
    onError: (e) => toast('error', e instanceof ApiError ? e.message : 'Action impossible.'),
  })

  const dirty = Number(pickup) !== tariff.pickup_applied || Number(perkm) !== tariff.perkm_applied

  return (
    <Card className={`p-5 ${tariff.enabled ? '' : 'opacity-60'}`}>
      <div className="flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 font-display text-lg font-bold text-encre-900">
          <Car className="h-5 w-5 text-nuit-900" aria-hidden="true" /> {tariff.label}
        </h2>
        <label className="flex cursor-pointer items-center gap-2 text-sm font-bold text-encre-700">
          <input
            type="checkbox"
            checked={tariff.enabled}
            disabled={toggle.isPending}
            onChange={(e) => toggle.mutate(e.target.checked)}
            className="h-4 w-4 accent-nuit-900"
          />
          {tariff.enabled ? 'Activé' : 'Désactivé'}
        </label>
      </div>
      <p className="mt-1 text-xs text-encre-400">
        Fourchettes de référence : prise en charge {formatXof(tariff.pickup_min)}–{formatXof(tariff.pickup_max)} · {formatXof(tariff.perkm_min)}–{formatXof(tariff.perkm_max)}/km
      </p>
      <div className="mt-4 grid grid-cols-2 gap-3">
        <Input
          label="Prise en charge 1er km (FCFA)"
          type="number"
          min={tariff.pickup_min}
          max={tariff.pickup_max}
          value={pickup}
          onChange={(e) => setPickup(e.target.value)}
          hint={`Entre ${formatXof(tariff.pickup_min)} et ${formatXof(tariff.pickup_max)}`}
        />
        <Input
          label="Tarif par km suppl. (FCFA)"
          type="number"
          min={tariff.perkm_min}
          max={tariff.perkm_max}
          value={perkm}
          onChange={(e) => setPerkm(e.target.value)}
          hint={`Entre ${formatXof(tariff.perkm_min)} et ${formatXof(tariff.perkm_max)}`}
        />
      </div>
      <Button
        size="sm"
        className="mt-4"
        icon={<Save className="h-4 w-4" aria-hidden="true" />}
        loading={save.isPending}
        disabled={!dirty}
        onClick={() => save.mutate()}
      >
        Enregistrer
      </Button>
    </Card>
  )
}

const fieldLabel: Record<string, string> = {
  pickup_applied: 'Prise en charge',
  perkm_applied: 'Tarif / km',
  enabled: 'Activation',
}

/** Page admin « Tarification des courses » (CDC §13). */
export default function TariffsPage() {
  const tariffsQ = useQuery({ queryKey: ['tariffs'], queryFn: () => apiService.listTariffs() })
  const historyQ = useQuery({ queryKey: ['tariff-history'], queryFn: () => apiService.listTariffHistory() })

  if (tariffsQ.isLoading) return <ListSkeleton rows={3} />
  if (tariffsQ.isError) return <ErrorState onRetry={() => tariffsQ.refetch()} />

  const vehicleLabel = (v: VehicleType) => tariffsQ.data?.find((t) => t.vehicle === v)?.label ?? v

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-encre-900">Tarification des courses</h1>
        <p className="text-sm text-encre-600">
          Tarifs appliqués aux courses en véhicule — réservés à l'administrateur. Les fourchettes sont des valeurs de référence.
        </p>
      </div>

      <div className="space-y-4">
        {(tariffsQ.data ?? []).map((t) => (
          <TariffCard key={t.vehicle} tariff={t} />
        ))}
      </div>

      <Card className="p-5">
        <h2 className="flex items-center gap-2 font-display text-lg font-bold text-encre-900">
          <History className="h-5 w-5 text-nuit-900" aria-hidden="true" /> Historique des modifications
        </h2>
        {(historyQ.data ?? []).length === 0 ? (
          <p className="mt-3 text-sm text-encre-400">Aucune modification enregistrée.</p>
        ) : (
          <ul className="mt-3 divide-y divide-sable-100">
            {(historyQ.data ?? []).slice(0, 20).map((h, i) => (
              <li key={i} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                <div className="min-w-0">
                  <p className="font-semibold text-encre-900">{vehicleLabel(h.vehicle)} — {fieldLabel[h.field] ?? h.field}</p>
                  <p className="text-xs text-encre-400">{formatDate(h.at)} · par {h.by}</p>
                </div>
                <span className="shrink-0 font-bold text-encre-700">
                  {String(h.old_value)} → {String(h.new_value)}{h.field !== 'enabled' ? ' FCFA' : ''}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  )
}
