/**
 * Types TypeScript alignés sur docs/openapi.yaml + règles métier du brief.
 * Faciles à ajuster si le backend affine ses schémas.
 */

export type Role = 'client' | 'provider' | 'manager' | 'admin'
export type UserStatus = 'active' | 'pending' | 'restricted' | 'suspended'

export interface User {
  id: number
  pseudo: string
  email?: string | null
  phone?: string | null // jamais affiché aux autres (règle confidentialité)
  role: Role
  status: UserStatus
  avatar_url?: string | null
  created_at?: string
  /** Permissions explicites — admin a tout par défaut ; un responsable ne voit que ses rubriques (CDC §4-5). */
  permissions?: string[]
  /** Hash du mot de passe (mock uniquement — le vrai hash est côté backend). */
  password_hash?: string
}

export type RequestType = 'course' | 'service' | 'house' | 'construction'
export type RequestState = 'published' | 'assigned' | 'in_progress' | 'completed' | 'cancelled'

/** Types de véhicules pour les courses (CDC §10). */
export type VehicleType = 'zemidjan' | 'kekeh' | 'taxi'

/** Grille tarifaire configurable par l'admin (CDC §11/§13). */
export interface VehicleTariff {
  vehicle: VehicleType
  label: string
  /** Fourchettes de référence (FCFA) — le tarif appliqué reste dans la fourchette. */
  pickup_min: number
  pickup_max: number
  perkm_min: number
  perkm_max: number
  /** Tarifs effectivement appliqués (choisis par l'admin dans les fourchettes). */
  pickup_applied: number
  perkm_applied: number
  enabled: boolean
}

/** Historique des modifications de tarifs (CDC §13). */
export interface TariffChange {
  at: string
  vehicle: VehicleType
  field: 'pickup_applied' | 'perkm_applied' | 'enabled'
  old_value: number | boolean
  new_value: number | boolean
  by: string
}

/** Abonnement de la plateforme — essai 15 jours (CDC §8). */
export interface SubscriptionInfo {
  started_at: string
  ends_at: string
  status: 'trial' | 'active' | 'expired' | 'cancelled'
}

/** Entrée du journal d'activité (CDC §25). */
export interface ActivityEntry {
  at: string
  user_id: number | null
  action: string
  detail: string
}

/** Taux de commission configurables par l'admin (CDC §14). */
export interface CommissionConfig {
  platform_pct: number
  provider_pct: number
}

/** Décomposition du prix d'une course (CDC §12) — figée à la commande. */
export interface RideEstimate {
  vehicle: VehicleType
  distance_km: number
  pickup_xof: number
  extra_km: number
  perkm_xof: number
  total_xof: number
}

/** Détails propres à chaque type de demande (champ `details` JSON côté API). */
export interface CourseDetails {
  items: { name: string; quantity?: number; note?: string }[]
  receipt_required?: boolean
  /** Nom du service catalogue choisi (ex. « Course en véhicule »). */
  service_label?: string
  /** Course en véhicule (transport) : véhicule, trajet et tarif figé. */
  vehicle?: VehicleType
  departure?: string
  destination?: string
  distance_km?: number
  ride?: RideEstimate
}
export interface ServiceDetails {
  category: string
  appointment_at?: string
  report_expected?: boolean
  /** Nom du service catalogue choisi (ex. « Plomberie »). */
  service_label?: string
  /** Demande issue d'un service personnalisé — visible du seul client (CDC §9). */
  custom_private?: boolean
  custom_service_id?: number
}
export interface HouseDetails {
  period_start?: string
  period_end?: string
  photos_count?: number
  service_label?: string
}
export interface ConstructionDetails {
  milestones: { label: string; amount_xof?: number; paid?: boolean }[]
  dated_proofs?: boolean
  service_label?: string
}
export type RequestDetails = CourseDetails | ServiceDetails | HouseDetails | ConstructionDetails

export interface MissionRequest {
  id: number
  type: RequestType
  title: string
  description?: string | null
  location_text?: string | null
  /** Adresse réelle : renvoyée par l'API UNIQUEMENT après choix de l'intervenant. */
  exact_address?: string | null
  budget_cap_xof?: number | null
  deadline_at?: string | null
  state: RequestState
  details?: RequestDetails | null
  client?: Pick<User, 'id' | 'pseudo' | 'avatar_url'>
  offers_count?: number
  created_at?: string
}

/** Utilisateur avec note — utilisé pour les intervenants côté offres/missions. */
export type RatedUser = Pick<User, 'id' | 'pseudo' | 'avatar_url'> & { rating?: number | null }

export type OfferStatus = 'pending' | 'accepted' | 'rejected'

export interface Offer {
  id: number
  request_id: number
  provider_id?: number
  provider?: RatedUser
  price_xof: number
  delay_hours: number
  message?: string | null
  status: OfferStatus
  created_at?: string
}

export type MissionState =
  | 'assigned'
  | 'in_progress'
  | 'proof_uploaded'
  | 'en_route'
  | 'delivered'
  | 'confirmed'
  | 'cancelled'

export interface MissionStep {
  id: number
  state: Exclude<MissionState, 'assigned' | 'delivered' | 'confirmed' | 'cancelled'>
  note?: string | null
  proof_url?: string | null
  created_at: string
}

/** Message du chat service personnalisé client↔admin (CDC §9). */
export interface CustomServiceMessage {
  from: 'client' | 'admin'
  text: string
  at: string
}

/** Service personnalisé demandé par un client — visible de lui seul (CDC §9). */
export interface CustomService {
  id: number
  client_id: number
  description: string
  status: 'open' | 'accepted' | 'refused'
  price_xof?: number | null
  admin_note?: string | null
  messages: CustomServiceMessage[]
  created_at: string
}

/** Demande de retrait du portefeuille (CDC — suivi des flux). */
export interface Withdrawal {
  id: number
  user_id: number
  pseudo: string
  amount_xof: number
  status: 'pending' | 'paid' | 'rejected'
  note?: string | null
  created_at: string
}

/** Ligne d'historique du portefeuille. */
export interface WalletEntry {
  id: number
  kind: 'earning' | 'payment' | 'withdrawal' | 'commission'
  label: string
  amount_xof: number // positif = crédit, négatif = débit
  at: string
  ref?: string
  /** Décomposition d'un paiement de mission : montant payé par le client,
   *  commission plateforme et net versé à l'intervenant. */
  gross_xof?: number
  platform_xof?: number
  provider_net_xof?: number
  /** L'autre partie : intervenant (côté client) ou client (côté intervenant). */
  actor?: string
  /** Lien vers le détail de la mission concernée. */
  link?: string
}

/** Solde + historique du portefeuille utilisateur. */
export interface Wallet {
  balance_xof: number
  /** Total dépensé (clients) — distinct du solde des intervenants. */
  spent_xof?: number
  entries: WalletEntry[]
}

/** Vue financière globale pour l'admin. */
export interface FinanceSummary {
  total_collected_xof: number
  platform_commission_xof: number
  provider_net_xof: number
  pending_withdrawals_xof: number
  completed_withdrawals_xof: number
}

export interface Mission {
  id: number
  request: MissionRequest
  offer: Offer
  client: Pick<User, 'id' | 'pseudo' | 'avatar_url'>
  provider: RatedUser
  state: MissionState
  delivery_code?: string | null // visible uniquement par le client
  steps: MissionStep[]
  payment?: Payment | null
  created_at?: string
}

export interface Message {
  id: number
  mission_id: number
  sender_id: number
  body: string
  was_masked: boolean
  masked_reason?: string | null
  created_at: string
}

/** États paiement (flux brief) — le serveur reste l'autorité. */
export type PaymentState =
  | 'initiated'
  | 'awaiting_funds'
  | 'escrowed'
  | 'payout_sent'
  | 'awaiting_confirmation'
  | 'closed'
  | 'disputed'
  | 'refunded'

export interface Payment {
  id: number
  mission_id: number
  amount_xof: number
  state: PaymentState
  dispute_reason?: string | null
  created_at?: string
}

export type ProviderActivity = 'available' | 'busy' | 'offline'

export interface ProviderProfile {
  id: number
  user: Pick<User, 'id' | 'pseudo' | 'avatar_url'>
  category?: string | null
  status: 'pending' | 'approved' | 'rejected'
  document_url?: string | null
  rating?: number | null
  /** Présence : connecté ou non (CDC §6B). */
  is_online?: boolean
  /** Activité pro : disponible / en activité / indisponible (CDC §6C). */
  activity?: ProviderActivity
}

export interface ModerationAlert {
  id: number
  type: 'contact_detected' | 'spam' | 'abuse'
  level: 'low' | 'medium' | 'high'
  user?: Pick<User, 'id' | 'pseudo'>
  context?: string | null
  message_preview?: string | null
  status: 'open' | 'handled'
  created_at: string
}

export interface Dispute {
  id: number
  payment_id: number
  mission_id?: number
  reason: string
  status: 'open' | 'resolved'
  resolution?: 'pay' | 'refund' | null
  created_at: string
}

export interface CallToken {
  token: string
  url: string
  room: string
}

/** Notification in-app (CDC F15) — alimentée par les événements métier. */
export type NotificationType =
  | 'offer'
  | 'mission'
  | 'payment'
  | 'dispute'
  | 'system'

export interface AppNotification {
  id: number
  user_id: number
  type: NotificationType
  title: string
  body?: string | null
  /** Lien interne de l'app (ex. /app/missions/3). */
  link?: string | null
  read: boolean
  created_at: string
}

export interface Paginated<T> {
  data: T[]
  meta?: { current_page: number; last_page: number; total: number }
}

/** Corps des requêtes */
export interface RegisterPayload {
  pseudo: string
  email: string
  phone: string
  password: string
  role: 'client' | 'provider'
}
export interface LoginPayload {
  email: string
  password: string
}
export interface CreateRequestPayload {
  type: RequestType
  title: string
  description?: string
  location_text?: string
  budget_cap_xof?: number
  deadline_at?: string
  details?: RequestDetails
}
export interface CreateOfferPayload {
  price_xof: number
  delay_hours: number
  message?: string
}
export interface DeclareStepPayload {
  state: 'in_progress' | 'proof_uploaded' | 'en_route'
  note?: string
  proof?: File | null
}
export interface SendMessagePayload {
  body: string
}
export interface CreatePaymentPayload {
  mission_id: number
  idempotency_key: string
}
export interface ConfirmPaymentPayload {
  otp: string
}
export interface DisputePayload {
  reason: string
}
