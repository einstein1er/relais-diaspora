import { test, type Page } from '@playwright/test'
import { seedApp, loginAs } from './helpers'

/**
 * Génère des captures PNG de toutes les interfaces (rôle par rôle)
 * pour la maquette Google Stitch. Sortie : captures-relais-diaspora/ sur le Bureau.
 */
const OUT = 'C:/Users/ADN GOLFE1/Desktop/captures-relais-diaspora'

async function shoot(page: Page, name: string, path: string) {
  await page.goto(path)
  await page.waitForLoadState('networkidle').catch(() => {})
  await page.waitForTimeout(700)
  await page.screenshot({ path: `${OUT}/${name}.png` })
  console.log('✓', name)
}

test.describe.configure({ mode: 'serial', timeout: 180_000 })

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
})

test('invité — onboarding, connexion, inscription, OTP', async ({ page }) => {
  await seedApp(page)
  await shoot(page, '01-invite-bienvenue', '/bienvenue')
  await shoot(page, '02-invite-connexion', '/connexion')
  await shoot(page, '03-invite-inscription', '/inscription')
  await shoot(page, '04-invite-verification', '/verification')
})

test('client — tout le parcours client', async ({ page }) => {
  await seedApp(page)
  await loginAs(page, 'afi@example.com')
  const routes: [string, string][] = [
    ['05-client-accueil', '/app'],
    ['06-client-services', '/app/services'],
    ['07-client-service-detail', '/app/services/plomberie'],
    ['08-client-services-perso', '/app/services/perso'],
    ['09-client-demandes', '/app/demandes'],
    ['10-client-demande-nouvelle', '/app/demandes/nouvelle'],
    ['11-client-demande-detail', '/app/demandes/1'],
    ['12-client-missions', '/app/missions'],
    ['13-client-mission-detail', '/app/missions/1'],
    ['14-client-portefeuille', '/app/portefeuille'],
    ['15-client-profil', '/app/profil'],
    ['16-client-parametres', '/app/parametres'],
    ['17-client-notifications', '/app/notifications'],
    ['18-client-nouveautes', '/app/nouveautes'],
  ]
  for (const [name, path] of routes) await shoot(page, name, path)
})

test('intervenant — demandes, statut, missions, portefeuille', async ({ page }) => {
  await seedApp(page)
  await loginAs(page, 'kossi@example.com')
  const routes: [string, string][] = [
    ['19-intervenant-accueil', '/app'],
    ['20-intervenant-demandes', '/app/intervenant/demandes'],
    ['21-intervenant-statut', '/app/intervenant/statut'],
    ['22-intervenant-missions', '/app/missions'],
    ['23-intervenant-mission-detail', '/app/missions/1'],
    ['24-intervenant-portefeuille', '/app/portefeuille'],
    ['25-intervenant-profil', '/app/profil'],
  ]
  for (const [name, path] of routes) await shoot(page, name, path)
})

test('responsable — modération, alertes, litiges', async ({ page }) => {
  await seedApp(page)
  await loginAs(page, 'komlan@example.com')
  const routes: [string, string][] = [
    ['26-responsable-accueil', '/app'],
    ['27-responsable-comptes', '/app/responsable'],
    ['28-responsable-alertes', '/app/responsable/alertes'],
    ['29-responsable-litiges', '/app/responsable/litiges'],
    ['30-responsable-profil', '/app/profil'],
  ]
  for (const [name, path] of routes) await shoot(page, name, path)
})

test('admin — paramètres, tarifs, journal, supervision, comptes, finances', async ({ page }) => {
  await seedApp(page)
  // Le mock impose un mot de passe fixe au compte admin seedé.
  await page.goto('http://localhost:5174/connexion')
  await page.getByLabel(/e-mail|email/i).fill('admin@relais.tg')
  await page.getByRole('textbox', { name: 'Mot de passe' }).fill('RelaisAdmin2026')
  await page.getByRole('button', { name: /connecter/i }).click()
  await page.waitForURL('**/app**', { timeout: 10000 })
  const routes: [string, string][] = [
    ['31-admin-accueil', '/app'],
    ['32-admin-parametres', '/app/admin/parametres'],
    ['33-admin-tarifs', '/app/admin/tarifs'],
    ['34-admin-journal', '/app/admin/journal'],
    ['35-admin-supervision', '/app/admin/supervision'],
    ['36-admin-services-perso', '/app/admin/services-perso'],
    ['37-admin-comptes', '/app/admin/comptes'],
    ['38-admin-finances', '/app/admin/finances'],
    ['39-admin-responsable', '/app/responsable'],
    ['40-admin-profil', '/app/profil'],
  ]
  for (const [name, path] of routes) await shoot(page, name, path)
})
