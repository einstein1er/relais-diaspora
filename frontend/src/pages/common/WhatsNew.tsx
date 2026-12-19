import { Card } from '@/components/Card'
import { Sparkles, Package, Bell, ShieldCheck } from 'lucide-react'

const news = [
  {
    icon: Package,
    tag: 'Nouveau',
    title: 'Courses : achat ou récupération de colis',
    text: 'Le wizard distingue désormais les deux : liste d’articles + reçu exigé pour l’achat, contenu libre sans reçu pour un simple colis.',
  },
  {
    icon: Bell,
    tag: 'Nouveau',
    title: 'Centre de notifications',
    text: 'Une cloche en haut à droite vous prévient en temps réel : offres reçues, étapes de mission, paiements, litiges.',
  },
  {
    icon: ShieldCheck,
    tag: 'Sécurité',
    title: 'Session de 1 heure',
    text: 'L’application affiche son écran d’accueil animé à chaque lancement et déconnecte automatiquement après 1 h d’absence.',
  },
  {
    icon: Sparkles,
    tag: 'Amélioration',
    title: 'Détails de mission enrichis',
    text: 'Articles, jalons avec montants, période de garde et preuves attendues sont affichés proprement sur chaque fiche.',
  },
]

/** Page « Nouveautés » — accessible depuis le menu profil en bas de sidebar. */
export default function WhatsNewPage() {
  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="font-display text-2xl font-bold text-encre-900">Nouveautés</h1>
      <p className="mt-1 text-sm text-encre-600">Les dernières améliorations de Relais Diaspora.</p>
      <div className="mt-6 space-y-3">
        {news.map((n) => (
          <Card key={n.title} className="flex items-start gap-4 p-5">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-nuit-900 text-soleil-400">
              <n.icon className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="font-display text-base font-bold text-encre-900">{n.title}</h2>
                <span className="rounded-full bg-soleil-300/40 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-nuit-950">
                  {n.tag}
                </span>
              </div>
              <p className="mt-1 text-sm leading-relaxed text-encre-600">{n.text}</p>
            </div>
          </Card>
        ))}
      </div>
    </div>
  )
}
