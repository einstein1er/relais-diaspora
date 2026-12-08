import { test, expect } from '@playwright/test'
import { seedApp, loginAs } from './helpers'
test('wizard course : achat vs colis', async ({ page }) => {
  await seedApp(page)
  await loginAs(page, 'afi@example.com')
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
  await page.getByRole('radio', { name: /Colis/ }).click()
  await expect(page.getByText('Contenu du colis (optionnel)')).toBeVisible()
  await expect(page.getByText(/pas de reçu/i).first()).toBeVisible()
})
