import { test } from '@playwright/test'
import { seedApp, loginAs } from './helpers'
test('missions après login', async ({ page }) => {
  page.on('pageerror', e => console.log('PAGEERROR:', String(e).slice(0,200)))
  await seedApp(page)
  await loginAs(page, 'afi@example.com')
  await page.goto('http://localhost:5174/app/missions')
  await page.waitForTimeout(2000)
  console.log('URL:', page.url())
  console.log('BODY:', (await page.locator('body').innerText()).slice(0, 300).replace(/\n/g, ' | '))
  // recharge → simule retour sur la page
  await page.reload(); await page.waitForTimeout(2000)
  console.log('APRÈS RELOAD URL:', page.url())
  console.log('BODY2:', (await page.locator('body').innerText()).slice(0, 300).replace(/\n/g, ' | '))
})
