import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiService, ApiError, type CustomService } from '@/api'
import { Card } from '@/components/Card'
import { Button } from '@/components/Button'
import { Input } from '@/components/Input'
import { Badge } from '@/components/Badge'
import { ListSkeleton, ErrorState } from '@/components/States'
import { useToast } from '@/components/Toast'
import { formatXof, timeAgo, formatDate } from '@/lib/format'
import { Send, Check, X } from 'lucide-react'

const statusMeta: Record<CustomService['status'], { label: string; tone: 'soleil' | 'palme' | 'argile' }> = {
  open: { label: 'En discussion', tone: 'soleil' },
  accepted: { label: 'Accepté', tone: 'palme' },
  refused: { label: 'Refusé', tone: 'argile' },
}

/** Console admin des services personnalisés (CDC §9). */
export default function AdminCustomServicesPage() {
  const qc = useQueryClient()
  const toast = useToast()
  const [replyText, setReplyText] = useState<Record<number, string>>({})
  const [price, setPrice] = useState<Record<number, string>>({})
  const [note, setNote] = useState<Record<number, string>>({})

  const q = useQuery({ queryKey: ['admin-custom-services'], queryFn: () => apiService.listAdminCustomServices(), refetchInterval: 30_000 })

  const reply = useMutation({
    mutationFn: ({ id, text }: { id: number; text: string }) => apiService.replyCustomService(id, text),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-custom-services'] })
      qc.invalidateQueries({ queryKey: ['my-custom-services'] })
      toast('success', 'Réponse envoyée.')
    },
    onError: (e) => toast('error', e instanceof ApiError ? e.message : 'Envoi impossible.'),
  })

  const decide = useMutation({
    mutationFn: ({ id, decision, priceXof, note: n }: { id: number; decision: 'accept' | 'refuse'; priceXof?: number; note?: string }) =>
      apiService.decideCustomService(id, decision, priceXof, n),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-custom-services'] })
      qc.invalidateQueries({ queryKey: ['my-custom-services'] })
      toast('success', 'Décision enregistrée.')
    },
    onError: (e) => toast('error', e instanceof ApiError ? e.message : 'Action impossible.'),
  })

  if (q.isLoading) return <ListSkeleton rows={4} />
  if (q.isError) return <ErrorState onRetry={() => q.refetch()} />

  const data = q.data ?? []

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div>
        <h1 className="font-display text-2xl font-bold text-encre-900">Services personnalisés</h1>
        <p className="text-sm text-encre-600">Demandes de services hors catalogue — accepter avec un prix ou refuser.</p>
      </div>

      {data.length === 0 ? (
        <Card className="p-6 text-center text-sm text-encre-400">Aucune demande pour le moment.</Card>
      ) : (
        <ul className="space-y-4">
          {data.map((svc) => {
            const meta = statusMeta[svc.status]
            return (
              <li key={svc.id}>
                <Card className="p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-bold text-encre-900">#{svc.id} — client #{svc.client_id}</p>
                      <p className="text-xs text-encre-400">{formatDate(svc.created_at)}</p>
                    </div>
                    <Badge tone={meta.tone}>{meta.label}</Badge>
                  </div>
                  <p className="mt-3 rounded-xl bg-sable-100 p-3 text-sm text-encre-800">{svc.description}</p>

                  <div className="mt-3 space-y-2 rounded-xl bg-sable-50 p-3">
                    {svc.messages.map((m, i) => (
                      <div key={i} className={`flex ${m.from === 'admin' ? 'justify-end' : 'justify-start'}`}>
                        <div className={`max-w-[85%] rounded-2xl px-3 py-2 text-sm ${m.from === 'admin' ? 'bg-nuit-900 text-white' : 'bg-white text-encre-900 ring-1 ring-sable-200'}`}>
                          <p>{m.text}</p>
                          <p className={`mt-0.5 text-[10px] ${m.from === 'admin' ? 'text-white/60' : 'text-encre-400'}`}>{timeAgo(m.at)}</p>
                        </div>
                      </div>
                    ))}
                  </div>

                  {svc.status === 'open' && (
                    <div className="mt-4 space-y-3">
                      <div className="flex gap-2">
                        <input
                          value={replyText[svc.id] ?? ''}
                          onChange={(e) => setReplyText((s) => ({ ...s, [svc.id]: e.target.value }))}
                          placeholder="Répondre au client…"
                          className="h-10 flex-1 rounded-xl border border-sable-300 px-3 text-sm focus:border-nuit-500 focus:outline-none"
                        />
                        <Button
                          size="sm"
                          icon={<Send className="h-4 w-4" />}
                          disabled={!(replyText[svc.id] ?? '').trim()}
                          loading={reply.isPending}
                          onClick={() => reply.mutate({ id: svc.id, text: replyText[svc.id] ?? '' })}
                        >
                          Envoyer
                        </Button>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <Input
                          label="Prix proposé (FCFA)"
                          type="number"
                          min="0"
                          value={price[svc.id] ?? ''}
                          onChange={(e) => setPrice((s) => ({ ...s, [svc.id]: e.target.value }))}
                        />
                        <Input
                          label="Note (optionnel)"
                          value={note[svc.id] ?? ''}
                          onChange={(e) => setNote((s) => ({ ...s, [svc.id]: e.target.value }))}
                        />
                      </div>
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          icon={<Check className="h-4 w-4" />}
                          disabled={!Number(price[svc.id])}
                          loading={decide.isPending}
                          onClick={() => decide.mutate({ id: svc.id, decision: 'accept', priceXof: Number(price[svc.id]), note: note[svc.id] })}
                        >
                          Accepter — {price[svc.id] ? formatXof(Number(price[svc.id])) : 'prix requis'}
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          icon={<X className="h-4 w-4" />}
                          loading={decide.isPending}
                          onClick={() => decide.mutate({ id: svc.id, decision: 'refuse', note: note[svc.id] })}
                        >
                          Refuser
                        </Button>
                      </div>
                    </div>
                  )}
                  {svc.status !== 'open' && svc.price_xof && (
                    <p className="mt-3 text-sm font-bold text-palme-700">Prix retenu : {formatXof(svc.price_xof)}</p>
                  )}
                </Card>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
