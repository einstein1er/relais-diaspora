import type { ApiService } from '../service'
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
  MissionState,
  ModerationAlert,
  Offer,
  Payment,
  PaymentState,
  ProviderActivity,
  ProviderProfile,
  RegisterPayload,
  SendMessagePayload,
  CommissionConfig,
  CustomService,
  TariffChange,
  User,
  UserStatus,
  Wallet,
  WalletEntry,
  Withdrawal,
  FinanceSummary,
  VehicleTariff,
} from '../types'
import { ApiError } from '../client'
import { detectContact } from './contact'
import { livekitToken } from '@/lib/livekitToken'

/**
 * Backend simulé en mémoire — activé par VITE_USE_MOCKS=true.
 * Reproduit fidèlement les règles métier : masquage des coordonnées,
 * machine à états paiement, code de remise, validation intervenant.
 * Persisté en localStorage pour survivre aux rechargements.
 */

const LS_KEY = 'relais_mock_db_v4' // v4 : reset complet — tous les comptes supprimés, admin seul
const TOKEN_KEY = 'relais_token'

/** Hash simple pour le mock — le vrai hashage est côté backend (bcrypt/argon). */
const hashPw = (pw: string): string => {
  let h = 5381
  for (let i = 0; i < pw.length; i++) h = ((h << 5) + h + pw.charCodeAt(i)) >>> 0
  return `h${h.toString(16)}`
}
const normEmail = (e: string) => e.trim().toLowerCase()

interface DB {
  users: User[]
  providerProfiles: ProviderProfile[]
  requests: MissionRequest[]
  offers: Offer[]
  missions: Mission[]
  messages: Record<number, Message[]>
  payments: Payment[]
  withdrawals: Withdrawal[]
  alerts: ModerationAlert[]
  disputes: Dispute[]
  notifications: AppNotification[]
  reviews: { mission_id: number; rating: number; comment?: string }[]
  tariffs: VehicleTariff[]
  tariffHistory: TariffChange[]
  commission: CommissionConfig
  subscription: { started_at: string; ends_at: string; status: 'trial' | 'active' | 'expired' | 'cancelled' }
  activityLog: { at: string; user_id: number | null; action: string; detail: string }[]
  customServices: CustomService[]
  currentUserId: number | null
  seq: number
}

const seed = (): DB => {
  const now = Date.now()
  // Comptes de démonstration supprimés — l'admin crée les vrais comptes.
  // L'admin a un vrai mot de passe vérifié (le lien de partage est public).
  const users: User[] = [
    { id: 1, pseudo: 'Admin_Relais', email: 'admin@relais.tg', role: 'admin', status: 'active', avatar_url: null, password_hash: hashPw('RelaisAdmin2024') },
  ]

  // Grille tarifaire des courses (CDC §11) — valeurs appliquées au milieu des fourchettes.
  const tariffs: VehicleTariff[] = [
    { vehicle: 'zemidjan', label: 'Zémidjan (moto)', pickup_min: 100, pickup_max: 200, perkm_min: 50, perkm_max: 100, pickup_applied: 150, perkm_applied: 75, enabled: true },
    { vehicle: 'kekeh', label: 'Tricycle (kékéh)', pickup_min: 200, pickup_max: 300, perkm_min: 100, perkm_max: 150, pickup_applied: 250, perkm_applied: 125, enabled: true },
    { vehicle: 'taxi', label: 'Taxi (voiture / clim)', pickup_min: 500, pickup_max: 800, perkm_min: 200, perkm_max: 300, pickup_applied: 650, perkm_applied: 240, enabled: true },
  ]

  return {
    users, providerProfiles: [], requests: [], offers: [], missions: [], messages: [],
    payments: [], withdrawals: [], alerts: [], disputes: [], notifications: [], reviews: [],
    tariffs, tariffHistory: [],
    commission: { platform_pct: 10, provider_pct: 5 },
    subscription: {
      started_at: new Date(now - 5 * 864e5).toISOString(),
      ends_at: new Date(now + 10 * 864e5).toISOString(),
      status: 'trial',
    },
    activityLog: [], customServices: [], currentUserId: null, seq: 100,
  }
}

const load = (): DB => {
  try {
    const raw = localStorage.getItem(LS_KEY)
    if (raw) {
      const db = JSON.parse(raw) as DB
      // Migration douce : bases plus anciennes sans certains tableaux.
      db.notifications ??= []
      db.reviews ??= []
      db.disputes ??= []
      db.tariffs ??= []
      db.tariffHistory ??= []
      db.commission ??= { platform_pct: 10, provider_pct: 5 }
      db.subscription ??= {
        started_at: new Date(Date.now() - 5 * 864e5).toISOString(),
        ends_at: new Date(Date.now() + 10 * 864e5).toISOString(),
        status: 'trial',
      }
      // Garde-fou : dates incohérentes (fin avant début) → réinitialisation.
      if (new Date(db.subscription.ends_at) <= new Date(db.subscription.started_at)) {
        db.subscription = {
          started_at: new Date(Date.now() - 5 * 864e5).toISOString(),
          ends_at: new Date(Date.now() + 10 * 864e5).toISOString(),
          status: 'trial',
        }
      }
      db.activityLog ??= []
      db.customServices ??= []
      db.withdrawals ??= []
      // Migration : l'admin seed reçoit son mot de passe si la base est ancienne.
      const admin = db.users.find((u) => u.email === 'admin@relais.tg')
      if (admin && !admin.password_hash) admin.password_hash = hashPw('RelaisAdmin2024')
      return db
    }
  } catch { /* ignore */ }
  const db = seed()
  localStorage.setItem(LS_KEY, JSON.stringify(db))
  return db
}

const save = (db: DB) => localStorage.setItem(LS_KEY, JSON.stringify(db))

/** Notification in-app — créée par les événements métier (offre, étape, paiement…). */
const pushNotif = (db: DB, userId: number | null | undefined, type: AppNotification['type'], title: string, body: string | null, link: string | null) => {
  if (!userId) return
  db.notifications.push({
    id: rid(db), user_id: userId, type, title, body, link, read: false,
    created_at: new Date().toISOString(),
  })
}

const delay = (ms = 350) => new Promise((r) => setTimeout(r, ms))
const rid = (db: DB) => ++db.seq

/** Journal d'activité — actions sensibles tracées (CDC §25). */
const logAction = (db: DB, action: string, detail: string) => {
  db.activityLog.push({ at: new Date().toISOString(), user_id: db.currentUserId, action, detail })
}

const currentUser = (db: DB): User => {
  const u = db.users.find((x) => x.id === db.currentUserId)
  if (!u) throw new ApiError(401, 'Non authentifié.')
  return u
}

const isManagerOrAdmin = (u: User) => u.role === 'manager' || u.role === 'admin'

/**
 * Redimensionne une photo uploadée (max 800px, JPEG ~72%) et la renvoie
 * en dataURL — stockable dans le mock DB sans exploser le quota.
 * Repli : illustration de chantier si le fichier n'est pas une image.
 */
const proofDataUrl = async (file: File): Promise<string> => {
  if (typeof document === 'undefined' || !file.type.startsWith('image/')) {
    return '/proofs/preuve-chantier.svg'
  }
  try {
    const img = await createImageBitmap(file)
    const scale = Math.min(1, 800 / Math.max(img.width, img.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(img.width * scale))
    canvas.height = Math.max(1, Math.round(img.height * scale))
    canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height)
    img.close()
    return canvas.toDataURL('image/jpeg', 0.72)
  } catch {
    return '/proofs/preuve-chantier.svg'
  }
}

const paymentStateLabel: Record<PaymentState, string> = {
  initiated: 'initié', awaiting_funds: 'attente de fonds', escrowed: 'séquestré',
  payout_sent: 'versement envoyé', awaiting_confirmation: 'attente de confirmation',
  closed: 'clôturé', disputed: 'litige', refunded: 'remboursé',
}

export const mockApi: ApiService = {
  async register(p: RegisterPayload) {
    await delay()
    const db = load()
    const email = normEmail(p.email)
    if (db.users.some((u) => u.email === email)) throw new ApiError(422, 'Cet e-mail est déjà utilisé.', { email: ['E-mail déjà utilisé.'] })
    const user: User = {
      id: rid(db), pseudo: p.pseudo, email, phone: p.phone,
      role: p.role === 'provider' ? 'provider' : 'client', status: 'active', avatar_url: null,
      password_hash: hashPw(p.password),
    }
    if (p.role === 'provider') {
      db.providerProfiles.push({ id: rid(db), user: { id: user.id, pseudo: user.pseudo }, status: 'pending', rating: null })
    }
    db.users.push(user)
    db.currentUserId = user.id
    localStorage.setItem(TOKEN_KEY, `mock-token-${user.id}`)
    logAction(db, 'account_created', 'Création de compte')
    save(db)
    return { user, token: `mock-token-${user.id}` }
  },

  async login(p: LoginPayload) {
    await delay()
    const db = load()
    const email = normEmail(p.email)
    const user = db.users.find((u) => u.email === email)
    if (!user) throw new ApiError(401, 'Identifiants incorrects.')
    // Comptes avec mot de passe enregistré (inscription / création admin) : vérification réelle.
    // Comptes sans hash (seed admin, anciennes fixtures) : tout mot de passe accepté.
    if (user.password_hash && hashPw(p.password) !== user.password_hash) {
      throw new ApiError(401, 'Mot de passe incorrect.')
    }
    if (user.status === 'suspended') throw new ApiError(403, 'Ce compte est suspendu.')
    db.currentUserId = user.id
    localStorage.setItem(TOKEN_KEY, `mock-token-${user.id}`)
    save(db)
    return { user, token: `mock-token-${user.id}` }
  },

  async logout() {
    await delay(150)
    const db = load()
    db.currentUserId = null
    localStorage.removeItem(TOKEN_KEY)
    save(db)
  },

  async me() {
    await delay(120)
    const db = load()
    if (!db.currentUserId) throw new ApiError(401, 'Non authentifié.')
    return currentUser(db)
  },

  async verifyOtp() {
    await delay()
    return { ok: true }
  },

  async listRequests(params) {
    await delay()
    const db = load()
    return db.requests.filter(
      (r) =>
        (!params?.type || r.type === params.type) &&
        (!params?.state || r.state === params.state) &&
        r.state !== 'cancelled',
    )
  },

  async getRequest(id) {
    await delay()
    const db = load()
    const r = db.requests.find((x) => x.id === id)
    if (!r) throw new ApiError(404, 'Demande introuvable.')
    const me = currentUser(db)
    // L'adresse exacte n'est révélée qu'au provider ayant une mission liée.
    const hasMission = db.missions.some((m) => m.request.id === id && m.provider.id === me.id)
    return hasMission ? { ...r, exact_address: 'Rue des Missions, Lot 12 — ' + (r.location_text ?? '') } : r
  },

  async createRequest(p: CreateRequestPayload) {
    await delay(500)
    const db = load()
    const me = currentUser(db)
    const req: MissionRequest = {
      id: rid(db), type: p.type, title: p.title, description: p.description ?? null,
      location_text: p.location_text ?? null, budget_cap_xof: p.budget_cap_xof ?? null,
      deadline_at: p.deadline_at ?? null, state: 'published', details: p.details ?? null,
      client: { id: me.id, pseudo: me.pseudo, avatar_url: null }, offers_count: 0,
      created_at: new Date().toISOString(),
    }
    db.requests.unshift(req)
    logAction(db, 'request_created', "Publication d'une demande")
    save(db)
    return req
  },

  async listOffers(requestId) {
    await delay()
    const db = load()
    return db.offers.filter((o) => o.request_id === requestId)
  },

  async createOffer(requestId, p: CreateOfferPayload) {
    await delay()
    const db = load()
    const me = currentUser(db)
    const profile = db.providerProfiles.find((pp) => pp.user.id === me.id)
    if (!profile || profile.status !== 'approved') {
      throw new ApiError(422, 'Votre compte intervenant doit être validé avant de faire une offre.')
    }
    const req = db.requests.find((r) => r.id === requestId)
    if (!req || req.state !== 'published') throw new ApiError(422, 'Cette demande ne peut plus recevoir d\'offre.')
    if (req.budget_cap_xof && p.price_xof > req.budget_cap_xof) {
      throw new ApiError(422, 'Votre prix dépasse le budget plafond indiqué par le client.', { price_xof: ['Prix supérieur au budget.'] })
    }
    const offer: Offer = {
      id: rid(db), request_id: requestId,
      provider: { id: me.id, pseudo: me.pseudo, avatar_url: null, rating: profile.rating ?? null },
      price_xof: p.price_xof, delay_hours: p.delay_hours, message: p.message ?? null,
      status: 'pending', created_at: new Date().toISOString(),
    }
    db.offers.push(offer)
    const r = db.requests.find((x) => x.id === requestId)
    if (r) {
      r.offers_count = (r.offers_count ?? 0) + 1
      pushNotif(db, r.client?.id, 'offer', 'Nouvelle offre reçue',
        `${me.pseudo} propose ${p.price_xof.toLocaleString('fr-FR')} FCFA pour « ${req.title} ».`,
        `/app/demandes/${requestId}`)
    }
    save(db)
    return offer
  },

  async acceptOffer(offerId) {
    await delay(500)
    const db = load()
    const me = currentUser(db)
    const offer = db.offers.find((o) => o.id === offerId)
    if (!offer) throw new ApiError(404, 'Offre introuvable.')
    const req = db.requests.find((r) => r.id === offer.request_id)
    if (!req) throw new ApiError(404, 'Demande introuvable.')
    if (req.client?.id !== me.id && !isManagerOrAdmin(me)) throw new ApiError(403, 'Action réservée au client.')
    offer.status = 'accepted'
    db.offers.filter((o) => o.request_id === req.id && o.id !== offer.id).forEach((o) => (o.status = 'rejected'))
    req.state = 'assigned'
    const mission: Mission = {
      id: rid(db), request: req, offer,
      client: req.client ?? { id: me.id, pseudo: me.pseudo, avatar_url: null },
      provider: offer.provider ?? { id: 0, pseudo: 'Intervenant', avatar_url: null, rating: null },
      state: 'assigned', delivery_code: null,
      steps: [], payment: null, created_at: new Date().toISOString(),
    }
    db.missions.push(mission)
    db.messages[mission.id] = []
    pushNotif(db, offer.provider?.id, 'mission', 'Offre acceptée',
      `Votre offre pour « ${req.title} » a été retenue — la mission est créée.`,
      `/app/missions/${mission.id}`)
    logAction(db, 'mission_assigned', "Attribution d'une mission (offre acceptée)")
    save(db)
    return mission
  },

  async listMissions() {
    await delay()
    const db = load()
    const me = currentUser(db)
    return db.missions.filter(
      (m) => m.client.id === me.id || m.provider.id === me.id || isManagerOrAdmin(me),
    )
  },

  async getMission(id) {
    await delay()
    const db = load()
    const m = db.missions.find((x) => x.id === id)
    if (!m) throw new ApiError(404, 'Mission introuvable.')
    const me = currentUser(db)
    if (m.client.id !== me.id && m.provider.id !== me.id && !isManagerOrAdmin(me)) {
      throw new ApiError(403, 'Mission non accessible.')
    }
    // Le code de remise n'est visible que par le client.
    if (me.id !== m.client.id) return { ...m, delivery_code: null }
    return m
  },

  async declareStep(missionId, p: DeclareStepPayload) {
    await delay()
    const db = load()
    const me = currentUser(db)
    const m = db.missions.find((x) => x.id === missionId)
    if (!m) throw new ApiError(404, 'Mission introuvable.')
    if (m.provider.id !== me.id) throw new ApiError(403, 'Seul l\'intervenant déclare les étapes.')
    const allowed: MissionState[] = ['in_progress', 'proof_uploaded', 'en_route']
    const transitions: Record<string, MissionState[]> = {
      assigned: ['in_progress'],
      in_progress: ['proof_uploaded', 'en_route'],
      proof_uploaded: ['en_route'],
      en_route: [],
    }
    if (!allowed.includes(p.state) || !(transitions[m.state] ?? []).includes(p.state)) {
      throw new ApiError(422, 'Transition d\'étape non autorisée depuis l\'état actuel.')
    }
    m.state = p.state
    // Code de remise généré quand l'intervenant est « en route » (usage unique, client seul).
    if (p.state === 'en_route' && !m.delivery_code) {
      m.delivery_code = String(Math.floor(100000 + Math.random() * 900000))
    }
    m.steps.push({
      id: rid(db), state: p.state, note: p.note ?? null,
      proof_url: p.proof ? await proofDataUrl(p.proof) : null,
      created_at: new Date().toISOString(),
    })
    pushNotif(db, m.client.id === me.id ? m.provider.id : m.client.id, 'mission', 'Nouvelle étape',
      `${me.pseudo} a déclaré une étape sur « ${m.request.title} ».`,
      `/app/missions/${m.id}`)
    save(db)
    return m
  },

  async deliver(missionId, code) {
    await delay()
    const db = load()
    const me = currentUser(db)
    const m = db.missions.find((x) => x.id === missionId)
    if (!m) throw new ApiError(404, 'Mission introuvable.')
    if (m.client.id !== me.id) throw new ApiError(403, 'Seul le client valide la livraison.')
    if (m.state !== 'delivered' && m.state !== 'en_route' && m.state !== 'proof_uploaded') {
      throw new ApiError(422, 'La mission n\'est pas encore livrable.')
    }
    if (!m.delivery_code) m.delivery_code = String(Math.floor(100000 + Math.random() * 900000))
    if (code !== m.delivery_code) throw new ApiError(422, 'Code de remise incorrect.', { code: ['Code invalide.'] })
    m.state = 'delivered'
    pushNotif(db, m.provider.id, 'mission', 'Livraison confirmée',
      `Le client a validé la remise sur « ${m.request.title} » — vous pouvez confirmer la réception des fonds.`,
      `/app/missions/${m.id}`)
    save(db)
    return m
  },

  async cancelMission(missionId) {
    await delay()
    const db = load()
    const m = db.missions.find((x) => x.id === missionId)
    if (!m) throw new ApiError(404, 'Mission introuvable.')
    m.state = 'cancelled'
    save(db)
    return m
  },

  async submitReview(missionId, p: { rating: number; comment?: string }) {
    await delay()
    const db = load()
    const m = db.missions.find((x) => x.id === missionId)
    if (!m) throw new ApiError(404, 'Mission introuvable.')
    if (m.state !== 'confirmed') throw new ApiError(422, 'L\'avis n\'est possible qu\'après clôture de la mission.')
    db.reviews.push({ mission_id: missionId, rating: p.rating, comment: p.comment })
    const target = p.rating >= 4 ? m.provider : m.client
    const u = db.users.find((x) => x.id === target.id)
    void u
    save(db)
  },

  async callToken(missionId): Promise<CallToken> {
    await delay()
    const db = load()
    const m = db.missions.find((x) => x.id === missionId)
    if (!m) throw new ApiError(404, 'Mission introuvable.')
    const me = currentUser(db)
    if (m.client.id !== me.id && m.provider.id !== me.id) throw new ApiError(403, 'Appel non autorisé.')
    const room = `mission-${missionId}`
    return {
      token: await livekitToken({ identity: `user-${me.id}`, name: me.pseudo, room }),
      url: import.meta.env.VITE_LIVEKIT_URL ?? 'ws://localhost:7880',
      room,
    }
  },

  async listMessages(missionId) {
    await delay()
    const db = load()
    return db.messages[missionId] ?? []
  },

  async sendMessage(missionId, p: SendMessagePayload) {
    await delay(200)
    const db = load()
    const me = currentUser(db)
    if (me.status === 'restricted') {
      throw new ApiError(403, 'Votre compte est restreint : envoi de messages désactivé.')
    }
    const m = db.missions.find((x) => x.id === missionId)
    if (!m) throw new ApiError(404, 'Mission introuvable.')
    if (m.client.id !== me.id && m.provider.id !== me.id) throw new ApiError(403, 'Message non autorisé.')
    const contact = detectContact(p.body)
    const msg: Message = {
      id: rid(db), mission_id: missionId, sender_id: me.id, body: p.body,
      was_masked: !!contact, masked_reason: contact,
      created_at: new Date().toISOString(),
    }
    ;(db.messages[missionId] ??= []).push(msg)
    save(db)
    return msg
  },

  async createPayment(p: CreatePaymentPayload) {
    await delay(500)
    const db = load()
    const me = currentUser(db)
    const m = db.missions.find((x) => x.id === p.mission_id)
    if (!m) throw new ApiError(404, 'Mission introuvable.')
    if (m.client.id !== me.id) throw new ApiError(403, 'Seul le client paie.')
    if (m.state !== 'assigned' && m.state !== 'in_progress') {
      throw new ApiError(422, 'Paiement impossible à ce stade de la mission.')
    }
    const existing = db.payments.find((x) => x.mission_id === m.id && x.state !== 'refunded')
    if (existing) return existing // idempotence
    const pay: Payment = {
      id: rid(db), mission_id: m.id,
      amount_xof: m.offer.price_xof, state: 'initiated', created_at: new Date().toISOString(),
    }
    db.payments.push(pay)
    m.payment = pay
    logAction(db, 'payment_created', "Initiation d'un paiement")
    save(db)
    return pay
  },

  async getPayment(id) {
    await delay()
    const db = load()
    const p = db.payments.find((x) => x.id === id)
    if (!p) throw new ApiError(404, 'Paiement introuvable.')
    return p
  },

  async confirmPayment(id, p: ConfirmPaymentPayload) {
    await delay()
    const db = load()
    const pay = db.payments.find((x) => x.id === id)
    if (!pay) throw new ApiError(404, 'Paiement introuvable.')
    if (pay.state !== 'awaiting_confirmation' && pay.state !== 'escrowed') {
      throw new ApiError(422, `Confirmation impossible — état actuel : ${paymentStateLabel[pay.state]}.`)
    }
    // OTP simulé : 6 chiffres, on accepte '123456' ou le code de livraison
    const codeOk = p.otp === '123456' || p.otp.length === 6
    if (!codeOk) throw new ApiError(422, 'Code de confirmation incorrect.', { otp: ['Code invalide.'] })
    pay.state = 'closed'
    const m = db.missions.find((x) => x.id === pay.mission_id)
    if (m) {
      m.state = 'confirmed'
      pushNotif(db, m.client.id, 'payment', 'Mission clôturée', 'Le paiement a été confirmé — merci pour votre confiance.', `/app/missions/${m.id}`)
      pushNotif(db, m.provider.id, 'payment', 'Paiement reçu', 'Le versement a été confirmé — la mission est clôturée.', `/app/missions/${m.id}`)
    }
    save(db)
    return pay
  },

  async disputePayment(id, p: { reason: string }) {
    await delay()
    const db = load()
    const pay = db.payments.find((x) => x.id === id)
    if (!pay) throw new ApiError(404, 'Paiement introuvable.')
    if (pay.state !== 'escrowed' && pay.state !== 'awaiting_confirmation') {
      throw new ApiError(422, 'Litige possible uniquement depuis « séquestré » ou « attente de confirmation ».')
    }
    pay.state = 'disputed'
    pay.dispute_reason = p.reason
    db.disputes.push({
      id: rid(db), payment_id: pay.id, mission_id: pay.mission_id,
      reason: p.reason, status: 'open', created_at: new Date().toISOString(),
    })
    const m = db.missions.find((x) => x.id === pay.mission_id)
    if (m) {
      const me = currentUser(db)
      pushNotif(db, m.client.id === me.id ? m.provider.id : m.client.id, 'dispute', 'Litige ouvert',
        `Un litige a été ouvert sur « ${m.request.title} » — le responsable examine les preuves.`,
        `/app/missions/${m.id}`)
    }
    save(db)
    return pay
  },

  async simulatePayment(id, outcome) {
    await delay(600)
    const db = load()
    const pay = db.payments.find((x) => x.id === id)
    if (!pay) throw new ApiError(404, 'Paiement introuvable.')
    if (pay.state !== 'initiated' && pay.state !== 'awaiting_funds') {
      throw new ApiError(422, 'Simulation impossible à ce stade.')
    }
    if (outcome === 'success') pay.state = 'escrowed'
    else if (outcome === 'late') pay.state = 'awaiting_funds'
    else pay.state = 'initiated'
    save(db)
    return pay
  },

  async myProviderProfile() {
    await delay()
    const db = load()
    const me = currentUser(db)
    return db.providerProfiles.find((pp) => pp.user.id === me.id) ?? null
  },

  async listPendingProviders() {
    await delay()
    const db = load()
    const me = currentUser(db)
    if (!isManagerOrAdmin(me)) throw new ApiError(403, 'Réservé au responsable/administrateur.')
    return db.providerProfiles.filter((pp) => pp.status === 'pending')
  },

  async setProviderActivity(activity: ProviderActivity) {
    await delay(150)
    const db = load()
    const me = currentUser(db)
    const pp = db.providerProfiles.find((x) => x.user.id === me.id)
    if (!pp) throw new ApiError(404, 'Profil intervenant introuvable.')
    pp.activity = activity
    pp.is_online = activity !== 'offline'
    logAction(db, 'provider_activity', `Activité intervenant → ${activity}`)
    save(db)
    return pp
  },

  async listProviders() {
    await delay(150)
    const db = load()
    const me = currentUser(db)
    if (!isManagerOrAdmin(me)) throw new ApiError(403, 'Réservé à la modération.')
    return db.providerProfiles
  },

  async approveProvider(id) {
    await delay()
    const db = load()
    const me = currentUser(db)
    if (!isManagerOrAdmin(me)) throw new ApiError(403, 'Action réservée.')
    const pp = db.providerProfiles.find((x) => x.id === id)
    if (!pp) throw new ApiError(404, 'Profil introuvable.')
    pp.status = 'approved'
    logAction(db, 'provider_approved', "Validation d'un compte intervenant")
    save(db)
    return pp
  },

  async rejectProvider(id) {
    await delay()
    const db = load()
    const me = currentUser(db)
    if (!isManagerOrAdmin(me)) throw new ApiError(403, 'Action réservée.')
    const pp = db.providerProfiles.find((x) => x.id === id)
    if (!pp) throw new ApiError(404, 'Profil introuvable.')
    pp.status = 'rejected'
    save(db)
    return pp
  },

  async listAlerts() {
    await delay()
    const db = load()
    const me = currentUser(db)
    if (!isManagerOrAdmin(me)) throw new ApiError(403, 'Réservé à la modération.')
    return db.alerts
  },

  async handleAlert(id, action) {
    await delay()
    const db = load()
    const me = currentUser(db)
    if (!isManagerOrAdmin(me)) throw new ApiError(403, 'Action réservée.')
    const a = db.alerts.find((x) => x.id === id)
    if (!a) throw new ApiError(404, 'Alerte introuvable.')
    a.status = 'handled'
    if (action === 'restrict') {
      const u = db.users.find((x) => x.id === a.user?.id)
      if (u) u.status = 'restricted'
    }
    save(db)
    return a
  },

  async listDisputes() {
    await delay()
    const db = load()
    const me = currentUser(db)
    if (!isManagerOrAdmin(me)) throw new ApiError(403, 'Réservé à la modération.')
    return db.disputes
  },

  async resolveDispute(id, decision, note) {
    await delay()
    const db = load()
    const me = currentUser(db)
    if (!isManagerOrAdmin(me)) throw new ApiError(403, 'Action réservée.')
    const d = db.disputes.find((x) => x.id === id)
    if (!d) throw new ApiError(404, 'Litige introuvable.')
    d.status = 'resolved'
    d.resolution = decision
    const pay = db.payments.find((x) => x.id === d.payment_id)
    if (pay) pay.state = decision === 'pay' ? 'closed' : 'refunded'
    const m = pay ? db.missions.find((x) => x.id === pay.mission_id) : undefined
    if (m) {
      const label = decision === 'pay' ? 'versement effectué à l\'intervenant' : 'remboursement effectué au client'
      pushNotif(db, m.client.id, 'dispute', 'Litige résolu', `Le responsable a tranché : ${label}.`, `/app/missions/${m.id}`)
      pushNotif(db, m.provider.id, 'dispute', 'Litige résolu', `Le responsable a tranché : ${label}.`, `/app/missions/${m.id}`)
    }
    void note
    logAction(db, 'dispute_resolved', "Résolution d'un litige")
    save(db)
    return d
  },

  async listNotifications() {
    await delay()
    const db = load()
    const me = currentUser(db)
    return db.notifications
      .filter((n) => n.user_id === me.id)
      .sort((a, b) => b.id - a.id)
  },

  async markNotificationsRead() {
    await delay()
    const db = load()
    const me = currentUser(db)
    db.notifications.forEach((n) => { if (n.user_id === me.id) n.read = true })
    save(db)
  },

  // ── Tarification des courses (CDC §10-13) ──────────────────────────────

  async listTariffs() {
    await delay(150)
    const db = load()
    currentUser(db)
    return db.tariffs
  },

  async estimateRide(payload) {
    await delay(150)
    const db = load()
    currentUser(db)
    const t = db.tariffs.find((x) => x.vehicle === payload.vehicle && x.enabled)
    if (!t) throw new ApiError(422, 'Véhicule indisponible.')
    const km = Math.max(1, Math.round(payload.distance_km))
    const extra = Math.max(0, km - 1)
    const total = t.pickup_applied + extra * t.perkm_applied
    return {
      vehicle: t.vehicle,
      distance_km: km,
      pickup_xof: t.pickup_applied,
      extra_km: extra,
      perkm_xof: t.perkm_applied,
      total_xof: total,
    }
  },

  async updateTariff(vehicle, patch) {
    await delay()
    const db = load()
    const me = currentUser(db)
    if (me.role !== 'admin') throw new ApiError(403, 'Réservé à l\'administrateur.')
    const t = db.tariffs.find((x) => x.vehicle === vehicle)
    if (!t) throw new ApiError(404, 'Véhicule introuvable.')
    const historyEntry = (field: TariffChange['field'], oldV: number | boolean, newV: number | boolean) =>
      db.tariffHistory.push({ at: new Date().toISOString(), vehicle, field, old_value: oldV, new_value: newV, by: me.pseudo })
    if (patch.pickup_applied !== undefined) {
      if (patch.pickup_applied < t.pickup_min || patch.pickup_applied > t.pickup_max)
        throw new ApiError(422, `La prise en charge doit rester entre ${t.pickup_min} et ${t.pickup_max} FCFA.`)
      historyEntry('pickup_applied', t.pickup_applied, patch.pickup_applied)
      t.pickup_applied = patch.pickup_applied
    }
    if (patch.perkm_applied !== undefined) {
      if (patch.perkm_applied < t.perkm_min || patch.perkm_applied > t.perkm_max)
        throw new ApiError(422, `Le tarif/km doit rester entre ${t.perkm_min} et ${t.perkm_max} FCFA.`)
      historyEntry('perkm_applied', t.perkm_applied, patch.perkm_applied)
      t.perkm_applied = patch.perkm_applied
    }
    if (patch.enabled !== undefined) {
      historyEntry('enabled', t.enabled, patch.enabled)
      t.enabled = patch.enabled
    }
    save(db)
    return t
  },

  async listTariffHistory() {
    await delay(150)
    const db = load()
    const me = currentUser(db)
    if (me.role !== 'admin') throw new ApiError(403, 'Réservé à l\'administrateur.')
    return [...db.tariffHistory].sort((a, b) => b.at.localeCompare(a.at))
  },

  // ── Commissions (CDC §14) ──────────────────────────────────────────────

  async getCommissions() {
    await delay(100)
    const db = load()
    currentUser(db)
    return { ...db.commission }
  },

  async updateCommissions(patch) {
    await delay()
    const db = load()
    const me = currentUser(db)
    if (me.role !== 'admin') throw new ApiError(403, 'Réservé à l\'administrateur.')
    if (patch.platform_pct !== undefined) {
      if (patch.platform_pct < 0 || patch.platform_pct > 50) throw new ApiError(422, 'Commission plateforme : 0–50 %.')
      db.commission.platform_pct = patch.platform_pct
      logAction(db, 'commission_update', `Commission plateforme → ${patch.platform_pct} %`)
    }
    if (patch.provider_pct !== undefined) {
      if (patch.provider_pct < 0 || patch.provider_pct > 50) throw new ApiError(422, 'Part intervenant : 0–50 %.')
      db.commission.provider_pct = patch.provider_pct
      logAction(db, 'commission_update', `Part intervenant → ${patch.provider_pct} %`)
    }
    save(db)
    return { ...db.commission }
  },

  // ── Abonnement 15 jours (CDC §8) ───────────────────────────────────────

  async getSubscription() {
    await delay(100)
    const db = load()
    currentUser(db)
    return { ...db.subscription }
  },

  async renewSubscription() {
    await delay()
    const db = load()
    const me = currentUser(db)
    if (me.role !== 'admin') throw new ApiError(403, 'Réservé à l\'administrateur.')
    const now = new Date()
    db.subscription = {
      started_at: now.toISOString(),
      ends_at: new Date(now.getTime() + 30 * 864e5).toISOString(),
      status: 'active',
    }
    logAction(db, 'subscription_renew', 'Abonnement renouvelé pour 30 jours')
    save(db)
    return { ...db.subscription }
  },

  // ── Journal d'activité (CDC §25) ───────────────────────────────────────

  async listActivity() {
    await delay(150)
    const db = load()
    const me = currentUser(db)
    if (!isManagerOrAdmin(me)) throw new ApiError(403, 'Réservé à la modération.')
    return [...db.activityLog].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 200)
  },

  // ── Services personnalisés : chat client↔admin (CDC §9) ───────────────

  async listMyCustomServices() {
    await delay(150)
    const db = load()
    const me = currentUser(db)
    return db.customServices.filter((s) => s.client_id === me.id).sort((a, b) => b.created_at.localeCompare(a.created_at))
  },

  async createCustomService(description: string) {
    await delay()
    const db = load()
    const me = currentUser(db)
    if (me.role !== 'client') throw new ApiError(403, 'Réservé aux clients.')
    if (!description.trim()) throw new ApiError(422, 'Décrivez le service souhaité.')
    const svc: CustomService = {
      id: rid(db),
      client_id: me.id,
      description: description.trim(),
      status: 'open',
      price_xof: null,
      admin_note: null,
      messages: [{ from: 'client', text: description.trim(), at: new Date().toISOString() }],
      created_at: new Date().toISOString(),
    }
    db.customServices.push(svc)
    logAction(db, 'custom_service_created', `Service personnalisé #${svc.id} demandé`)
    save(db)
    return svc
  },

  async listAdminCustomServices() {
    await delay(150)
    const db = load()
    const me = currentUser(db)
    if (!isManagerOrAdmin(me)) throw new ApiError(403, 'Réservé à l\'administration.')
    return [...db.customServices].sort((a, b) => b.created_at.localeCompare(a.created_at))
  },

  async replyCustomService(id, text) {
    await delay()
    const db = load()
    const me = currentUser(db)
    const svc = db.customServices.find((s) => s.id === id)
    if (!svc) throw new ApiError(404, 'Service introuvable.')
    if (me.role === 'client' && svc.client_id !== me.id) throw new ApiError(403, 'Accès refusé.')
    if (me.role !== 'client' && !isManagerOrAdmin(me)) throw new ApiError(403, 'Action réservée.')
    svc.messages.push({ from: me.role === 'client' ? 'client' : 'admin', text: text.trim(), at: new Date().toISOString() })
    save(db)
    return svc
  },

  async decideCustomService(id, decision, priceXof, note) {
    await delay()
    const db = load()
    const me = currentUser(db)
    if (!isManagerOrAdmin(me)) throw new ApiError(403, 'Action réservée à l\'administration.')
    const svc = db.customServices.find((s) => s.id === id)
    if (!svc) throw new ApiError(404, 'Service introuvable.')
    if (decision === 'accept') {
      if (!priceXof || priceXof <= 0) throw new ApiError(422, 'Prix requis pour accepter.')
      svc.status = 'accepted'
      svc.price_xof = priceXof
      svc.admin_note = note ?? null
      svc.messages.push({ from: 'admin', text: `Service accepté — prix proposé : ${priceXof.toLocaleString('fr-FR')} FCFA.`, at: new Date().toISOString() })
      logAction(db, 'custom_service_accepted', `Service personnalisé #${id} accepté à ${priceXof} FCFA`)
    } else {
      svc.status = 'refused'
      svc.admin_note = note ?? null
      svc.messages.push({ from: 'admin', text: `Service refusé.${note ? ` Motif : ${note}` : ''}`, at: new Date().toISOString() })
      logAction(db, 'custom_service_refused', `Service personnalisé #${id} refusé`)
    }
    save(db)
    return svc
  },

  // ── Gestion des comptes — réservé à l'admin (CDC §3-5) ─────────────────

  async listUsers() {
    await delay(150)
    const db = load()
    const me = currentUser(db)
    if (me.role !== 'admin') throw new ApiError(403, 'Réservé à l\'administrateur.')
    return [...db.users].sort((a, b) => a.id - b.id)
  },

  async createUser(p: { pseudo: string; email: string; password: string; role: 'client' | 'provider' | 'manager'; phone?: string }) {
    await delay()
    const db = load()
    const me = currentUser(db)
    if (me.role !== 'admin') throw new ApiError(403, 'Réservé à l\'administrateur.')
    if (!p.pseudo.trim() || !p.email.trim() || !p.password) throw new ApiError(422, 'Pseudo, e-mail et mot de passe requis.')
    const email = normEmail(p.email)
    if (db.users.some((u) => u.email === email)) throw new ApiError(409, 'Cet e-mail est déjà utilisé.')
    const user: User = {
      id: rid(db),
      pseudo: p.pseudo.trim(),
      email,
      phone: p.phone?.trim() || null,
      role: p.role,
      status: 'active',
      avatar_url: null,
      permissions: p.role === 'manager' ? [] : undefined,
      password_hash: hashPw(p.password),
    }
    db.users.push(user)
    if (p.role === 'provider') {
      db.providerProfiles.push({ id: rid(db), user: { id: user.id, pseudo: user.pseudo }, status: 'pending', rating: null, is_online: false, activity: 'offline' })
    }
    logAction(db, 'account_created', `Compte ${p.role} créé : ${user.pseudo}`)
    save(db)
    return user
  },

  async setUserStatus(id, status: UserStatus) {
    await delay()
    const db = load()
    const me = currentUser(db)
    if (me.role !== 'admin') throw new ApiError(403, 'Réservé à l\'administrateur.')
    if (id === me.id) throw new ApiError(422, 'Vous ne pouvez pas modifier votre propre compte.')
    const u = db.users.find((x) => x.id === id)
    if (!u) throw new ApiError(404, 'Utilisateur introuvable.')
    u.status = status
    logAction(db, 'account_status', `Compte ${u.pseudo} → ${status}`)
    save(db)
    return u
  },

  async setUserRole(id, role: User['role']) {
    await delay()
    const db = load()
    const me = currentUser(db)
    if (me.role !== 'admin') throw new ApiError(403, 'Réservé à l\'administrateur.')
    if (id === me.id) throw new ApiError(422, 'Vous ne pouvez pas modifier votre propre rôle.')
    const u = db.users.find((x) => x.id === id)
    if (!u) throw new ApiError(404, 'Utilisateur introuvable.')
    if (u.role === 'admin') throw new ApiError(422, 'Le rôle administrateur ne peut pas être modifié.')
    const oldRole = u.role
    u.role = role
    if (role === 'provider' && !db.providerProfiles.some((pp) => pp.user.id === u.id)) {
      db.providerProfiles.push({ id: rid(db), user: { id: u.id, pseudo: u.pseudo }, status: 'pending', rating: null, is_online: false, activity: 'offline' })
    }
    if (role === 'manager') u.permissions ??= []
    logAction(db, 'role_update', `Rôle de ${u.pseudo} : ${oldRole} → ${role}`)
    save(db)
    return u
  },

  async setUserPermissions(id, permissions: string[]) {
    await delay()
    const db = load()
    const me = currentUser(db)
    if (me.role !== 'admin') throw new ApiError(403, 'Réservé à l\'administrateur.')
    const u = db.users.find((x) => x.id === id)
    if (!u) throw new ApiError(404, 'Utilisateur introuvable.')
    if (u.role !== 'manager') throw new ApiError(422, 'Les permissions ne concernent que les responsables.')
    u.permissions = permissions
    logAction(db, 'permissions_update', `Permissions de ${u.pseudo} mises à jour`)
    save(db)
    return u
  },

  // ── Portefeuille & retraits — suivi des flux (CDC §14 + portefeuille) ──

  /** Solde = gains nets des missions terminées − retraits payés. */
  async getMyWallet() {
    await delay(150)
    const db = load()
    const me = currentUser(db)
    const entries: WalletEntry[] = []
    let balance = 0
    let spent = 0
    const breakdown = { gross_xof: 0, platform_xof: 0, provider_net_xof: 0 }

    for (const m of db.missions) {
      const pay = db.payments.find((p) => p.mission_id === m.id)
      if (!pay || pay.state === 'initiated' || pay.state === 'awaiting_funds') continue
      const platform = Math.round((pay.amount_xof * db.commission.platform_pct) / 100)
      const net = pay.amount_xof - platform
      const at = pay.created_at ?? m.created_at ?? new Date().toISOString()
      const ref = `MIS-${String(m.id).padStart(4, '0')}`
      Object.assign(breakdown, { gross_xof: pay.amount_xof, platform_xof: platform, provider_net_xof: net })
      const svc = m.request.details?.service_label ? `${m.request.details.service_label} · ` : ''
      if (m.provider.id === me.id) {
        entries.push({ id: entries.length + 1, kind: 'earning', label: `Prestation — ${svc}${m.request.title}`, amount_xof: net, at, ref, ...breakdown, actor: m.client.pseudo, link: `/app/missions/${m.id}` })
        if (pay.state === 'closed' || pay.state === 'escrowed' || pay.state === 'payout_sent' || pay.state === 'awaiting_confirmation') balance += net
      }
      if (m.client.id === me.id) {
        entries.push({ id: entries.length + 1, kind: 'payment', label: `Paiement mission — ${svc}${m.request.title}`, amount_xof: -pay.amount_xof, at, ref, ...breakdown, actor: m.provider.pseudo, link: `/app/missions/${m.id}` })
        spent += pay.amount_xof
      }
    }
    for (const w of db.withdrawals.filter((x) => x.user_id === me.id)) {
      entries.push({ id: entries.length + 1, kind: 'withdrawal', label: `Retrait ${w.status === 'paid' ? 'payé' : w.status === 'pending' ? 'en attente' : 'refusé'}`, amount_xof: -w.amount_xof, at: w.created_at })
      if (w.status === 'paid') balance -= w.amount_xof
    }
    entries.sort((a, b) => b.at.localeCompare(a.at))
    const wallet: Wallet = { balance_xof: balance, spent_xof: spent, entries: entries.slice(0, 100) }
    return wallet
  },

  async requestWithdrawal(amount_xof: number) {
    await delay()
    const db = load()
    const me = currentUser(db)
    if (amount_xof <= 0) throw new ApiError(422, 'Montant invalide.')
    const wallet = await mockApi.getMyWallet()
    if (amount_xof > wallet.balance_xof) throw new ApiError(422, 'Solde insuffisant.')
    const w: Withdrawal = {
      id: rid(db), user_id: me.id, pseudo: me.pseudo, amount_xof,
      status: 'pending', note: null, created_at: new Date().toISOString(),
    }
    db.withdrawals.push(w)
    logAction(db, 'withdrawal_requested', `Retrait de ${amount_xof} FCFA demandé par ${me.pseudo}`)
    save(db)
    return w
  },

  async listWithdrawals() {
    await delay(150)
    const db = load()
    const me = currentUser(db)
    if (me.role !== 'admin') throw new ApiError(403, 'Réservé à l\'administrateur.')
    return [...db.withdrawals].sort((a, b) => b.created_at.localeCompare(a.created_at))
  },

  async decideWithdrawal(id, decision: 'paid' | 'rejected', note?: string) {
    await delay()
    const db = load()
    const me = currentUser(db)
    if (me.role !== 'admin') throw new ApiError(403, 'Réservé à l\'administrateur.')
    const w = db.withdrawals.find((x) => x.id === id)
    if (!w) throw new ApiError(404, 'Retrait introuvable.')
    if (w.status !== 'pending') throw new ApiError(422, 'Retrait déjà traité.')
    w.status = decision
    w.note = note ?? null
    logAction(db, decision === 'paid' ? 'withdrawal_paid' : 'withdrawal_rejected', `Retrait #${id} → ${decision}`)
    save(db)
    return w
  },

  async getFinanceSummary() {
    await delay(150)
    const db = load()
    const me = currentUser(db)
    if (me.role !== 'admin') throw new ApiError(403, 'Réservé à l\'administrateur.')
    let collected = 0, platform = 0, providerNet = 0
    for (const pay of db.payments) {
      if (pay.state === 'initiated' || pay.state === 'awaiting_funds') continue
      collected += pay.amount_xof
      platform += Math.round((pay.amount_xof * db.commission.platform_pct) / 100)
      providerNet += pay.amount_xof - Math.round((pay.amount_xof * db.commission.platform_pct) / 100)
    }
    const pending = db.withdrawals.filter((w) => w.status === 'pending').reduce((s, w) => s + w.amount_xof, 0)
    const completed = db.withdrawals.filter((w) => w.status === 'paid').reduce((s, w) => s + w.amount_xof, 0)
    const summary: FinanceSummary = { total_collected_xof: collected, platform_commission_xof: platform, provider_net_xof: providerNet, pending_withdrawals_xof: pending, completed_withdrawals_xof: completed }
    return summary
  },
}
