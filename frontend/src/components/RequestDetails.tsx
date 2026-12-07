import type { ReactNode } from 'react'
import { formatDate, formatXof } from '@/lib/format'
import type { RequestDetails, RequestType } from '@/api/types'
import { Receipt, FileText, CalendarDays, Camera, ListChecks, CheckCircle2, Package } from 'lucide-react'

/**
 * Détails propres à chaque type de demande (CDC §03) — affichés de façon
 * lisible au lieu du JSON brut : articles (course), catégorie/rendez-vous
 * (service), période (maison), jalons de paiement (construction).
 */

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-3 py-1.5 text-sm">
      <dt className="shrink-0 text-encre-400">{label}</dt>
      <dd className="text-right font-semibold text-encre-900">{children}</dd>
    </div>
  )
}

function Flag({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <p className="mt-2 flex items-center gap-1.5 rounded-xl bg-palme-50 px-3 py-2 text-xs font-semibold text-palme-700">
      {icon} {children}
    </p>
  )
}

export function RequestDetailsView({ details, type }: { details: RequestDetails; type: RequestType }) {
  if (type === 'course' && 'items' in details) {
    const d = details as Extract<RequestDetails, { items: unknown[] }>
    if (d.items.length === 0) {
      return (
        <div className="mt-3 rounded-xl border border-sable-200 p-3">
          <p className="flex items-center gap-1.5 text-sm font-semibold text-encre-900">
            <Package className="h-4 w-4 text-nuit-900" aria-hidden="true" /> Colis à récupérer / livrer
          </p>
          <p className="mt-1 text-xs text-encre-400">Simple récupération — aucun achat, pas de reçu à fournir.</p>
        </div>
      )
    }
    return (
      <div className="mt-3 rounded-xl border border-sable-200 p-3">
        <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-encre-400">
          <ListChecks className="h-3.5 w-3.5" aria-hidden="true" /> {d.receipt_required ? 'Articles à acheter' : 'Contenu du colis'} ({d.items.length})
        </p>
        <ul className="mt-1.5 space-y-1">
          {d.items.map((it, i) => (
            <li key={i} className="flex items-baseline justify-between gap-3 text-sm">
              <span className="font-semibold text-encre-900">{it.name}{it.quantity && it.quantity > 1 ? ` ×${it.quantity}` : ''}</span>
              {it.note && <span className="text-xs text-encre-400">{it.note}</span>}
            </li>
          ))}
        </ul>
        {d.receipt_required && (
          <Flag icon={<Receipt className="h-3.5 w-3.5" aria-hidden="true" />}>Reçu d'achat exigé à la livraison</Flag>
        )}
      </div>
    )
  }

  if (type === 'service' && 'category' in details) {
    const d = details as Extract<RequestDetails, { category: string }>
    return (
      <dl className="mt-3 divide-y divide-sable-100 rounded-xl border border-sable-200 px-3">
        <Row label="Catégorie"><span className="inline-flex items-center gap-1"><FileText className="h-3.5 w-3.5" aria-hidden="true" />{d.category}</span></Row>
        {d.appointment_at && <Row label="Rendez-vous">{formatDate(d.appointment_at)}</Row>}
        {d.report_expected && (
          <Flag icon={<Camera className="h-3.5 w-3.5" aria-hidden="true" />}>Rapport avec photos datées attendu</Flag>
        )}
      </dl>
    )
  }

  if (type === 'house') {
    const d = details as Extract<RequestDetails, { period_start?: string }>
    return (
      <dl className="mt-3 divide-y divide-sable-100 rounded-xl border border-sable-200 px-3">
        {d.period_start && <Row label="Début de garde">{formatDate(d.period_start)}</Row>}
        {d.period_end && <Row label="Fin de garde">{formatDate(d.period_end)}</Row>}
        {d.photos_count != null && <Row label="Photos de suivi">{d.photos_count} attendue{d.photos_count > 1 ? 's' : ''}</Row>}
      </dl>
    )
  }

  if (type === 'construction' && 'milestones' in details) {
    const d = details as Extract<RequestDetails, { milestones: { label: string; amount_xof?: number; paid?: boolean }[] }>
    const total = d.milestones.reduce((s, m) => s + (m.amount_xof ?? 0), 0)
    return (
      <div className="mt-3 rounded-xl border border-sable-200 p-3">
        <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-encre-400">
          <ListChecks className="h-3.5 w-3.5" aria-hidden="true" /> Jalons de paiement ({d.milestones.length})
        </p>
        <ul className="mt-1.5 space-y-1.5">
          {d.milestones.map((m, i) => (
            <li key={i} className="flex items-center justify-between gap-3 text-sm">
              <span className="flex items-center gap-2 font-semibold text-encre-900">
                {m.paid
                  ? <CheckCircle2 className="h-4 w-4 text-palme-500" aria-label="Payé" />
                  : <span className="h-4 w-4 rounded-full border-2 border-sable-200" aria-hidden="true" />}
                {m.label}
              </span>
              {m.amount_xof != null && <span className="text-encre-600">{formatXof(m.amount_xof)}</span>}
            </li>
          ))}
        </ul>
        {total > 0 && (
          <p className="mt-2 flex justify-between border-t border-sable-100 pt-2 text-sm">
            <span className="font-bold text-encre-900">Total jalons</span>
            <span className="font-bold text-nuit-900">{formatXof(total)}</span>
          </p>
        )}
        {d.dated_proofs && (
          <Flag icon={<CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />}>Preuves photo datées exigées à chaque étape</Flag>
        )}
      </div>
    )
  }

  return null
}

/** Résumé une ligne pour les cartes de liste (intervenant). */
export function RequestDetailsSummary({ details, type }: { details: RequestDetails | null | undefined; type: RequestType }) {
  if (!details) return null
  if (type === 'course' && 'items' in details)
    return <span>{details.items.length === 0 && !details.receipt_required ? 'Colis' : `${details.items.length} article${details.items.length > 1 ? 's' : ''}`}{details.receipt_required ? ' · reçu exigé' : ''}</span>
  if (type === 'service' && 'category' in details)
    return <span>{details.category}{details.appointment_at ? ` · RDV ${formatDate(details.appointment_at)}` : ''}</span>
  if (type === 'house' && 'period_start' in details)
    return <span>Garde{details.period_start && details.period_end ? ` du ${formatDate(details.period_start)} au ${formatDate(details.period_end)}` : ''}</span>
  if (type === 'construction' && 'milestones' in details) {
    const total = details.milestones.reduce((s, m) => s + (m.amount_xof ?? 0), 0)
    return <span>{details.milestones.length} jalon{details.milestones.length > 1 ? 's' : ''}{total ? ` · ${formatXof(total)}` : ''}</span>
  }
  return null
}
