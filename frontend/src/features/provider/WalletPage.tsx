import { useMemo, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiService, ApiError, type WalletEntry } from '@/api'
import { useAuth } from '@/lib/auth'
import { Card } from '@/components/Card'
import { Button } from '@/components/Button'
import { Input } from '@/components/Input'
import { ListSkeleton, ErrorState, EmptyState } from '@/components/States'
import { useToast } from '@/components/Toast'
import { formatDate, formatXof, timeAgo } from '@/lib/format'
import { WalletScene } from '@/components/Illustrations'
import { Wallet as WalletIcon, ArrowDownToLine, TrendingUp, TrendingDown, Receipt, Search, ChevronRight } from 'lucide-react'

const kindMeta: Record<string, { label: string; icon: typeof TrendingUp; cls: string }> = {
  earning: { label: 'Prestation', icon: TrendingUp, cls: 'text-palme-600' },
  payment: { label: 'Paiement', icon: TrendingDown, cls: 'text-argile-600' },
  withdrawal: { label: 'Retrait', icon: ArrowDownToLine, cls: 'text-nuit-700' },
  commission: { label: 'Commission', icon: TrendingDown, cls: 'text-encre-500' },
}

const filters = [
  { id: 'all', label: 'Tout' },
  { id: 'payment', label: 'Paiements' },
  { id: 'earning', label: 'Prestations' },
  { id: 'withdrawal', label: 'Retraits' },
] as const

function EntryRow({ e, isProvider }: { e: WalletEntry; isProvider: boolean }) {
  const meta = kindMeta[e.kind] ?? kindMeta.commission
  const Icon = meta.icon
  const inner = (
    <>
      <div className="flex items-center gap-3">
        <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-sable-100 ${meta.cls}`}>
          <Icon className="h-4 w-4" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-bold text-encre-900">{e.label}</p>
          <p className="text-xs text-encre-400">
            {e.ref ? `${e.ref} · ` : ''}
            {formatDate(e.at)} ({timeAgo(e.at)})
            {e.actor ? ` · ${isProvider ? 'Client' : 'Intervenant'} : ${e.actor}` : ''}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <span className={`text-sm font-bold ${e.amount_xof >= 0 ? 'text-palme-600' : 'text-encre-700'}`}>
            {e.amount_xof >= 0 ? '+' : ''}{formatXof(e.amount_xof)}
          </span>
          {e.link && <ChevronRight className="h-4 w-4 text-encre-300" aria-hidden="true" />}
        </div>
      </div>
      {e.gross_xof != null && (
        <dl className="mt-2 ml-12 grid grid-cols-3 gap-2 rounded-xl bg-sable-50 px-3 py-2 text-[11px]">
          <div>
            <dt className="text-encre-400">Payé par le client</dt>
            <dd className="font-bold text-encre-900">{formatXof(e.gross_xof)}</dd>
          </div>
          <div>
            <dt className="text-encre-400">Commission plateforme</dt>
            <dd className="font-bold text-argile-600">{formatXof(e.platform_xof ?? 0)}</dd>
          </div>
          <div>
            <dt className="text-encre-400">Net intervenant</dt>
            <dd className="font-bold text-palme-600">{formatXof(e.provider_net_xof ?? 0)}</dd>
          </div>
        </dl>
      )}
    </>
  )
  const cls = 'block px-5 py-3'
  return e.link ? (
    <li><Link to={e.link} className={`${cls} transition-colors hover:bg-sable-50`}>{inner}</Link></li>
  ) : (
    <li className={cls}>{inner}</li>
  )
}

/** Historique & paiements — chaque flux montre date, intervenant,
 *  commission plateforme et net versé. Filtrable par type et recherche. */
export default function WalletPage() {
  const qc = useQueryClient()
  const toast = useToast()
  const { user } = useAuth()
  const isProvider = user?.role === 'provider'
  const [amount, setAmount] = useState('')
  const [kind, setKind] = useState<string>('all')
  const [search, setSearch] = useState('')
  const q = useQuery({ queryKey: ['my-wallet'], queryFn: () => apiService.getMyWallet() })

  const withdraw = useMutation({
    mutationFn: (a: number) => apiService.requestWithdrawal(a),
    onSuccess: () => {
      setAmount('')
      qc.invalidateQueries({ queryKey: ['my-wallet'] })
      qc.invalidateQueries({ queryKey: ['admin-users'] })
      toast('success', 'Demande de retrait envoyée — l\'administration la traitera.')
    },
    onError: (e) => toast('error', e instanceof ApiError ? e.message : 'Retrait impossible.'),
  })

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const a = Number(amount)
    if (a > 0) withdraw.mutate(a)
  }

  const entries = useMemo(() => {
    const all = q.data?.entries ?? []
    const term = search.trim().toLowerCase()
    return all.filter((e) => {
      if (kind !== 'all' && e.kind !== kind) return false
      if (!term) return true
      return [e.label, e.ref, e.actor].some((v) => v?.toLowerCase().includes(term))
    })
  }, [q.data, kind, search])

  if (q.isLoading) return <ListSkeleton rows={4} />
  if (q.isError) return <ErrorState onRetry={() => q.refetch()} />

  const wallet = q.data!
  const hasBreakdown = wallet.entries.some((e) => e.gross_xof != null)

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div>
        <h1 className="font-display text-2xl font-bold text-encre-900">Historique &amp; paiements</h1>
        <p className="mt-1 text-sm text-encre-500">
          {isProvider
            ? 'Vos gains, la commission plateforme déduite et vos retraits.'
            : 'Ce que vous avez payé, qui a effectué le service et la répartition.'}
        </p>
      </div>

      {/* Solde / dépenses */}
      <Card className="bg-nuit-900 p-6 text-white">
        <p className="flex items-center gap-2 text-sm font-semibold text-white/70">
          <WalletIcon className="h-4 w-4" aria-hidden="true" />
          {isProvider ? 'Solde disponible' : 'Total dépensé'}
        </p>
        <p className="mt-1 font-display text-4xl font-bold">
          {formatXof(isProvider ? wallet.balance_xof : (wallet.spent_xof ?? 0))}
        </p>
        <p className="mt-1 text-xs text-white/60">
          {isProvider
            ? 'Gains nets des missions (commission plateforme déjà déduite).'
            : 'Somme de tous vos paiements de missions et courses.'}
        </p>
      </Card>

      {/* Retrait — intervenants uniquement */}
      {isProvider && (
        <Card className="p-5">
          <h2 className="font-display text-lg font-bold text-encre-900">Demander un retrait</h2>
          <p className="mt-1 text-xs text-encre-500">L'administrateur valide chaque retrait avant versement.</p>
          <form onSubmit={submit} className="mt-3 flex gap-2">
            <Input
              label=""
              type="number"
              min="1"
              max={wallet.balance_xof}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="Montant en FCFA"
            />
            <Button type="submit" className="self-end" loading={withdraw.isPending} disabled={!Number(amount) || Number(amount) > wallet.balance_xof}>
              Retirer
            </Button>
          </form>
          {Number(amount) > wallet.balance_xof && amount !== '' && (
            <p className="mt-1 text-xs font-semibold text-argile-600">Montant supérieur au solde disponible.</p>
          )}
        </Card>
      )}

      {/* Légende de la répartition */}
      {hasBreakdown && (
        <Card className="flex items-start gap-3 p-4">
          <Receipt className="mt-0.5 h-5 w-5 shrink-0 text-nuit-700" aria-hidden="true" />
          <p className="text-xs leading-relaxed text-encre-500">
            Chaque paiement affiche la répartition : <strong>montant payé par le client</strong>,{' '}
            <strong>commission de la plateforme</strong> et <strong>net versé à l'intervenant</strong>.
          </p>
        </Card>
      )}

      {/* Filtres + recherche */}
      <Card className="space-y-3 p-4">
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filtrer par type">
          {filters.map((f) => (
            <button
              key={f.id}
              type="button"
              role="tab"
              aria-selected={kind === f.id}
              onClick={() => setKind(f.id)}
              className={`rounded-full px-4 py-1.5 text-xs font-bold transition-colors ${
                kind === f.id ? 'bg-nuit-900 text-white' : 'bg-sable-100 text-encre-600 hover:bg-sable-200'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-encre-400" aria-hidden="true" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher (service, intervenant, référence…)"
            aria-label="Rechercher dans l'historique"
            className="w-full rounded-xl border border-sable-200 bg-white py-2.5 pl-9 pr-3 text-sm text-encre-900 placeholder:text-encre-400 focus:border-nuit-900 focus:outline-none focus:ring-2 focus:ring-nuit-900/10"
          />
        </div>
      </Card>

      {/* Historique */}
      <Card className="p-0">
        <h2 className="border-b border-sable-100 px-5 py-4 font-display text-lg font-bold text-encre-900">
          Historique {entries.length !== wallet.entries.length ? `(${entries.length}/${wallet.entries.length})` : ''}
        </h2>
        {entries.length === 0 ? (
          <EmptyState
            title={wallet.entries.length === 0 ? 'Aucun mouvement' : 'Aucun résultat'}
            message={wallet.entries.length === 0 ? 'Vos paiements et gains apparaîtront ici.' : 'Essayez un autre filtre ou une autre recherche.'}
            illustration={wallet.entries.length === 0 ? <div className="w-44"><WalletScene /></div> : undefined}
          />
        ) : (
          <ul className="divide-y divide-sable-100">
            {entries.map((e) => <EntryRow key={e.id} e={e} isProvider={isProvider} />)}
          </ul>
        )}
      </Card>
    </div>
  )
}
