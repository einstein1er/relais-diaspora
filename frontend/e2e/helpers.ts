import type { Page } from '@playwright/test'

/**
 * Helpers e2e — la base mock est seedée en localStorage (`relais_mock_db_v4`).
 * Les comptes démo ont été supprimés : chaque test injecte ses propres utilisateurs
 * puis se connecte via l'UI (mot de passe libre en mode mock).
 */

const LS_KEY = 'relais_mock_db_v4'
const BASE = 'http://localhost:5174'
const iso = (h: number) => new Date(Date.now() - h * 3600_000).toISOString()

export function testDb() {
  const users = [
    { id: 1, pseudo: 'Afi_M', email: 'afi@example.com', role: 'client', status: 'active', avatar_url: null },
    { id: 2, pseudo: 'Kossi_R', email: 'kossi@example.com', role: 'provider', status: 'active', avatar_url: null },
    { id: 3, pseudo: 'Mawuli_D', email: 'mawuli@example.com', role: 'provider', status: 'active', avatar_url: null },
    { id: 4, pseudo: 'Essi_G', email: 'essi@example.com', role: 'provider', status: 'active', avatar_url: null },
    { id: 5, pseudo: 'Komlan_V', email: 'komlan@example.com', role: 'manager', status: 'active', avatar_url: null },
    { id: 6, pseudo: 'Admin_Relais', email: 'admin@relais.tg', role: 'admin', status: 'active', avatar_url: null },
  ]
  const providerProfiles = [
    { id: 1, user: { id: 2, pseudo: 'Kossi_R' }, category: 'Courses & livraisons', status: 'approved', rating: 4.8, is_online: true, activity: 'available' },
    { id: 2, user: { id: 3, pseudo: 'Mawuli_D' }, category: 'Services à domicile', status: 'approved', rating: 4.5, is_online: false, activity: 'offline' },
    { id: 3, user: { id: 4, pseudo: 'Essi_G' }, category: 'Gardiennage', status: 'pending', rating: null, is_online: false, activity: 'offline' },
  ]
  const requests = [
    {
      id: 1, type: 'course', title: 'Course supermarché — Carrefour Lomé',
      description: 'Faire les courses pour la semaine.', location_text: 'Bè, Lomé',
      budget_cap_xof: 45000, deadline_at: iso(-48), state: 'assigned',
      details: { items: [{ name: 'Riz 25kg', quantity: 1 }, { name: 'Huile 5L', quantity: 1 }], receipt_required: true },
      client: { id: 1, pseudo: 'Afi_M', avatar_url: null }, offers_count: 1, created_at: iso(-30),
    },
    {
      id: 2, type: 'service', title: 'Plomberie — fuite robinet cuisine',
      description: 'Le robinet de la cuisine fuit.', location_text: 'Cococodji, Lomé',
      budget_cap_xof: 30000, deadline_at: iso(-24), state: 'published',
      details: { category: 'Plomberie', appointment_at: iso(-24), report_expected: true },
      client: { id: 1, pseudo: 'Afi_M', avatar_url: null }, offers_count: 0, created_at: iso(-20),
    },
    {
      id: 3, type: 'house', title: 'Garde de maison 2 semaines',
      description: 'Surveillance et arrosage pendant mon absence.', location_text: 'Adidogomé, Lomé',
      budget_cap_xof: 60000, state: 'published',
      details: { period_start: iso(-24 * 14), period_end: iso(-24 * 7), photos_count: 0 },
      client: { id: 1, pseudo: 'Afi_M', avatar_url: null }, offers_count: 0, created_at: iso(-10),
    },
    {
      id: 4, type: 'construction', title: 'Construction — villa standing',
      description: 'Construction d\'une villa 4 pièces.', location_text: 'Kévé, Lomé',
      budget_cap_xof: 8000000, state: 'published',
      details: {
        milestones: [
          { label: 'Fondations', amount_xof: 2000000, paid: false },
          { label: 'Gros œuvre', amount_xof: 3500000, paid: false },
          { label: 'Finitions', amount_xof: 2500000, paid: false },
        ],
        dated_proofs: true,
      },
      client: { id: 1, pseudo: 'Afi_M', avatar_url: null }, offers_count: 0, created_at: iso(-5),
    },
  ]
  const offers = [
    {
      id: 1, request_id: 1, provider_id: 2,
      provider: { id: 2, pseudo: 'Kossi_R', avatar_url: null, rating: 4.8 },
      price_xof: 42000, delay_hours: 24, message: 'Je peux passer demain matin.', status: 'accepted', created_at: iso(-28),
    },
  ]
  const mission = {
    id: 1,
    request: { ...requests[0], state: 'in_progress' },
    offer: offers[0],
    client: { id: 1, pseudo: 'Afi_M', avatar_url: null },
    provider: { id: 2, pseudo: 'Kossi_R', avatar_url: null, rating: 4.8 },
    state: 'in_progress',
    delivery_code: '4821',
    steps: [
      { id: 1, state: 'in_progress', note: 'Courses en cours', created_at: iso(-20) },
    ],
    payment: { id: 1, mission_id: 1, amount_xof: 42000, state: 'escrowed', created_at: iso(-28) },
    created_at: iso(-28),
  }
  const missions = [mission]
  const messages = [
    { id: 1, mission_id: 1, sender_id: 2, body: 'Bonjour, je suis en route pour le supermarché.', was_masked: false, created_at: iso(-19) },
    { id: 2, mission_id: 1, sender_id: 1, body: 'Parfait, merci !', was_masked: false, created_at: iso(-18) },
  ]
  const notifications = [
    { id: 1, user_id: 1, type: 'mission', title: 'Mission démarrée', body: 'Kossi_R a commencé votre mission.', link: '/app/missions/1', read: false, created_at: iso(-19) },
    { id: 2, user_id: 2, type: 'offer', title: 'Nouvelle demande', body: 'Course supermarché publiée.', link: '/app/intervenant/demandes', read: false, created_at: iso(-30) },
    { id: 3, user_id: 1, type: 'payment', title: 'Paiement séquestré', body: '42 000 F sont en séquestre.', link: '/app/missions/1', read: true, created_at: iso(-28) },
  ]
  const payments = [mission.payment]
  const alerts = [
    { id: 1, type: 'contact_detected', level: 'medium', user: { id: 4, pseudo: 'Essi_G' }, context: 'chat mission', message_preview: 'donne-moi ton numéro', status: 'open', created_at: iso(-10) },
  ]
  const disputes = [
    { id: 1, payment_id: 1, mission_id: 1, reason: 'Colis non conforme', status: 'open', resolution: null, created_at: iso(-5) },
  ]
  const tariffs = [
    { vehicle: 'zemidjan', label: 'Zémidjan (moto)', pickup_min: 100, pickup_max: 200, perkm_min: 50, perkm_max: 100, pickup_applied: 150, perkm_applied: 75, enabled: true },
    { vehicle: 'kekeh', label: 'Tricycle (kékéh)', pickup_min: 200, pickup_max: 300, perkm_min: 100, perkm_max: 150, pickup_applied: 250, perkm_applied: 125, enabled: true },
    { vehicle: 'taxi', label: 'Taxi (voiture / clim)', pickup_min: 500, pickup_max: 800, perkm_min: 200, perkm_max: 300, pickup_applied: 650, perkm_applied: 240, enabled: true },
  ]
  return {
    users, providerProfiles, requests, offers, missions, messages, payments,
    withdrawals: [], alerts, disputes, notifications, reviews: [],
    tariffs, tariffHistory: [],
    commission: { platform_pct: 10, provider_pct: 5 },
    subscription: {
      started_at: new Date(Date.now() - 5 * 864e5).toISOString(),
      ends_at: new Date(Date.now() + 10 * 864e5).toISOString(),
      status: 'trial',
    },
    activityLog: [], customServices: [], currentUserId: null, seq: 100,
  }
}

/** Injecte la fixture une seule fois par contexte (ne réécrit pas après login). */
export async function seedApp(page: Page) {
  await page.addInitScript(
    ([key, db]) => {
      if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(db))
    },
    [LS_KEY, testDb()] as const,
  )
}

/** Connexion via l'UI — le mock accepte n'importe quel mot de passe. */
export async function loginAs(page: Page, email: string) {
  await page.goto(`${BASE}/connexion`)
  await page.getByLabel(/e-mail|email/i).fill(email)
  await page.getByRole('textbox', { name: 'Mot de passe' }).fill('demo')
  await page.getByRole('button', { name: /connecter/i }).click()
  await page.waitForURL('**/app**', { timeout: 10000 })
}
