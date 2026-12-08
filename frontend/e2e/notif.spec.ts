import { test, expect } from '@playwright/test'
import { seedApp, loginAs } from './helpers'
test('page notifications + badge', async ({ page }) => {
  await seedApp(page)
  await loginAs(page, 'afi@example.com')
  await page.waitForTimeout(1500)

  // Badge sur la cloche du header (2 non lues pour Afi_M)
  const badge = page.locator('header button[aria-label*="notification"] span[aria-label*="notification"]')
  await expect(badge).toBeVisible()

  await page.goto('http://localhost:5174/app/notifications')
  await page.waitForTimeout(1500)
  await expect(page.getByText('Mission démarrée')).toBeVisible()
  await expect(page.getByText('Paiement séquestré')).toBeVisible()

  // Marquer tout lu → badge disparaît
  await page.getByRole('button', { name: /tout marquer lu/i }).click()
  await page.waitForTimeout(1200)
  await expect(page.locator('header button[aria-label*="notification"] span[aria-label*="notification"]')).toHaveCount(0)
})
