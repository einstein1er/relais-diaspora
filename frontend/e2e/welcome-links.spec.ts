import { test, expect } from '@playwright/test'

/**
 * Non-régression : les accès discrets de l'écran d'accueil
 * (« Se connecter » en haut, « S'inscrire » en bas) doivent être
 * cliquables — un <main> voisin ne doit pas intercepter les clics.
 */
test('liens discrets de l’accueil mènent aux bonnes pages', async ({ page }) => {
  await page.goto('/')
  await page.waitForTimeout(3500) // fin de l’animation d’entrée

  await page.getByRole('button', { name: 'Se connecter' }).click()
  await expect(page).toHaveURL(/\/connexion/)

  await page.goto('/')
  await page.waitForTimeout(3500)
  await page.getByRole('button', { name: 'S’inscrire' }).click()
  await expect(page).toHaveURL(/\/inscription/)
})
