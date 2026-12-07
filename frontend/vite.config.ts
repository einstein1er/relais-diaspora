import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'
import { fileURLToPath, URL } from 'node:url'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      // Active le SW aussi en `npm run dev` : sans lui, Chrome ne propose
      // jamais l'installation (beforeinstallprompt ne se déclenche pas).
      devOptions: { enabled: true },
      includeAssets: ['icons/*.svg', 'offline.html'],
      manifest: {
        name: 'Relais Diaspora',
        short_name: 'Relais',
        description: 'Confiez vos missions à des intervenants de confiance.',
        lang: 'fr',
        dir: 'ltr',
        theme_color: '#1B2A4A',
        background_color: '#FBF5EA',
        display: 'standalone',
        start_url: '/',
        scope: '/',
        icons: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // Ne JAMAIS mettre en cache les réponses sensibles (paiements, messages).
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/api\//],
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/fonts\.(googleapis|gstatic)\.com\/.*/i,
            handler: 'CacheFirst',
            options: { cacheName: 'google-fonts', expiration: { maxEntries: 10, maxAgeSeconds: 60 * 60 * 24 * 365 } },
          },
        ],
      },
    }),
  ],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  server: {
    port: 5174,
    host: true, // accessible depuis le téléphone (même Wi-Fi) et via tunnel
    // Autorise les tunnels de démo (ngrok / cloudflared) — domaines éphémères.
    allowedHosts: ['.ngrok-free.dev', '.ngrok.io', '.ngrok.app', '.trycloudflare.com'],
  },
})
