import { api, tokenStore } from './client'
import type { ApiService } from './service'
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
  ProviderProfile,
  RegisterPayload,
  SendMessagePayload,
  RideEstimate,
  SubscriptionInfo,
  FinanceSummary,
  TariffChange,
  User,
  Wallet,
  Withdrawal,
  VehicleTariff,
} from './types'

/** Implémentation HTTP — consomme l'API Laravel réelle (docs/openapi.yaml). */
export const httpApi: ApiService = {
  register: (p: RegisterPayload) =>
    api.post<{ user: User; token: string }>('/auth/register', p).then((r) => {
      tokenStore.set(r.data.token)
      return r.data
    }),
  login: (p: LoginPayload) =>
    api.post<{ user: User; token: string }>('/auth/login', p).then((r) => {
      tokenStore.set(r.data.token)
      return r.data
    }),
  logout: () => api.post('/auth/logout').then(() => tokenStore.clear()),
  me: () => api.get<User>('/auth/me').then((r) => r.data),
  verifyOtp: (otp: string) => api.post('/auth/otp/verify', { otp }).then((r) => r.data),

  listRequests: (params) =>
    api.get<MissionRequest[]>('/requests', { params }).then((r) => r.data),
  getRequest: (id) => api.get<MissionRequest>(`/requests/${id}`).then((r) => r.data),
  createRequest: (p: CreateRequestPayload) =>
    api.post<MissionRequest>('/requests', p).then((r) => r.data),
  listOffers: (requestId) =>
    api.get<Offer[]>(`/requests/${requestId}/offers`).then((r) => r.data),
  createOffer: (requestId, p: CreateOfferPayload) =>
    api.post<Offer>(`/requests/${requestId}/offers`, p).then((r) => r.data),
  acceptOffer: (offerId) => api.post<Mission>(`/offers/${offerId}/accept`).then((r) => r.data),

  listMissions: () => api.get<Mission[]>('/missions').then((r) => r.data),
  getMission: (id) => api.get<Mission>(`/missions/${id}`).then((r) => r.data),
  declareStep: (missionId, p: DeclareStepPayload) => {
    // La preuve photo part en multipart si présente.
    if (p.proof) {
      const fd = new FormData()
      fd.append('state', p.state)
      if (p.note) fd.append('note', p.note)
      fd.append('proof', p.proof)
      return api.post<Mission>(`/missions/${missionId}/steps`, fd).then((r) => r.data)
    }
    return api.post<Mission>(`/missions/${missionId}/steps`, p).then((r) => r.data)
  },
  deliver: (missionId, code) =>
    api.post<Mission>(`/missions/${missionId}/deliver`, { code }).then((r) => r.data),
  cancelMission: (missionId) =>
    api.post<Mission>(`/missions/${missionId}/cancel`).then((r) => r.data),
  submitReview: (missionId, p) =>
    api.post(`/missions/${missionId}/review`, p).then(() => undefined),
  callToken: (missionId) =>
    api.post<CallToken>(`/missions/${missionId}/call-token`).then((r) => r.data),

  // RÈGLE : envoi TOUJOURS par REST, jamais par WebSocket.
  listMessages: (missionId) =>
    api.get<Message[]>(`/missions/${missionId}/messages`).then((r) => r.data),
  sendMessage: (missionId, p: SendMessagePayload) =>
    api.post<Message>(`/missions/${missionId}/messages`, p).then((r) => r.data),

  createPayment: (p: CreatePaymentPayload) =>
    api.post<Payment>('/payments', p).then((r) => r.data),
  getPayment: (id) => api.get<Payment>(`/payments/${id}`).then((r) => r.data),
  confirmPayment: (id, p: ConfirmPaymentPayload) =>
    api.post<Payment>(`/payments/${id}/confirm`, p).then((r) => r.data),
  disputePayment: (id, p: { reason: string }) =>
    api.post<Payment>(`/payments/${id}/dispute`, p).then((r) => r.data),
  simulatePayment: (id, outcome) =>
    api.post<Payment>(`/simulator/${id}/${outcome}`).then((r) => r.data),

  myProviderProfile: () =>
    api.get<ProviderProfile | null>('/providers/me').then((r) => r.data),
  listPendingProviders: () =>
    api.get<ProviderProfile[]>('/providers/pending').then((r) => r.data),
  listProviders: () => api.get<ProviderProfile[]>('/providers').then((r) => r.data),
  setProviderActivity: (activity) =>
    api.put<ProviderProfile>('/providers/me/activity', { activity }).then((r) => r.data),
  approveProvider: (id) =>
    api.post<ProviderProfile>(`/providers/${id}/approve`).then((r) => r.data),
  rejectProvider: (id) =>
    api.post<ProviderProfile>(`/providers/${id}/reject`).then((r) => r.data),

  listAlerts: () => api.get<ModerationAlert[]>('/alerts').then((r) => r.data),
  handleAlert: (id, action) =>
    api.post<ModerationAlert>(`/alerts/${id}/handle`, { action }).then((r) => r.data),
  listDisputes: () => api.get<Dispute[]>('/disputes').then((r) => r.data),
  resolveDispute: (id, decision, note) =>
    api.post<Dispute>(`/disputes/${id}/resolve`, { decision, note }).then((r) => r.data),

  // Endpoints à confirmer côté backend (CDC F15 — web push en plus).
  listNotifications: () =>
    api.get<AppNotification[]>('/notifications').then((r) => r.data),
  markNotificationsRead: () =>
    api.post('/notifications/read-all').then(() => undefined),

  // Tarification des courses (endpoints à confirmer côté backend).
  listTariffs: () => api.get<VehicleTariff[]>('/tariffs').then((r) => r.data),
  estimateRide: (payload) =>
    api.post<RideEstimate>('/rides/estimate', payload).then((r) => r.data),
  updateTariff: (vehicle, patch) =>
    api.put<VehicleTariff>(`/tariffs/${vehicle}`, patch).then((r) => r.data),
  listTariffHistory: () => api.get<TariffChange[]>('/tariffs/history').then((r) => r.data),

  getCommissions: () => api.get<CommissionConfig>('/commissions').then((r) => r.data),
  updateCommissions: (patch) =>
    api.put<CommissionConfig>('/commissions', patch).then((r) => r.data),
  getSubscription: () => api.get<SubscriptionInfo>('/subscription').then((r) => r.data),
  renewSubscription: () =>
    api.post<SubscriptionInfo>('/subscription/renew').then((r) => r.data),
  listActivity: () => api.get<ActivityEntry[]>('/activity').then((r) => r.data),

  listMyCustomServices: () => api.get<CustomService[]>('/custom-services/me').then((r) => r.data),
  createCustomService: (description) =>
    api.post<CustomService>('/custom-services', { description }).then((r) => r.data),
  listAdminCustomServices: () => api.get<CustomService[]>('/custom-services').then((r) => r.data),
  replyCustomService: (id, text) =>
    api.post<CustomService>(`/custom-services/${id}/messages`, { text }).then((r) => r.data),
  decideCustomService: (id, decision, priceXof, note) =>
    api.post<CustomService>(`/custom-services/${id}/decision`, { decision, price_xof: priceXof, note }).then((r) => r.data),

  listUsers: () => api.get<User[]>('/admin/users').then((r) => r.data),
  createUser: (p) => api.post<User>('/admin/users', p).then((r) => r.data),
  setUserStatus: (id, status) =>
    api.put<User>(`/admin/users/${id}/status`, { status }).then((r) => r.data),
  setUserRole: (id, role) =>
    api.put<User>(`/admin/users/${id}/role`, { role }).then((r) => r.data),
  setUserPermissions: (id, permissions) =>
    api.put<User>(`/admin/users/${id}/permissions`, { permissions }).then((r) => r.data),

  getMyWallet: () => api.get<Wallet>('/wallet').then((r) => r.data),
  requestWithdrawal: (amount_xof) =>
    api.post<Withdrawal>('/wallet/withdrawals', { amount_xof }).then((r) => r.data),
  listWithdrawals: () => api.get<Withdrawal[]>('/admin/withdrawals').then((r) => r.data),
  decideWithdrawal: (id, decision, note) =>
    api.post<Withdrawal>(`/admin/withdrawals/${id}/decision`, { decision, note }).then((r) => r.data),
  getFinanceSummary: () => api.get<FinanceSummary>('/admin/finance').then((r) => r.data),
}
