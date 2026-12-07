import { test, expect } from '@playwright/test'
test('page notifications + badge', async ({ page }) => {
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
  await page.waitForTimeout(1500)

  // Badge dans la nav mobile
  const badge = page.locator('nav[aria-label="Navigation mobile"] span[aria-label*="notification"]')
  await expect(badge).toBeVisible()

  await page.goto('http://localhost:5174/app/notifications')
  await page.waitForTimeout(1500)
  await expect(page.getByText('3 offres reçues')).toBeVisible()
  await expect(page.getByText('Course supermarché')).toBeVisible()

  // Marquer tout lu → badge disparaît
  await page.getByRole('button', { name: /tout marquer lu/i }).click()
  await page.waitForTimeout(1200)
  await expect(page.locator('nav[aria-label="Navigation mobile"] span[aria-label*="notification"]')).toHaveCount(0)
})
