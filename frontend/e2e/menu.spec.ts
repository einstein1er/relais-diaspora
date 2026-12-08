import { test, expect } from '@playwright/test'
import { seedApp, loginAs } from './helpers'
test('menu profil sidebar', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 })
  await seedApp(page)
  await loginAs(page, 'afi@example.com')
  await page.waitForTimeout(1200)
  // clic sur la carte profil en bas de sidebar
  await page.locator('aside button[aria-haspopup="menu"]').click()
  await expect(page.getByRole('menuitem', { name: 'Profil' })).toBeVisible()
  await expect(page.getByRole('menuitem', { name: 'Paramètres' })).toBeVisible()
  await expect(page.getByRole('menuitem', { name: 'Nouveautés' })).toBeVisible()
  await expect(page.getByRole('menuitem', { name: 'Déconnexion' })).toBeVisible()
  // cloche en haut à droite
  await expect(page.locator('header button[aria-label*="otification"]')).toBeVisible()
  console.log('MENU OK')
})
