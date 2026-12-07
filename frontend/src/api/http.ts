import { api, tokenStore } from './client'
import type { ApiService } from './service'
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
}
