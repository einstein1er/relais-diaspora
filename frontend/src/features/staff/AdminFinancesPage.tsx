import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiService, ApiError } from '@/api'
import { Card } from '@/components/Card'
import { Button } from '@/components/Button'
import { Badge } from '@/components/Badge'
import { ListSkeleton, ErrorState } from '@/components/States'
import { useToast } from '@/components/Toast'
import { formatXof, timeAgo } from '@/lib/format'
import { Wallet as WalletIcon, Landmark, ArrowDownToLine, Check, X } from 'lucide-react'

/** Finances admin — résumé des flux + validation des retraits. */
export default function AdminFinancesPage() {
  const qc = useQueryClient()
  const toast = useToast()
  const summaryQ = useQuery({ queryKey: ['finance-summary'], queryFn: () => apiService.getFinanceSummary() })
  const withdrawalsQ = useQuery({ queryKey: ['admin-withdrawals'], queryFn: () => apiService.listWithdrawals() })

  const decide = useMutation({
    mutationFn: ({ id, decision }: { id: number; decision: 'paid' | 'rejected' }) => apiService.decideWithdrawal(id, decision),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-withdrawals'] })
      qc.invalidateQueries({ queryKey: ['finance-summary'] })
      toast('success', 'Retrait traité.')
    },
    onError: (e) => toast('error', e instanceof ApiError ? e.message : 'Action impossible.'),
  })

  if (summaryQ.isLoading || withdrawalsQ.isLoading) return <ListSkeleton rows={4} />
  if (summaryQ.isError || withdrawalsQ.isError) return <ErrorState onRetry={() => { summaryQ.refetch(); withdrawalsQ.refetch() }} />

  const s = summaryQ.data!
  const pending = (withdrawalsQ.data ?? []).filter((w) => w.status === 'pending')

  const stats = [
    { label: 'Total encaissé', value: s.total_collected_xof, icon: Landmark, cls: 'text-palme-600' },
    { label: 'Commissions plateforme', value: s.platform_commission_xof, icon: WalletIcon, cls: 'text-nuit-700' },
    { label: 'Net versé aux intervenants', value: s.provider_net_xof, icon: ArrowDownToLine, cls: 'text-palme-700' },
    { label: 'Retraits en attente', value: s.pending_withdrawals_xof, icon: ArrowDownToLine, cls: 'text-soleil-600' },
    { label: 'Retraits payés', value: s.completed_withdrawals_xof, icon: Check, cls: 'text-encre-600' },
  ]

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-encre-900">Finances</h1>
        <p className="text-sm text-encre-600">Flux de paiement, commissions et retraits — réservé à l'administrateur.</p>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {stats.map((st) => {
          const Icon = st.icon
          return (
            <Card key={st.label} className="p-4">
              <span className={`flex h-9 w-9 items-center justify-center rounded-xl bg-sable-100 ${st.cls}`}>
                <Icon className="h-4 w-4" aria-hidden="true" />
              </span>
              <p className="mt-2 font-display text-lg font-bold text-encre-900">{formatXof(st.value)}</p>
              <p className="text-xs font-semibold text-encre-500">{st.label}</p>
            </Card>
          )
        })}
      </div>

      <Card className="p-0">
        <h2 className="border-b border-sable-100 px-5 py-4 font-display text-lg font-bold text-encre-900">
          Retraits à traiter {pending.length > 0 && <Badge tone="soleil">{pending.length}</Badge>}
        </h2>
        {(withdrawalsQ.data ?? []).length === 0 ? (
          <p className="p-6 text-center text-sm text-encre-400">Aucune demande de retrait.</p>
        ) : (
          <ul className="divide-y divide-sable-100">
            {(withdrawalsQ.data ?? []).map((w) => (
              <li key={w.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
                <div className="min-w-0">
                  <p className="text-sm font-bold text-encre-900">{w.pseudo} — {formatXof(w.amount_xof)}</p>
                  <p className="text-xs text-encre-400">{timeAgo(w.created_at)}{w.note ? ` · ${w.note}` : ''}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge tone={w.status === 'paid' ? 'palme' : w.status === 'pending' ? 'soleil' : 'argile'}>
                    {w.status === 'paid' ? 'Payé' : w.status === 'pending' ? 'En attente' : 'Refusé'}
                  </Badge>
                  {w.status === 'pending' && (
                    <>
                      <Button size="sm" icon={<Check className="h-4 w-4" />} loading={decide.isPending} onClick={() => decide.mutate({ id: w.id, decision: 'paid' })}>
                        Payer
                      </Button>
                      <Button size="sm" variant="outline" icon={<X className="h-4 w-4" />} loading={decide.isPending} onClick={() => decide.mutate({ id: w.id, decision: 'rejected' })}>
                        Refuser
                      </Button>
                    </>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  )
}
