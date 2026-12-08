import type {
  ActivityEntry,
  AppNotification,
  CommissionConfig,
  CustomService,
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
  ProviderActivity,
  ProviderProfile,
  RegisterPayload,
  SendMessagePayload,
  RideEstimate,
  Role,
  SubscriptionInfo,
  FinanceSummary,
  TariffChange,
  User,
  UserStatus,
  Wallet,
  Withdrawal,
  VehicleTariff,
  VehicleType,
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
  listProviders(): Promise<ProviderProfile[]>
  setProviderActivity(activity: ProviderActivity): Promise<ProviderProfile>
  approveProvider(id: number): Promise<ProviderProfile>
  rejectProvider(id: number): Promise<ProviderProfile>
  listAlerts(): Promise<ModerationAlert[]>
  handleAlert(id: number, action: 'dismiss' | 'restrict'): Promise<ModerationAlert>
  listDisputes(): Promise<Dispute[]>
  resolveDispute(id: number, decision: 'pay' | 'refund', note?: string): Promise<Dispute>

  // Notifications in-app (CDC F15 — web push nécessitera le backend)
  listNotifications(): Promise<AppNotification[]>
  markNotificationsRead(): Promise<void>

  // Tarification des courses (CDC §10-13)
  listTariffs(): Promise<VehicleTariff[]>
  estimateRide(payload: { vehicle: VehicleType; distance_km: number }): Promise<RideEstimate>
  updateTariff(vehicle: VehicleType, patch: { pickup_applied?: number; perkm_applied?: number; enabled?: boolean }): Promise<VehicleTariff>
  listTariffHistory(): Promise<TariffChange[]>

  // Commissions, abonnement et journal (CDC §8/§14/§25)
  getCommissions(): Promise<CommissionConfig>
  updateCommissions(patch: { platform_pct?: number; provider_pct?: number }): Promise<CommissionConfig>
  getSubscription(): Promise<SubscriptionInfo>
  renewSubscription(): Promise<SubscriptionInfo>
  listActivity(): Promise<ActivityEntry[]>

  // Services personnalisés — chat client↔admin (CDC §9)
  listMyCustomServices(): Promise<CustomService[]>
  createCustomService(description: string): Promise<CustomService>
  listAdminCustomServices(): Promise<CustomService[]>
  replyCustomService(id: number, text: string): Promise<CustomService>
  decideCustomService(id: number, decision: 'accept' | 'refuse', priceXof?: number, note?: string): Promise<CustomService>

  // Gestion des comptes — admin uniquement (CDC §3-5)
  listUsers(): Promise<User[]>
  createUser(p: { pseudo: string; email: string; password: string; role: 'client' | 'provider' | 'manager'; phone?: string }): Promise<User>
  setUserStatus(id: number, status: UserStatus): Promise<User>
  setUserRole(id: number, role: Role): Promise<User>
  setUserPermissions(id: number, permissions: string[]): Promise<User>

  // Portefeuille & retraits
  getMyWallet(): Promise<Wallet>
  requestWithdrawal(amount_xof: number): Promise<Withdrawal>
  listWithdrawals(): Promise<Withdrawal[]>
  decideWithdrawal(id: number, decision: 'paid' | 'rejected', note?: string): Promise<Withdrawal>
  getFinanceSummary(): Promise<FinanceSummary>
}
