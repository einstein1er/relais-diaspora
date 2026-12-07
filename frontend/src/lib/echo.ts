import Echo from 'laravel-echo'
import Pusher from 'pusher-js'
import { USE_MOCKS } from '@/api'

// Rendre Pusher disponible globalement (requis par laravel-echo).
;(window as unknown as { Pusher: typeof Pusher }).Pusher = Pusher

let echo: Echo<'reverb'> | null = null

/**
 * Client WebSocket Laravel Echo → Reverb.
 * RÉCEPTION UNIQUEMENT : les messages partent toujours par REST (POST).
 * Retourne null en mode mocks ou si Reverb n'est pas configuré.
 */
export function getEcho(): Echo<'reverb'> | null {
  if (USE_MOCKS || echo) return echo
  const key = import.meta.env.VITE_REVERB_APP_KEY
  if (!key) return null
  echo = new Echo({
    broadcaster: 'reverb',
    key,
    wsHost: import.meta.env.VITE_REVERB_HOST ?? 'localhost',
    wsPort: Number(import.meta.env.VITE_REVERB_PORT ?? 8080),
    wssPort: Number(import.meta.env.VITE_REVERB_PORT ?? 443),
    forceTLS: (import.meta.env.VITE_REVERB_SCHEME ?? 'http') === 'https',
    enabledTransports: ['ws', 'wss'],
  })
  return echo
}
