import { test, expect } from '@playwright/test'
test('wizard course : achat vs colis', async ({ page }) => {
  await page.goto('http://localhost:5174/connexion')
  await page.evaluate(async () => {
    localStorage.clear(); sessionStorage.clear()
    await new Promise((r) => { const q = indexedDB.deleteDatabase('relais-offline'); q.onsuccess = q.onerror = q.onblocked = () => r(null) })
  })
  await page.reload()
  await page.getByLabel(/e-mail|email/i).fill('afi@example.com')
  await page.getByLabel(/mot de passe/i).fill('demo')
  await page.getByRole('button', { name: /connecter/i }).click()
  await page.waitForURL('**/app**', { timeout: 8000 })
  await page.goto('http://localhost:5174/app/demandes/nouvelle')
  await page.waitForTimeout(800)
  // Étape 1 : choisir Course
  await page.locator('button').filter({ hasText: 'Course' }).first().click()
  await page.getByRole('button', { name: /Continuer/ }).click()
  await page.waitForTimeout(500)
  // Sélecteur de mode visible
  await expect(page.getByText('Type de course')).toBeVisible()
  await expect(page.getByText('Articles à acheter')).toBeVisible()
  // Basculer en colis
  await page.getByRole('radio', { name: /Récupération de colis/ }).click()
  await expect(page.getByText('Contenu du colis (optionnel)')).toBeVisible()
  await expect(page.getByText(/pas de reçu/i).first()).toBeVisible()
})
