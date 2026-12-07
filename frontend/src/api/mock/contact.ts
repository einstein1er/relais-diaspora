/**
 * Détection de coordonnées dans un message (téléphone / e-mail).
 * Utilisé par le mock — côté réel, c'est le SERVEUR qui décide du masquage.
 */
export function detectContact(body: string): string | null {
  if (/@[\w.-]+\.[a-z]{2,}/i.test(body)) return 'e-mail'
  if (/(\+228|00 228|\b\d{2}[ .-]?\d{2}[ .-]?\d{2}[ .-]?\d{2}\b)/.test(body)) return 'numéro de téléphone'
  return null
}

// Alias pour les tests unitaires.
export const detectContactForTest = detectContact
