import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiService, ApiError, type ModerationAlert, type Dispute, type ProviderProfile } from '@/api'
import { Card } from '@/components/Card'
import { Button } from '@/components/Button'
import { Badge } from '@/components/Badge'
import { Avatar } from '@/components/Avatar'
import { Modal } from '@/components/Modal'
import { ListSkeleton, EmptyState, ErrorState } from '@/components/States'
import { AlertBadge } from '@/components/StatusBadge'
import { useToast } from '@/components/Toast'
import { formatDateTime } from '@/lib/format'
import { ShieldCheck, ShieldAlert, Scale, Check, X, Eye } from 'lucide-react'

/**
 * Espace Responsable : validation des comptes intervenants,
 * traitement des alertes (contacts détectés) et des litiges.
 * Chaque décision est tracée côté serveur.
 */
export default function ModerationPage({ initialTab = 'comptes' }: { initialTab?: 'comptes' | 'alertes' | 'litiges' }) {
  const qc = useQueryClient()
  const toast = useToast()
  const [tab, setTab] = useState<'comptes' | 'alertes' | 'litiges'>(initialTab)
  const [litige, setLitige] = useState<Dispute | null>(null)

  const pendingQ = useQuery({ queryKey: ['pending-providers'], queryFn: () => apiService.listPendingProviders() })
  const alertsQ = useQuery({ queryKey: ['alerts'], queryFn: () => apiService.listAlerts() })
  const disputesQ = useQuery({ queryKey: ['disputes'], queryFn: () => apiService.listDisputes() })

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ['pending-providers'] })
    qc.invalidateQueries({ queryKey: ['alerts'] })
    qc.invalidateQueries({ queryKey: ['disputes'] })
  }

  const approve = useMutation({
    mutationFn: (id: number) => apiService.approveProvider(id),
    onSuccess: () => { invalidate(); toast('success', 'Compte intervenant validé.') },
    onError: (e) => toast('error', e instanceof ApiError ? e.message : 'Action impossible.'),
  })
  const reject = useMutation({
    mutationFn: (id: number) => apiService.rejectProvider(id),
    onSuccess: () => { invalidate(); toast('info', 'Compte refusé.') },
    onError: (e) => toast('error', e instanceof ApiError ? e.message : 'Action impossible.'),
  })
  const handleAlert = useMutation({
    mutationFn: ({ id, action }: { id: number; action: 'dismiss' | 'restrict' }) => apiService.handleAlert(id, action),
    onSuccess: (_, v) => { invalidate(); toast('success', v.action === 'restrict' ? 'Utilisateur restreint.' : 'Alerte classée.') },
    onError: (e) => toast('error', e instanceof ApiError ? e.message : 'Action impossible.'),
  })
  const resolve = useMutation({
    mutationFn: ({ id, decision }: { id: number; decision: 'pay' | 'refund' }) => apiService.resolveDispute(id, decision, 'Décision du responsable'),
    onSuccess: (_, v) => { invalidate(); setLitige(null); toast('success', v.decision === 'pay' ? 'Versement autorisé.' : 'Remboursement autorisé.') },
    onError: (e) => toast('error', e instanceof ApiError ? e.message : 'Décision impossible.'),
  })

  const tabs = [
    { id: 'comptes' as const, label: 'Comptes', count: pendingQ.data?.length ?? 0 },
    { id: 'alertes' as const, label: 'Alertes', count: alertsQ.data?.filter(a => a.status === 'open').length ?? 0 },
    { id: 'litiges' as const, label: 'Litiges', count: disputesQ.data?.filter(d => d.status === 'open').length ?? 0 },
  ]

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div>
        <h1 className="font-display text-2xl font-bold text-encre-900">Modération</h1>
        <p className="text-sm text-encre-600">Validation des comptes, alertes et litiges — chaque action est tracée.</p>
      </div>

      <div className="flex gap-1 rounded-2xl bg-sable-100 p-1" role="tablist">
        {tabs.map((t) => (
          <button
            key={t.id}
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={`min-h-11 flex-1 rounded-xl text-sm font-bold transition-colors ${tab === t.id ? 'bg-white text-encre-900 shadow-carte' : 'text-encre-600'}`}
          >
            {t.label} {t.count > 0 && <span className="ml-1 rounded-full bg-argile-600 px-1.5 py-0.5 text-[10px] text-white">{t.count}</span>}
          </button>
        ))}
      </div>

      {/* --- Comptes intervenants --- */}
      {tab === 'comptes' && (
        pendingQ.isLoading ? <ListSkeleton rows={3} />
        : pendingQ.isError ? <ErrorState onRetry={() => pendingQ.refetch()} />
        : (pendingQ.data ?? []).length === 0 ? <EmptyState title="Aucun compte en attente" message="Tous les dossiers intervenants ont été traités." />
        : (
          <ul className="space-y-3">
            {(pendingQ.data ?? []).map((pp: ProviderProfile) => (
              <li key={pp.id}>
                <Card className="flex items-center gap-4 p-4">
                  <Avatar pseudo={pp.user.pseudo} url={pp.user.avatar_url} />
                  <div className="min-w-0 flex-1">
                    <p className="font-bold text-encre-900">{pp.user.pseudo}</p>
                    <p className="text-sm text-encre-600">{pp.category ?? 'Intervenant'}</p>
                    <p className="text-xs text-encre-400">Pièce justificative à vérifier</p>
                  </div>
                  <div className="flex gap-2">
                    <Button size="sm" variant="secondary" loading={approve.isPending} onClick={() => approve.mutate(pp.id)} aria-label={`Valider ${pp.user.pseudo}`}>
                      <Check className="h-4 w-4" aria-hidden="true" />
                    </Button>
                    <Button size="sm" variant="danger" loading={reject.isPending} onClick={() => reject.mutate(pp.id)} aria-label={`Refuser ${pp.user.pseudo}`}>
                      <X className="h-4 w-4" aria-hidden="true" />
                    </Button>
                  </div>
                </Card>
              </li>
            ))}
          </ul>
        )
      )}

      {/* --- Alertes --- */}
      {tab === 'alertes' && (
        alertsQ.isLoading ? <ListSkeleton rows={3} />
        : alertsQ.isError ? <ErrorState onRetry={() => alertsQ.refetch()} />
        : (alertsQ.data ?? []).length === 0 ? <EmptyState title="Aucune alerte" message="La détection de contacts fonctionne — tout est calme." />
        : (
          <ul className="space-y-3">
            {(alertsQ.data ?? []).map((a: ModerationAlert) => (
              <li key={a.id}>
                <Card className={`p-4 ${a.status === 'handled' ? 'opacity-60' : ''}`}>
                  <div className="flex items-start gap-3">
                    <ShieldAlert className={`mt-0.5 h-5 w-5 shrink-0 ${a.level === 'high' ? 'text-argile-500' : 'text-soleil-500'}`} aria-hidden="true" />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <AlertBadge level={a.level} />
                        <Badge tone="neutral">{a.type === 'contact_detected' ? 'Contact détecté' : a.type === 'spam' ? 'Spam' : 'Abus'}</Badge>
                        {a.status === 'handled' && <Badge tone="palme">Traité</Badge>}
                      </div>
                      <p className="mt-1 text-sm text-encre-900">
                        <strong>{a.user?.pseudo ?? 'Utilisateur'}</strong> — {a.context}
                      </p>
                      {a.message_preview && (
                        <p className="mt-1 rounded-lg bg-sable-100 px-3 py-2 text-xs text-encre-600">« {a.message_preview} »</p>
                      )}
                      <p className="mt-1 text-xs text-encre-400">{formatDateTime(a.created_at)}</p>
                    </div>
                    {a.status === 'open' && (
                      <div className="flex shrink-0 flex-col gap-2">
                        <Button size="sm" variant="outline" loading={handleAlert.isPending} onClick={() => handleAlert.mutate({ id: a.id, action: 'dismiss' })}>
                          Classer
                        </Button>
                        <Button size="sm" variant="danger" loading={handleAlert.isPending} onClick={() => handleAlert.mutate({ id: a.id, action: 'restrict' })}>
                          Restreindre
                        </Button>
                      </div>
                    )}
                  </div>
                </Card>
              </li>
            ))}
          </ul>
        )
      )}

      {/* --- Litiges --- */}
      {tab === 'litiges' && (
        disputesQ.isLoading ? <ListSkeleton rows={3} />
        : disputesQ.isError ? <ErrorState onRetry={() => disputesQ.refetch()} />
        : (disputesQ.data ?? []).length === 0 ? <EmptyState title="Aucun litige" message="Les litiges apparaîtront ici avec les preuves photos." />
        : (
          <ul className="space-y-3">
            {(disputesQ.data ?? []).map((d: Dispute) => (
              <li key={d.id}>
                <Card className="flex items-center gap-4 p-4">
                  <Scale className="h-8 w-8 shrink-0 text-argile-500" aria-hidden="true" />
                  <div className="min-w-0 flex-1">
                    <p className="font-bold text-encre-900">Litige #{d.id} — mission #{d.mission_id ?? d.payment_id}</p>
                    <p className="mt-0.5 line-clamp-2 text-sm text-encre-600">{d.reason}</p>
                    <p className="mt-1 text-xs text-encre-400">
                      {formatDateTime(d.created_at)}
                      {d.status === 'resolved' && d.resolution && ` · Résolu : ${d.resolution === 'pay' ? 'versement' : 'remboursement'}`}
                    </p>
                  </div>
                  <Badge tone={d.status === 'open' ? 'argile' : 'palme'}>{d.status === 'open' ? 'Ouvert' : 'Résolu'}</Badge>
                  {d.status === 'open' && (
                    <Button size="sm" variant="outline" icon={<Eye className="h-4 w-4" aria-hidden="true" />} onClick={() => setLitige(d)}>
                      Examiner
                    </Button>
                  )}
                </Card>
              </li>
            ))}
          </ul>
        )
      )}

      {/* Modale décision litige */}
      <Modal open={!!litige} onClose={() => setLitige(null)} title="Décision du litige">
        {litige && (
          <div className="space-y-4">
            <div className="rounded-xl bg-sable-100 p-4 text-sm">
              <p className="font-bold text-encre-900">Motif déclaré</p>
              <p className="mt-1 text-encre-600">{litige.reason}</p>
              <p className="mt-2 text-xs text-encre-400">Les preuves photos de la mission sont consultables dans le suivi de mission.</p>
            </div>
            <div className="flex gap-3">
              <Button
                variant="secondary"
                className="flex-1"
                loading={resolve.isPending}
                onClick={() => resolve.mutate({ id: litige.id, decision: 'pay' })}
              >
                <ShieldCheck className="h-4 w-4" aria-hidden="true" /> Verser à l'intervenant
              </Button>
              <Button
                variant="danger"
                className="flex-1"
                loading={resolve.isPending}
                onClick={() => resolve.mutate({ id: litige.id, decision: 'refund' })}
              >
                Rembourser le client
              </Button>
            </div>
            <p className="text-xs text-encre-400">La décision est définitive et notifiée aux deux parties.</p>
          </div>
        )}
      </Modal>
    </div>
  )
}
