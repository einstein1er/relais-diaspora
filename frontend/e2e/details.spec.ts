import { test, expect } from '@playwright/test'
test('details par type + mission', async ({ page }) => {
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

  // Demande construction (id 4) → jalons
  await page.goto('http://localhost:5174/app/demandes/4')
  await page.waitForTimeout(1500)
  await expect(page.getByText('Jalons de paiement')).toBeVisible()
  await expect(page.getByText('Fondations')).toBeVisible()
  await expect(page.getByText('Preuves photo datées exigées')).toBeVisible()

  // Demande course (id 1) → articles + reçu
  await page.goto('http://localhost:5174/app/demandes/1')
  await page.waitForTimeout(1500)
  await expect(page.getByText('Articles à acheter')).toBeVisible()
  await expect(page.getByText(/Reçu d'achat exigé/)).toBeVisible()

  // Mission 1 → carte détails dans suivi
  await page.goto('http://localhost:5174/app/missions/1')
  await page.waitForTimeout(1500)
  await expect(page.getByText('Détails de la demande')).toBeVisible()
  await expect(page.getByText('Jalons de paiement')).toBeVisible()
  const docW = await page.evaluate(() => document.documentElement.scrollWidth)
  console.log(`docW=${docW}`)
  expect(docW).toBeLessThanOrEqual(391)
})
