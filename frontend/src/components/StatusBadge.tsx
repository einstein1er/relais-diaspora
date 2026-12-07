import type { MissionState, PaymentState, RequestState } from '@/api/types'
import { Badge } from './Badge'

const missionTones: Record<MissionState, { tone: 'nuit' | 'soleil' | 'palme' | 'argile' | 'sable' | 'neutral'; label: string }> = {
  assigned: { tone: 'nuit', label: 'Attribuée' },
  in_progress: { tone: 'soleil', label: 'En cours' },
  proof_uploaded: { tone: 'soleil', label: 'Preuve déposée' },
  en_route: { tone: 'soleil', label: 'En route' },
  delivered: { tone: 'palme', label: 'Livrée' },
  confirmed: { tone: 'palme', label: 'Confirmée' },
  cancelled: { tone: 'argile', label: 'Annulée' },
}

const requestTones: Record<RequestState, { tone: 'nuit' | 'soleil' | 'palme' | 'argile' | 'sable' | 'neutral'; label: string }> = {
  published: { tone: 'soleil', label: 'Publiée' },
  assigned: { tone: 'nuit', label: 'Attribuée' },
  in_progress: { tone: 'soleil', label: 'En cours' },
  completed: { tone: 'palme', label: 'Terminée' },
  cancelled: { tone: 'argile', label: 'Annulée' },
}

const paymentTones: Record<PaymentState, { tone: 'nuit' | 'soleil' | 'palme' | 'argile' | 'sable' | 'neutral'; label: string }> = {
  initiated: { tone: 'sable', label: 'Paiement initié' },
  awaiting_funds: { tone: 'soleil', label: 'Attente de fonds' },
  escrowed: { tone: 'nuit', label: 'Fonds séquestrés' },
  payout_sent: { tone: 'nuit', label: 'Versement envoyé' },
  awaiting_confirmation: { tone: 'soleil', label: 'En attente de confirmation' },
  closed: { tone: 'palme', label: 'Clôturé' },
  disputed: { tone: 'argile', label: 'Litige' },
  refunded: { tone: 'argile', label: 'Remboursé' },
}

const alertTones = { low: 'sable', medium: 'soleil', high: 'argile' } as const

export const MissionBadge = ({ state }: { state: MissionState }) => {
  const m = missionTones[state]
  return <Badge tone={m.tone}>{m.label}</Badge>
}
export const RequestBadge = ({ state }: { state: RequestState }) => {
  const m = requestTones[state]
  return <Badge tone={m.tone}>{m.label}</Badge>
}
export const PaymentBadge = ({ state }: { state: PaymentState }) => {
  const m = paymentTones[state]
  return <Badge tone={m.tone}>{m.label}</Badge>
}
export const AlertBadge = ({ level }: { level: 'low' | 'medium' | 'high' }) => (
  <Badge tone={alertTones[level]}>{level === 'high' ? 'Critique' : level === 'medium' ? 'Moyen' : 'Faible'}</Badge>
)
