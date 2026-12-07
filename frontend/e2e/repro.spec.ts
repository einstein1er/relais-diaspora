import { test } from '@playwright/test'
test('missions après login', async ({ page }) => {
  page.on('pageerror', e => console.log('PAGEERROR:', String(e).slice(0,200)))
  await page.goto('http://localhost:5174/connexion')
  await page.getByLabel(/e-mail|email/i).fill('afi@example.com')
  await page.getByLabel(/mot de passe/i).fill('demo')
  await page.getByRole('button', { name: /connecter/i }).click()
  await page.waitForURL('**/app**', { timeout: 8000 })
  await page.goto('http://localhost:5174/app/missions')
  await page.waitForTimeout(2000)
  console.log('URL:', page.url())
  console.log('BODY:', (await page.locator('body').innerText()).slice(0, 300).replace(/\n/g, ' | '))
  // recharge → simule retour sur la page
  await page.reload(); await page.waitForTimeout(2000)
  console.log('APRÈS RELOAD URL:', page.url())
  console.log('BODY2:', (await page.locator('body').innerText()).slice(0, 300).replace(/\n/g, ' | '))
})
