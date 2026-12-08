import { useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiService } from '@/api'
import { Card } from '@/components/Card'
import { Button } from '@/components/Button'
import { Badge } from '@/components/Badge'
import { ListSkeleton, ErrorState } from '@/components/States'
import { useToast } from '@/components/Toast'
import { formatDate } from '@/lib/format'
import { ShieldCheck, Clock, FileUp, BadgeCheck, Radio } from 'lucide-react'
import type { ProviderActivity } from '@/api/types'

/**
 * Statut du compte intervenant : pièce justificative (upload fictif en démo)
 * et état de validation par le responsable.
 */
export default function ProviderStatusPage() {
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['my-provider-profile'],
    queryFn: () => apiService.myProviderProfile(),
  })
  const [doc, setDoc] = useState<File | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const toast = useToast()
  const qc = useQueryClient()
  const activity = useMutation({
    mutationFn: (a: ProviderActivity) => apiService.setProviderActivity(a),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['my-provider-profile'] })
      qc.invalidateQueries({ queryKey: ['providers'] })
      toast('success', 'Votre disponibilité a été mise à jour.')
    },
    onError: () => toast('error', 'Mise à jour impossible.'),
  })

  const submitDoc = (e: FormEvent) => {
    e.preventDefault()
    // En mode réel : POST multipart vers /providers/me/document.
    // Ici on simule l'envoi et on informe l'utilisateur.
    toast('success', 'Pièce jointe — elle sera examinée par le responsable.')
    setDoc(null)
  }

  if (isLoading) return <ListSkeleton rows={2} />
  if (isError) return <ErrorState onRetry={() => refetch()} />

  const status = data?.status ?? 'pending'
  const tone = status === 'approved' ? 'palme' : status === 'rejected' ? 'argile' : 'soleil'
  const label = status === 'approved' ? 'Validé' : status === 'rejected' ? 'Refusé' : 'En attente de validation'

  return (
    <div className="mx-auto max-w-lg space-y-5">
      <h1 className="font-display text-2xl font-bold text-encre-900">Mon statut intervenant</h1>

      <Card className="p-5">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-encre-600">Catégorie</p>
            <p className="font-bold text-encre-900">{data?.category ?? 'Non renseignée'}</p>
          </div>
          <Badge tone={tone}>{label}</Badge>
        </div>

        {status === 'pending' && (
          <div className="mt-4 rounded-xl bg-soleil-300/20 p-4">
            <p className="flex items-center gap-2 text-sm font-bold text-encre-900">
              <Clock className="h-4 w-4 text-soleil-600" aria-hidden="true" /> En cours d'examen
            </p>
            <p className="mt-1 text-sm text-encre-600">
              Le responsable vérifie votre pièce justificative. Vous serez notifié dès la décision.
              Vous pouvez déjà consulter les demandes disponibles.
            </p>
          </div>
        )}
        {status === 'approved' && (
          <div className="mt-4 rounded-xl bg-palme-50 p-4">
            <p className="flex items-center gap-2 text-sm font-bold text-palme-600">
              <BadgeCheck className="h-4 w-4" aria-hidden="true" /> Compte approuvé
            </p>
            <p className="mt-1 text-sm text-encre-600">Vous pouvez faire des offres et accepter des missions.</p>
            <Link to="/app/intervenant/demandes" className="mt-2 inline-block text-sm font-bold text-nuit-900 underline">
              Voir les demandes disponibles
            </Link>
          </div>
        )}
        {status === 'rejected' && (
          <div className="mt-4 rounded-xl bg-argile-50 p-4">
            <p className="text-sm font-semibold text-argile-600">
              Votre dossier a été refusé. Contactez le support ou déposez une nouvelle pièce ci-dessous.
            </p>
          </div>
        )}
      </Card>

      {/* Disponibilité / activité (CDC §6) */}
      {status === 'approved' && (
        <Card className="p-5">
          <h2 className="flex items-center gap-2 font-display text-lg font-bold text-encre-900">
            <Radio className="h-5 w-5 text-nuit-900" aria-hidden="true" /> Présence et activité
          </h2>
          <p className="mt-1 text-sm text-encre-600">
            <span className="font-bold text-palme-600">{data?.is_online ? 'En ligne' : 'Hors ligne'}</span>
            {' '}— choix de votre activité professionnelle :
          </p>
          <div className="mt-3 grid grid-cols-3 gap-2">
            {([
              ['available', 'Disponible', 'bg-palme-50 text-palme-700 border-palme-300'],
              ['busy', 'En activité', 'bg-soleil-300/20 text-soleil-700 border-soleil-300'],
              ['offline', 'Indisponible', 'bg-sable-100 text-encre-600 border-sable-300'],
            ] as const).map(([value, label, cls]) => (
              <button
                key={value}
                type="button"
                disabled={activity.isPending}
                onClick={() => activity.mutate(value)}
                className={`rounded-xl border px-2 py-2.5 text-xs font-bold transition ${cls} ${data?.activity === value ? 'ring-2 ring-nuit-900' : 'opacity-70 hover:opacity-100'}`}
              >
                {label}
              </button>
            ))}
          </div>
          <p className="mt-2 text-xs text-encre-400">« En activité » = mission en cours ; « Indisponible » = connecté mais ne prend pas de mission.</p>
        </Card>
      )}

      {/* Pièce justificative */}
      <Card className="p-5">
        <h2 className="flex items-center gap-2 font-display text-lg font-bold text-encre-900">
          <ShieldCheck className="h-5 w-5 text-nuit-900" aria-hidden="true" /> Pièce justificative
        </h2>
        <p className="mt-1 text-sm text-encre-600">
          Identité ou document professionnel (CNI, passeport, attestation…). Fichier fictif en démo.
        </p>
        {data?.document_url && (
          <p className="mt-2 text-xs font-semibold text-palme-600">Document reçu le {formatDate(data.document_url)}</p>
        )}
        <form onSubmit={submitDoc} className="mt-4 space-y-3">
          <input
            ref={fileRef}
            type="file"
            accept="image/*,.pdf"
            className="sr-only"
            aria-label="Choisir une pièce justificative"
            onChange={(e) => setDoc(e.target.files?.[0] ?? null)}
          />
          <Button type="button" variant="outline" icon={<FileUp className="h-4 w-4" aria-hidden="true" />} onClick={() => fileRef.current?.click()}>
            {doc ? doc.name : 'Choisir un fichier'}
          </Button>
          {doc && <Button type="submit" size="sm">Envoyer pour validation</Button>}
        </form>
      </Card>
    </div>
  )
}
