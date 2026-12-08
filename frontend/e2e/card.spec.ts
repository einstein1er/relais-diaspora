import { test } from '@playwright/test'
import { seedApp, loginAs } from './helpers'
test('largeurs', async ({ page }) => {
  await seedApp(page)
  await loginAs(page, 'afi@example.com')
  await page.goto('http://localhost:5174/app/missions/1')
  await page.waitForTimeout(2000)
  const m = await page.evaluate(() => {
    const input = document.getElementById('deliver-code')
    const form = input?.closest('form')
    const card = form?.closest('div.rounded-2xl')
    const doc = document.documentElement
    return JSON.stringify({
      viewport: window.innerWidth,
      scrollW: doc.scrollWidth,
      bodyScrollW: document.body.scrollWidth,
      formW: form?.getBoundingClientRect().width,
      cardW: card?.getBoundingClientRect().width,
      cardLeft: card?.getBoundingClientRect().left,
      cardRight: card?.getBoundingClientRect().right,
    })
  })
  console.log(m)
})
