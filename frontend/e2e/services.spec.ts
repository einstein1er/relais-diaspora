import { test, expect } from '@playwright/test'
import { seedApp, loginAs } from './helpers'
test('catalogue services + wizard pré-rempli', async ({ page }) => {
  await seedApp(page)
  await loginAs(page, 'afi@example.com')
  await page.goto('http://localhost:5174/app/services')
  await expect(page.getByRole('heading', { name: 'Nos services' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Transport & courses' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Plomberie' })).toBeVisible()
  // catalogue → fiche « Récupération de colis » → wizard pré-rempli en mode colis
  await page.getByRole('link', { name: /Voir le service/ }).nth(2).click()
  await page.waitForURL('**/services/recuperation-colis**')
  await page.getByRole('link', { name: /Faire une demande/ }).click()
  await page.waitForURL('**/demandes/nouvelle**')
  await page.waitForTimeout(800)
  const url = page.url()
  console.log('URL wizard:', url)
  expect(url).toContain('mode=colis')
  expect(url).toContain('service=recuperation-colis')
  // le titre affiche « Nouvelle demande — Récupération de colis »
  await expect(page.getByRole('heading', { name: /Nouvelle demande — Récupération de colis/ })).toBeVisible()
  // titre explicite sur une demande
  await page.goto('http://localhost:5174/app/demandes/1')
  await expect(page.getByText(/Détail de la demande · N° DEM-0001/)).toBeVisible()
  console.log('SERVICES OK')
})
