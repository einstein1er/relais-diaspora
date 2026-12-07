import Onboarding from '@/pages/auth/Onboarding'

/**
 * Porte d'entrée `/` : les 3 slides d'accueil s'affichent à CHAQUE
 * lancement de l'app (PWA start_url = `/`), connecté ou non.
 * - session < 1 h → le slide final propose « Accéder à mon espace » ;
 * - session expirée → le jeton a été purgé au démarrage, retour à la connexion.
 */
export function RootGate() {
  return <Onboarding />
}
