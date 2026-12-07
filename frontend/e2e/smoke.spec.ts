import { test, expect } from '@playwright/test'

/**
 * Parcours de fumée : onboarding → connexion démo → tableau de bord.
 * Le mode mocks (VITE_USE_MOCKS=true dans .env) rend tout fonctionnel sans backend.
 */

test('onboarding → connexion → tableau de bord client', async ({ page }) => {
  await page.goto('/')
  // 3 slides d'onboarding
  await expect(page.getByText('Confiez, on s’en occupe')).toBeVisible()
  await page.getByRole('button', { name: 'Suivant' }).click()
  await page.getByRole('button', { name: 'Suivant' }).click()
  await page.getByRole('button', { name: 'Créer un compte' }).click()
  await expect(page).toHaveURL(/\/inscription/)

  await page.getByRole('link', { name: 'Se connecter' }).click()
  await expect(page).toHaveURL(/\/connexion/)

  // Compte démo client : n'importe quel mot de passe accepté en mode mocks
  await page.getByLabel('E-mail').fill('afi@example.com')
  await page.getByLabel('Mot de passe').fill('demo')
  await page.getByRole('button', { name: 'Se connecter' }).click()

  await expect(page).toHaveURL(/\/app/)
  await expect(page.getByRole('heading', { name: 'Afi_M' })).toBeVisible()
  await expect(page.getByText('Que puis-je confier ?')).toBeVisible()
})

test('une page protégée redirige vers la connexion', async ({ page }) => {
  await page.goto('/app/missions')
  await expect(page).toHaveURL(/\/connexion/)
})
