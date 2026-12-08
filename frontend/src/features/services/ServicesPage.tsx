import { Link } from 'react-router-dom'
import { ArrowRight, MessageSquarePlus } from 'lucide-react'
import { Card } from '@/components/Card'
import { services } from './servicesData'

/** Page « Services » — catalogue des prestations pour le client (CDC §2A). */
export default function ServicesPage() {
  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-6">
        <h1 className="font-display text-2xl font-bold text-encre-900">Nos services</h1>
        <p className="mt-1 text-sm text-encre-600">
          Choisissez une prestation : votre demande est ensuite suivie jusqu’à la mission terminée.
        </p>
        <Link
          to="/app/services/perso"
          className="mt-2 inline-flex items-center gap-1.5 text-sm font-bold text-nuit-900 underline"
        >
          <MessageSquarePlus className="h-4 w-4" aria-hidden="true" /> Un service qui n'existe pas ? Demandez-le sur mesure
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {services.map((s) => {
          const Icon = s.icon
          return (
            <Card key={s.slug} className="flex flex-col p-5">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-nuit-900 text-soleil-400">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <h2 className="font-display text-base font-bold text-encre-900">{s.name}</h2>
                  <p className="text-xs text-encre-400">Service</p>
                </div>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-encre-600">{s.tagline}</p>
              <ul className="mt-3 flex-1 space-y-1">
                {s.prestations.slice(0, 3).map((p) => (
                  <li key={p} className="flex items-center gap-2 text-xs font-semibold text-encre-700">
                    <span className="h-1 w-1 shrink-0 rounded-full bg-soleil-500" aria-hidden="true" />
                    {p}
                  </li>
                ))}
              </ul>
              <Link
                to={`/app/services/${s.slug}`}
                className="mt-4 inline-flex items-center justify-center gap-2 rounded-xl bg-nuit-900 px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-nuit-800"
              >
                Voir le service <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </Card>
          )
        })}
      </div>
    </div>
  )
}
