import WelcomeScreen from '@/pages/auth/WelcomeScreen'

/**
 * Porte d'entrée `/` : écran d'accueil animé unique (ex-slides)
 * affiché à chaque lancement de l'app (PWA start_url = `/`).
 * Les accès sont adaptés à l'état de session (invité / connecté).
 */
export function RootGate() {
  return <WelcomeScreen />
}
