import { tokenStore } from '@/api/client'

/**
 * Session applicative de 1 h (exigence produit) :
 * - chaque lancement de l'app affiche d'abord l'écran d'accueil animé (RootGate),
 * - si la dernière activité date de moins d'1 h → accès direct à l'espace,
 * - au-delà → session purgée, retour à l'accueil puis connexion.
 * L'horodatage glisse tant que l'app est visible (utilisateur actif).
 */
const KEY = 'relais_last_seen'
const TTL_MS = 60 * 60 * 1000 // 1 heure

export const touchSession = () => {
  try {
    localStorage.setItem(KEY, String(Date.now()))
  } catch { /* stockage plein ou indisponible : pas bloquant */ }
}

/** À appeler avant le rendu : expire le token si la session a dépassé 1 h. */
export function enforceSessionTTL() {
  try {
    if (!tokenStore.get()) return
    const raw = localStorage.getItem(KEY)
    const last = raw ? Number(raw) : 0
    if (!last || Date.now() - last > TTL_MS) {
      tokenStore.clear()
      localStorage.removeItem(KEY)
    } else {
      touchSession()
    }
  } catch { /* ignore */ }
}

/** Fait glisser l'expiration tant que l'app est au premier plan. */
export function startSessionKeepAlive(): () => void {
  const beat = () => {
    if (document.visibilityState === 'visible') touchSession()
  }
  document.addEventListener('visibilitychange', beat)
  const id = setInterval(beat, 60_000)
  return () => {
    document.removeEventListener('visibilitychange', beat)
    clearInterval(id)
  }
}
