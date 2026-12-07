import { test, expect, type BrowserContext } from '@playwright/test'

async function loginFresh(context: BrowserContext, email: string) {
  const page = await context.newPage()
  await page.goto('http://localhost:5174/connexion')
  await page.getByLabel(/e-mail|email/i).fill(email)
  await page.getByLabel(/mot de passe/i).fill('demo')
  await page.getByRole('button', { name: /connecter/i }).click()
  await page.waitForURL('**/app**', { timeout: 8000 })
  return page
}

test('appel audio réel entre client et intervenant', async ({ browser }) => {
  // deux contextes = deux "appareils" (localStorage/mock DB séparés)
  const ctxA = await browser.newContext()
  const ctxB = await browser.newContext()
  const pageA = await loginFresh(ctxA, 'afi@example.com')
  const pageB = await loginFresh(ctxB, 'kossi@example.com')

  for (const p of [pageA, pageB]) {
    await p.goto('http://localhost:5174/app/missions/1')
    await p.waitForTimeout(1500)
    await p.getByRole('button', { name: 'Appeler' }).click()
  }
  // attendre la connexion des deux côtés
  await pageA.waitForSelector('text=En cours', { timeout: 20000 })
  await pageB.waitForSelector('text=En cours', { timeout: 20000 })
  // le participant distant (pseudonyme) doit apparaître
  await expect(pageA.locator('text=Kossi_R').last()).toBeVisible({ timeout: 10000 })
  await expect(pageB.locator('text=Afi_M').last()).toBeVisible({ timeout: 10000 })
  console.log('APPEL RÉEL OK — les deux participants se voient')
  await ctxA.close(); await ctxB.close()
})
