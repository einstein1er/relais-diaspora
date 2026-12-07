import { test } from '@playwright/test'
test('largeurs', async ({ page }) => {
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
