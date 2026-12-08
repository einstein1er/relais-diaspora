import { test, expect } from '@playwright/test'
import { seedApp, loginAs } from './helpers'
test('plus d overflow horizontal', async ({ page }) => {
  await seedApp(page)
  await loginAs(page, 'afi@example.com')
  await page.goto('http://localhost:5174/app/missions/1')
  await page.waitForTimeout(2000)
  const docW = await page.evaluate(() => document.documentElement.scrollWidth)
  console.log(`viewport=${page.viewportSize()?.width} docW=${docW}`)
  expect(docW).toBeLessThanOrEqual(391)
})
