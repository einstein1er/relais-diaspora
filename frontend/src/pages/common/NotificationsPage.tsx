import { Link } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiService, ApiError } from '@/api'
import type { AppNotification, NotificationType } from '@/api/types'
import { Card } from '@/components/Card'
import { Button } from '@/components/Button'
import { ListSkeleton, EmptyState, ErrorState } from '@/components/States'
import { useToast } from '@/components/Toast'
import { useOnline } from '@/lib/offline'
import { timeAgo } from '@/lib/format'
import { Bell, HandCoins, MessageSquare, Landmark, Scale, Info, CheckCheck } from 'lucide-react'

const typeMeta: Record<NotificationType, { icon: typeof Bell; label: string }> = {
  offer: { icon: HandCoins, label: 'Offre' },
  mission: { icon: MessageSquare, label: 'Mission' },
  payment: { icon: Landmark, label: 'Paiement' },
  dispute: { icon: Scale, label: 'Litige' },
  system: { icon: Info, label: 'Information' },
}

function NotificationItem({ n }: { n: AppNotification }) {
  const meta = typeMeta[n.type] ?? typeMeta.system
  const Icon = meta.icon
  const inner = (
    <div className={`flex items-start gap-3 px-4 py-3.5 ${n.read ? '' : 'bg-nuit-50/60'}`}>
      <span className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${n.read ? 'bg-sable-100 text-encre-400' : 'bg-nuit-900 text-soleil-400'}`}>
        <Icon className="h-4 w-4" aria-hidden="true" />
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          {!n.read && <span className="h-2 w-2 shrink-0 rounded-full bg-argile-500" aria-label="Non lue" />}
          <p className={`text-sm ${n.read ? 'font-semibold text-encre-600' : 'font-bold text-encre-900'}`}>{n.title}</p>
        </div>
        {n.body && <p className="mt-0.5 text-sm text-encre-600">{n.body}</p>}
        <p className="mt-1 text-xs text-encre-400">{timeAgo(n.created_at)}</p>
      </div>
      {n.link && <span className="mt-1 text-encre-400" aria-hidden="true">›</span>}
    </div>
  )
  return n.link ? <Link to={n.link} className="block transition-colors hover:bg-sable-50">{inner}</Link> : inner
}

/** Centre de notifications in-app (CDC F15 — web push nécessite le backend). */
export default function NotificationsPage() {
  const qc = useQueryClient()
  const toast = useToast()
  const online = useOnline()

  const notifsQ = useQuery({
    queryKey: ['notifications'],
    queryFn: () => apiService.listNotifications(),
    refetchInterval: 30_000,
  })

  const markRead = useMutation({
    mutationFn: () => apiService.markNotificationsRead(),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['notifications'] })
      toast('success', 'Notifications marquées comme lues.')
    },
    onError: (e) => toast('error', e instanceof ApiError ? e.message : 'Action impossible.'),
  })

  const notifs = notifsQ.data ?? []
  const unread = notifs.filter((n) => !n.read).length

  return (
    <div className="mx-auto max-w-2xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-encre-900">Notifications</h1>
          <p className="mt-1 text-sm text-encre-600">
            {unread > 0 ? `${unread} non lue${unread > 1 ? 's' : ''}` : 'Tout est à jour'}
          </p>
        </div>
        {unread > 0 && (
          <Button
            variant="outline"
            size="sm"
            icon={<CheckCheck className="h-4 w-4" aria-hidden="true" />}
            loading={markRead.isPending}
            disabled={!online}
            onClick={() => markRead.mutate()}
          >
            Tout marquer lu
          </Button>
        )}
      </div>

      <div className="mt-5">
        {notifsQ.isLoading ? (
          <ListSkeleton />
        ) : notifsQ.isError ? (
          <ErrorState onRetry={() => notifsQ.refetch()} />
        ) : notifs.length === 0 ? (
          <EmptyState title="Aucune notification" message="Les offres, étapes et paiements de vos missions apparaîtront ici." />
        ) : (
          <Card className="divide-y divide-sable-100 overflow-hidden">
            {notifs.map((n) => <NotificationItem key={n.id} n={n} />)}
          </Card>
        )}
      </div>
    </div>
  )
}
