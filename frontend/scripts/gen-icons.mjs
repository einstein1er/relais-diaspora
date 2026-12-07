// Génère les icônes PNG PWA (192, 512, maskable 512) depuis icon.svg via Playwright.
// Usage : node scripts/gen-icons.mjs
import { chromium } from '@playwright/test'
import { readFileSync, mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const svg = readFileSync(join(root, 'public/icons/icon.svg'), 'utf8')
const outDir = join(root, 'public/icons')
mkdirSync(outDir, { recursive: true })

const browser = await chromium.launch()
const page = await browser.newPage()

async function shot(size, name, padRatio = 0) {
  // maskable : rogner le viewBox pour garder le logo dans la zone sûre (82 %)
  const inner = 512 * (1 - padRatio * 2)
  const offset = (512 - inner) / 2
  const art = svg
    .replace('viewBox="0 0 512 512"', `viewBox="${offset} ${offset} ${inner} ${inner}"`)
    .replace('width="512" height="512"', `width="${size}" height="${size}"`)
  await page.setViewportSize({ width: size, height: size })
  await page.setContent(`<!doctype html><body style="margin:0">${art}</body>`)
  await page.screenshot({ path: join(outDir, name), omitBackground: false })
  console.log('icon', name)
}

await shot(192, 'icon-192.png')
await shot(512, 'icon-512.png')
await shot(512, 'icon-maskable-512.png', 0.18)
await browser.close()
