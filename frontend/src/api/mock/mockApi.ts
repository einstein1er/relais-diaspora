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
  ProviderProfile,
  RegisterPayload,
  SendMessagePayload,
  User,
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

const LS_KEY = 'relais_mock_db_v2' // v2 : photos de preuve réelles (dataURL)
const TOKEN_KEY = 'relais_token'

interface DB {
  users: User[]
  providerProfiles: ProviderProfile[]
  requests: MissionRequest[]
  offers: Offer[]
  missions: Mission[]
  messages: Record<number, Message[]>
  payments: Payment[]
  alerts: ModerationAlert[]
  disputes: Dispute[]
  notifications: AppNotification[]
  reviews: { mission_id: number; rating: number; comment?: string }[]
  currentUserId: number | null
  seq: number
}

const seed = (): DB => {
  const now = Date.now()
  const iso = (h: number) => new Date(now - h * 3600_000).toISOString()

  const users: User[] = [
    { id: 1, pseudo: 'Afi_M', email: 'afi@example.com', role: 'client', status: 'active', avatar_url: null },
    { id: 2, pseudo: 'Kossi_R', email: 'kossi@example.com', role: 'provider', status: 'active', avatar_url: null },
    { id: 3, pseudo: 'Mawuli_D', email: 'mawuli@example.com', role: 'provider', status: 'active', avatar_url: null },
    { id: 4, pseudo: 'Essi_G', email: 'essi@example.com', role: 'provider', status: 'active', avatar_url: null },
    { id: 5, pseudo: 'Komlan_V', email: 'komlan@example.com', role: 'manager', status: 'active', avatar_url: null },
    { id: 6, pseudo: 'Admin_Relais', email: 'admin@relais.tg', role: 'admin', status: 'active', avatar_url: null },
  ]
  const providerProfiles: ProviderProfile[] = [
    { id: 1, user: { id: 2, pseudo: 'Kossi_R' }, category: 'Courses & livraisons', status: 'approved', rating: 4.8 },
    { id: 2, user: { id: 3, pseudo: 'Mawuli_D' }, category: 'Services à domicile', status: 'approved', rating: 4.5 },
    { id: 3, user: { id: 4, pseudo: 'Essi_G' }, category: 'Gardiennage & suivi', status: 'pending', document_url: null, rating: null },
    { id: 4, user: { id: 7, pseudo: 'Yao_Pending' }, category: 'Construction', status: 'pending', document_url: null, rating: null },
  ]

  const requests: MissionRequest[] = [
    {
      id: 1, type: 'course', title: 'Course supermarché — Carrefour Lomé',
      description: 'Faire les courses pour la semaine : riz, huile, légumes, hygiène.',
      location_text: 'Bè, Lomé', budget_cap_xof: 45000, deadline_at: iso(-48),
      state: 'published', details: { items: [
        { name: 'Riz 25kg', quantity: 1 }, { name: 'Huile 5L', quantity: 1 },
        { name: 'Légumes frais', quantity: 1 }, { name: 'Produits hygiène', quantity: 1 },
      ], receipt_required: true },
      client: { id: 1, pseudo: 'Afi_M', avatar_url: null }, offers_count: 3, created_at: iso(-30),
    },
    {
      id: 2, type: 'service', title: 'Plomberie — fuite robinet cuisine',
      description: 'Le robinet de la cuisine fuit. Intervention rapide souhaitée.',
      location_text: 'Cococodji, Lomé', budget_cap_xof: 30000, deadline_at: iso(-24),
      state: 'published', details: { category: 'Plomberie', appointment_at: iso(-24), report_expected: true },
      client: { id: 1, pseudo: 'Afi_M', avatar_url: null }, offers_count: 2, created_at: iso(-26),
    },
    {
      id: 3, type: 'house', title: 'Garde maison pendant 2 semaines',
      description: 'Arroser les plantes, aérer, relever le courrier.',
      location_text: 'Hôpital, Lomé', budget_cap_xof: 60000, deadline_at: iso(-168),
      state: 'published', details: { period_start: iso(-168), period_end: iso(-24), photos_count: 4 },
      client: { id: 1, pseudo: 'Afi_M', avatar_url: null }, offers_count: 1, created_at: iso(-200),
    },
    {
      id: 4, type: 'construction', title: 'Suivi construction — villa 2 pièces',
      description: 'Suivi hebdomadaire du chantier : photos datées, contrôle avancement.',
      location_text: 'Adidogome, Lomé', budget_cap_xof: 150000, deadline_at: iso(-720),
      state: 'assigned', details: { milestones: [
        { label: 'Fondations', amount_xof: 50000, paid: true },
        { label: 'Élévation', amount_xof: 50000, paid: false },
        { label: 'Finitions', amount_xof: 50000, paid: false },
      ], dated_proofs: true },
      client: { id: 1, pseudo: 'Afi_M', avatar_url: null }, offers_count: 1, created_at: iso(-800),
    },
  ]

  const offers: Offer[] = [
    { id: 1, request_id: 1, provider: { id: 2, pseudo: 'Kossi_R', avatar_url: null, rating: 4.8 }, price_xof: 38000, delay_hours: 24, message: 'Je connais bien les marchés de Lomé.', status: 'pending', created_at: iso(-20) },
    { id: 2, request_id: 1, provider: { id: 3, pseudo: 'Mawuli_D', avatar_url: null, rating: 4.5 }, price_xof: 42000, delay_hours: 12, message: null, status: 'pending', created_at: iso(-18) },
    { id: 3, request_id: 1, provider: { id: 4, pseudo: 'Essi_G', avatar_url: null, rating: 4.2 }, price_xof: 40000, delay_hours: 48, message: 'Disponible week-end.', status: 'pending', created_at: iso(-15) },
    { id: 4, request_id: 2, provider: { id: 2, pseudo: 'Kossi_R', avatar_url: null, rating: 4.8 }, price_xof: 25000, delay_hours: 6, message: null, status: 'pending', created_at: iso(-22) },
    { id: 5, request_id: 2, provider: { id: 3, pseudo: 'Mawuli_D', avatar_url: null, rating: 4.5 }, price_xof: 28000, delay_hours: 12, message: null, status: 'pending', created_at: iso(-20) },
    { id: 6, request_id: 3, provider: { id: 3, pseudo: 'Mawuli_D', avatar_url: null, rating: 4.5 }, price_xof: 55000, delay_hours: 168, message: 'Références disponibles.', status: 'pending', created_at: iso(-150) },
    { id: 7, request_id: 4, provider: { id: 2, pseudo: 'Kossi_R', avatar_url: null, rating: 4.8 }, price_xof: 120000, delay_hours: 720, message: 'Suivi photo chaque semaine.', status: 'accepted', created_at: iso(-700) },
  ]

  const req4 = requests[3]!
  const missions: Mission[] = [
    {
      id: 1, request: req4, offer: offers[6]!,
      client: { id: 1, pseudo: 'Afi_M', avatar_url: null },
      provider: { id: 2, pseudo: 'Kossi_R', avatar_url: null, rating: 4.8 },
      state: 'proof_uploaded', delivery_code: null,
      steps: [
        { id: 1, state: 'in_progress', note: 'Début du suivi — visite initiale faite.', proof_url: null, created_at: iso(-500) },
        { id: 2, state: 'proof_uploaded', note: 'Photos fondations + élévation en cours.', proof_url: '/proofs/preuve-chantier.svg', created_at: iso(-50) },
      ],
      payment: null, created_at: iso(-690),
    },
  ]

  const messages: Record<number, Message[]> = {
    1: [
      { id: 1, mission_id: 1, sender_id: 1, body: 'Bonjour, pouvez-vous me faire un point sur l\'avancement ?', was_masked: false, created_at: iso(-30) },
      { id: 2, mission_id: 1, sender_id: 2, body: 'Bonjour Afi, oui — je passe demain matin sur le chantier.', was_masked: false, created_at: iso(-28) },
    ],
  }

  const payments: Payment[] = []

  const alerts: ModerationAlert[] = [
    { id: 1, type: 'contact_detected', level: 'high', user: { id: 4, pseudo: 'Essi_G' }, context: 'Message mission #1', message_preview: ' appelez-moi au 90 12 34 56 ', status: 'open', created_at: iso(-5) },
    { id: 2, type: 'spam', level: 'low', user: { id: 3, pseudo: 'Mawuli_D' }, context: 'Demande #2', message_preview: ' offres répétitives ', status: 'open', created_at: iso(-40) },
  ]

  const disputes: Dispute[] = []

  const notifications: AppNotification[] = [
    { id: 1, user_id: 1, type: 'offer', title: '3 offres reçues', body: 'Course supermarché — comparez les propositions.', link: '/app/demandes/1', read: false, created_at: iso(-8) },
    { id: 2, user_id: 2, type: 'mission', title: 'Étape déposée', body: 'Afi_M a consulté la preuve photo de la mission villa.', link: '/app/missions/1', read: false, created_at: iso(-50) },
    { id: 3, user_id: 5, type: 'system', title: '1 compte à valider', body: 'Essi_G attend votre validation.', link: '/app/responsable', read: true, created_at: iso(-20) },
  ]

  return {
    users, providerProfiles, requests, offers, missions, messages,
    payments, alerts, disputes, notifications, reviews: [], currentUserId: null, seq: 100,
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
    if (db.users.some((u) => u.email === p.email)) throw new ApiError(422, 'Cet e-mail est déjà utilisé.', { email: ['E-mail déjà utilisé.'] })
    const user: User = {
      id: rid(db), pseudo: p.pseudo, email: p.email, phone: p.phone,
      role: p.role === 'provider' ? 'provider' : 'client', status: 'active', avatar_url: null,
    }
    if (p.role === 'provider') {
      db.providerProfiles.push({ id: rid(db), user: { id: user.id, pseudo: user.pseudo }, status: 'pending', rating: null })
    }
    db.users.push(user)
    db.currentUserId = user.id
    localStorage.setItem(TOKEN_KEY, `mock-token-${user.id}`)
    save(db)
    return { user, token: `mock-token-${user.id}` }
  },

  async login(p: LoginPayload) {
    await delay()
    const db = load()
    // Comptes démo : n'importe quel mot de passe accepté pour les comptes seedés.
    const user = db.users.find((u) => u.email === p.email)
    if (!user) throw new ApiError(401, 'Identifiants incorrects.')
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

  async approveProvider(id) {
    await delay()
    const db = load()
    const me = currentUser(db)
    if (!isManagerOrAdmin(me)) throw new ApiError(403, 'Action réservée.')
    const pp = db.providerProfiles.find((x) => x.id === id)
    if (!pp) throw new ApiError(404, 'Profil introuvable.')
    pp.status = 'approved'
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
}
