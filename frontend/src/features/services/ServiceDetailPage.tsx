import { Link, useParams } from 'react-router-dom'
import { ArrowRight, BadgeCheck, MessageSquarePlus } from 'lucide-react'
import { Card } from '@/components/Card'
import { getService, services } from './servicesData'
import { EmptyState } from '@/components/States'
import { Link as RouterLink } from 'react-router-dom'

/** Page de présentation d'un service — titre à gauche, CTA « Faire une demande » (CDC §2A). */
export default function ServiceDetailPage() {
  const { slug } = useParams()
  const service = getService(slug)

  if (!service) {
    return (
      <EmptyState
        title="Service introuvable"
        message="Ce service n'existe pas ou a été retiré du catalogue."
        action={<RouterLink to="/app/services" className="text-sm font-bold text-nuit-900 underline">Voir les services</RouterLink>}
      />
    )
  }
  const Icon = service.icon

  return (
    <div className="mx-auto max-w-3xl">
      {/* Fil d'Ariane */}
      <nav aria-label="Fil d'ariane" className="mb-4 text-sm">
        <Link to="/app/services" className="font-bold text-nuit-900 underline">Services</Link>
        <span className="mx-2 text-encre-400">/</span>
        <span className="text-encre-600">{service.name}</span>
      </nav>

      <div className="grid gap-6 md:grid-cols-[1fr_320px]">
        {/* Colonne gauche : présentation du service */}
        <div>
          <div className="flex items-start gap-4">
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-nuit-900 text-soleil-400">
              <Icon className="h-7 w-7" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-bold uppercase tracking-wide text-soleil-600">Service</p>
              <h1 className="font-display text-3xl font-bold leading-tight text-encre-900">{service.name}</h1>
              <p className="mt-1 text-base font-semibold text-encre-700">{service.tagline}</p>
            </div>
          </div>

          <Card className="mt-6 p-5">
            <h2 className="font-display text-lg font-bold text-encre-900">Description</h2>
            <p className="mt-2 text-sm leading-relaxed text-encre-600">{service.description}</p>
          </Card>

          <Card className="mt-4 p-5">
            <h2 className="font-display text-lg font-bold text-encre-900">Prestations incluses</h2>
            <ul className="mt-3 grid gap-2 sm:grid-cols-2">
              {service.prestations.map((p) => (
                <li key={p} className="flex items-center gap-2 text-sm font-semibold text-encre-700">
                  <BadgeCheck className="h-4 w-4 shrink-0 text-palme-600" aria-hidden="true" />
                  {p}
                </li>
              ))}
            </ul>
          </Card>

          <Card className="mt-4 p-5">
            <h2 className="font-display text-lg font-bold text-encre-900">Comment ça marche</h2>
            <ol className="mt-3 space-y-2 text-sm text-encre-600">
              <li><strong className="text-encre-900">1.</strong> Vous décrivez votre besoin (formulaire adapté au service).</li>
              <li><strong className="text-encre-900">2.</strong> La demande est publiée — les intervenants font des offres.</li>
              <li><strong className="text-encre-900">3.</strong> Vous choisissez un intervenant : la mission est créée.</li>
              <li><strong className="text-encre-900">4.</strong> Paiement sécurisé, suivi des étapes, validation à la fin.</li>
            </ol>
          </Card>
        </div>

        {/* Colonne droite : action */}
        <div className="space-y-4">
          <Card className="p-5">
            <h2 className="font-display text-lg font-bold text-encre-900">Commander ce service</h2>
            <p className="mt-1 text-xs text-encre-500">Gratuit, sans engagement — vous validez avant toute offre.</p>
            <Link
              to={`/app/demandes/nouvelle?${service.params}&service=${service.slug}`}
              className="mt-4 flex items-center justify-center gap-2 rounded-xl bg-nuit-900 px-4 py-3 text-sm font-bold text-white transition-colors hover:bg-nuit-800"
            >
              Faire une demande <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </Card>

          <Card className="p-5">
            <h2 className="font-display text-base font-bold text-encre-900">Service sur mesure ?</h2>
            <p className="mt-1 text-xs text-encre-500">Ce service n'existe pas dans le catalogue ?</p>
            <Link
              to="/app/services/perso"
              className="mt-3 flex items-center justify-center gap-2 rounded-xl border border-sable-300 px-4 py-2.5 text-sm font-bold text-encre-700 transition hover:bg-sable-100"
            >
              <MessageSquarePlus className="h-4 w-4" aria-hidden="true" /> Demander sur mesure
            </Link>
          </Card>

          <Card className="p-5">
            <h2 className="font-display text-base font-bold text-encre-900">Autres services</h2>
            <ul className="mt-2 space-y-1.5">
              {services.filter((s) => s.slug !== service.slug).slice(0, 4).map((s) => (
                <li key={s.slug}>
                  <Link to={`/app/services/${s.slug}`} className="text-sm font-semibold text-nuit-900 underline">
                    {s.name}
                  </Link>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>
    </div>
  )
}
