import { test, expect } from '@playwright/test'
test('plus d overflow horizontal', async ({ page }) => {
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
  await page.goto('http://localhost:5174/app/missions/1')
  await page.waitForTimeout(2000)
  const docW = await page.evaluate(() => document.documentElement.scrollWidth)
  console.log(`viewport=${page.viewportSize()?.width} docW=${docW}`)
  expect(docW).toBeLessThanOrEqual(391)
})
