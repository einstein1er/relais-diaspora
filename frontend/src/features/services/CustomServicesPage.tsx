import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiService, ApiError, type CustomService } from '@/api'
import { Card } from '@/components/Card'
import { Button } from '@/components/Button'
import { Textarea } from '@/components/Input'
import { Badge } from '@/components/Badge'
import { ListSkeleton, ErrorState } from '@/components/States'
import { useToast } from '@/components/Toast'
import { formatXof, timeAgo } from '@/lib/format'
import { MessageSquarePlus, Send, CheckCircle2, XCircle } from 'lucide-react'

const statusMeta: Record<CustomService['status'], { label: string; tone: 'soleil' | 'palme' | 'argile' }> = {
  open: { label: 'En discussion', tone: 'soleil' },
  accepted: { label: 'Accepté', tone: 'palme' },
  refused: { label: 'Refusé', tone: 'argile' },
}

function Thread({ svc }: { svc: CustomService }) {
  const qc = useQueryClient()
  const toast = useToast()
  const [text, setText] = useState('')
  const reply = useMutation({
    mutationFn: (t: string) => apiService.replyCustomService(svc.id, t),
    onSuccess: () => {
      setText('')
      qc.invalidateQueries({ queryKey: ['my-custom-services'] })
    },
    onError: (e) => toast('error', e instanceof ApiError ? e.message : 'Message non envoyé.'),
  })
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (text.trim()) reply.mutate(text.trim())
  }

  return (
    <div className="mt-3 space-y-2 rounded-xl bg-sable-100 p-3">
      {svc.messages.map((m, i) => (
        <div key={i} className={`flex ${m.from === 'client' ? 'justify-end' : 'justify-start'}`}>
          <div className={`max-w-[85%] rounded-2xl px-3 py-2 text-sm ${m.from === 'client' ? 'bg-nuit-900 text-white' : 'bg-white text-encre-900 ring-1 ring-sable-200'}`}>
            <p>{m.text}</p>
            <p className={`mt-0.5 text-[10px] ${m.from === 'client' ? 'text-white/60' : 'text-encre-400'}`}>{timeAgo(m.at)}</p>
          </div>
        </div>
      ))}
      {svc.status === 'open' && (
        <form onSubmit={submit} className="flex gap-2 pt-1">
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Votre message…"
            className="h-10 flex-1 rounded-xl border border-sable-300 bg-white px-3 text-sm focus:border-nuit-500 focus:outline-none"
          />
          <Button type="submit" size="sm" icon={<Send className="h-4 w-4" />} loading={reply.isPending} disabled={!text.trim()}>
            Envoyer
          </Button>
        </form>
      )}
    </div>
  )
}

/** Chat client↔admin pour services personnalisés (CDC §9). */
export default function CustomServicesPage() {
  const qc = useQueryClient()
  const toast = useToast()
  const [desc, setDesc] = useState('')
  const q = useQuery({ queryKey: ['my-custom-services'], queryFn: () => apiService.listMyCustomServices() })

  const create = useMutation({
    mutationFn: (d: string) => apiService.createCustomService(d),
    onSuccess: () => {
      setDesc('')
      qc.invalidateQueries({ queryKey: ['my-custom-services'] })
      toast('success', 'Demande envoyée à l\'administration.')
    },
    onError: (e) => toast('error', e instanceof ApiError ? e.message : 'Envoi impossible.'),
  })

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (desc.trim()) create.mutate(desc.trim())
  }

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div>
        <h1 className="font-display text-2xl font-bold text-encre-900">Services sur mesure</h1>
        <p className="text-sm text-encre-600">
          Un service qui n'existe pas dans le catalogue ? Décrivez-le — l'administration vous répond en privé.
        </p>
      </div>

      <Card className="p-5">
        <h2 className="flex items-center gap-2 font-display text-lg font-bold text-encre-900">
          <MessageSquarePlus className="h-5 w-5 text-nuit-900" aria-hidden="true" /> Nouvelle demande
        </h2>
        <form onSubmit={submit} className="mt-3 space-y-3">
          <Textarea
            label="Décrivez le service souhaité"
            value={desc}
            onChange={(e) => setDesc(e.target.value)}
            placeholder="Ex. :Someone garde mon appartement pendant 3 mois à Cotonou…"
            rows={4}
            maxLength={2000}
          />
          <Button type="submit" loading={create.isPending} disabled={!desc.trim()}>
            Envoyer à l'administration
          </Button>
        </form>
      </Card>

      {q.isLoading ? (
        <ListSkeleton rows={3} />
      ) : q.isError ? (
        <ErrorState onRetry={() => q.refetch()} />
      ) : (q.data ?? []).length === 0 ? (
        <Card className="p-6 text-center text-sm text-encre-400">Aucune demande pour le moment.</Card>
      ) : (
        <ul className="space-y-3">
          {(q.data ?? []).map((svc) => {
            const meta = statusMeta[svc.status]
            return (
              <li key={svc.id}>
                <Card className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-encre-900">#{svc.id} — {timeAgo(svc.created_at)}</p>
                      <p className="mt-1 line-clamp-2 text-sm text-encre-600">{svc.description}</p>
                    </div>
                    <Badge tone={meta.tone}>{meta.label}</Badge>
                  </div>
                  {svc.status === 'accepted' && svc.price_xof && (
                    <div className="mt-3 flex items-center justify-between rounded-xl bg-palme-50 p-3">
                      <p className="flex items-center gap-1.5 text-sm font-bold text-palme-700">
                        <CheckCircle2 className="h-4 w-4" aria-hidden="true" /> Prix proposé
                      </p>
                      <p className="font-display text-lg font-bold text-palme-700">{formatXof(svc.price_xof)}</p>
                    </div>
                  )}
                  {svc.status === 'refused' && (
                    <p className="mt-3 flex items-center gap-1.5 text-sm font-semibold text-argile-600">
                      <XCircle className="h-4 w-4" aria-hidden="true" /> Ce service n'a pas pu être retenu.
                    </p>
                  )}
                  <Thread svc={svc} />
                </Card>
              </li>
            )
          })}
        </ul>
      )}

      <p className="text-center text-xs text-encre-400">
        Voir aussi <Link to="/app/services" className="font-bold text-nuit-900 underline">le catalogue des services</Link>.
      </p>
    </div>
  )
}
