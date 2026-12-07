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
}

export type RequestType = 'course' | 'service' | 'house' | 'construction'
export type RequestState = 'published' | 'assigned' | 'in_progress' | 'completed' | 'cancelled'

/** Détails propres à chaque type de demande (champ `details` JSON côté API). */
export interface CourseDetails {
  items: { name: string; quantity?: number; note?: string }[]
  receipt_required?: boolean
}
export interface ServiceDetails {
  category: string
  appointment_at?: string
  report_expected?: boolean
}
export interface HouseDetails {
  period_start?: string
  period_end?: string
  photos_count?: number
}
export interface ConstructionDetails {
  milestones: { label: string; amount_xof?: number; paid?: boolean }[]
  dated_proofs?: boolean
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

export interface ProviderProfile {
  id: number
  user: Pick<User, 'id' | 'pseudo' | 'avatar_url'>
  category?: string | null
  status: 'pending' | 'approved' | 'rejected'
  document_url?: string | null
  rating?: number | null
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
