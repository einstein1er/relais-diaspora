import { test } from '@playwright/test'
import { seedApp, loginAs } from './helpers'
const accounts = [
  ['afi@example.com', '/app/missions'],
  ['kossi@example.com', '/app/missions'],
  ['komlan@example.com', '/app/missions'],
]
for (const [email, path] of accounts) {
  test(`missions ${email}`, async ({ page }) => {
    await seedApp(page)
    await loginAs(page, email)
    await page.goto(`http://localhost:5174${path}`)
    await page.waitForTimeout(2500)
    const err = await page.locator('text=Impossible de charger').count()
    const url = page.url()
    console.log(`${email} → ${url} erreurs=${err} titre=${await page.locator('h1').first().textContent().catch(() => 'none')}`)
  })
}
