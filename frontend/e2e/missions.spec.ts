import { test } from '@playwright/test'
const accounts = [
  ['afi@example.com', '/app/missions'],
  ['kossi@example.com', '/app/missions'],
  ['komlan@example.com', '/app/missions'],
]
for (const [email, path] of accounts) {
  test(`missions ${email}`, async ({ page }) => {
    await page.goto('http://localhost:5174/connexion')
    await page.evaluate(async () => {
      localStorage.clear(); sessionStorage.clear()
      await new Promise((r) => { const q = indexedDB.deleteDatabase('relais-offline'); q.onsuccess = q.onerror = q.onblocked = () => r(null) })
    })
    await page.reload()
    await page.getByLabel(/e-mail|email/i).fill(email)
    await page.getByLabel(/mot de passe/i).fill('demo')
    await page.getByRole('button', { name: /connecter/i }).click()
    await page.waitForURL('**/app**', { timeout: 8000 })
    await page.goto(`http://localhost:5174${path}`)
    await page.waitForTimeout(2500)
    const err = await page.locator('text=Impossible de charger').count()
    const url = page.url()
    console.log(`${email} → ${url} erreurs=${err} titre=${await page.locator('h1').first().textContent().catch(() => 'none')}`)
  })
}
