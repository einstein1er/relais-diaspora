import type {
  AppNotification,
  CallToken,
  ConfirmPaymentPayload,
  CreateOfferPayload,
  CreatePaymentPayload,
  CreateRequestPayload,
  DeclareStepPayload,
  Dispute,
  LoginPayload,
  Message,
  Mission,
  MissionRequest,
  ModerationAlert,
  Offer,
  Payment,
  ProviderProfile,
  RegisterPayload,
  SendMessagePayload,
  User,
} from './types'

/**
 * Surface de l'API consommée par les features.
 * Deux implémentations : httpApi (axios → Laravel) et mockApi (données
 * simulées, activées par VITE_USE_MOCKS=true).
 */
export interface ApiService {
  // Auth
  register(payload: RegisterPayload): Promise<{ user: User; token: string }>
  login(payload: LoginPayload): Promise<{ user: User; token: string }>
  logout(): Promise<void>
  me(): Promise<User>
  verifyOtp(otp: string): Promise<{ ok: boolean }>

  // Requests / Offers
  listRequests(params?: { type?: string; state?: string }): Promise<MissionRequest[]>
  getRequest(id: number): Promise<MissionRequest>
  createRequest(payload: CreateRequestPayload): Promise<MissionRequest>
  listOffers(requestId: number): Promise<Offer[]>
  createOffer(requestId: number, payload: CreateOfferPayload): Promise<Offer>
  acceptOffer(offerId: number): Promise<Mission>

  // Missions
  listMissions(): Promise<Mission[]>
  getMission(id: number): Promise<Mission>
  declareStep(missionId: number, payload: DeclareStepPayload): Promise<Mission>
  deliver(missionId: number, code: string): Promise<Mission>
  cancelMission(missionId: number): Promise<Mission>
  /** Avis post-clôture — endpoint à confirmer côté backend (POST /missions/{id}/review). */
  submitReview(missionId: number, payload: { rating: number; comment?: string }): Promise<void>
  callToken(missionId: number): Promise<CallToken>

  // Messaging (REST pour l'envoi, Echo pour la réception)
  listMessages(missionId: number): Promise<Message[]>
  sendMessage(missionId: number, payload: SendMessagePayload): Promise<Message>

  // Payments
  createPayment(payload: CreatePaymentPayload): Promise<Payment>
  getPayment(id: number): Promise<Payment>
  confirmPayment(id: number, payload: ConfirmPaymentPayload): Promise<Payment>
  disputePayment(id: number, payload: { reason: string }): Promise<Payment>
  simulatePayment(id: number, outcome: 'success' | 'failure' | 'late' | 'replay'): Promise<Payment>

  // Provider / Moderation
  myProviderProfile(): Promise<ProviderProfile | null>
  listPendingProviders(): Promise<ProviderProfile[]>
  approveProvider(id: number): Promise<ProviderProfile>
  rejectProvider(id: number): Promise<ProviderProfile>
  listAlerts(): Promise<ModerationAlert[]>
  handleAlert(id: number, action: 'dismiss' | 'restrict'): Promise<ModerationAlert>
  listDisputes(): Promise<Dispute[]>
  resolveDispute(id: number, decision: 'pay' | 'refund', note?: string): Promise<Dispute>

  // Notifications in-app (CDC F15 — web push nécessitera le backend)
  listNotifications(): Promise<AppNotification[]>
  markNotificationsRead(): Promise<void>
}
