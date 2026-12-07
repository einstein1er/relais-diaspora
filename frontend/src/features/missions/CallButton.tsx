import { useEffect, useRef, useState } from 'react'
import { startCall, endCall, participantLabel, type CallSession } from '@/lib/livekit'
import { useAuth } from '@/lib/auth'
import { useOnline } from '@/lib/offline'
import { Button } from '@/components/Button'
import { Modal } from '@/components/Modal'
import { Phone, PhoneOff, MicOff } from 'lucide-react'
import type { Mission } from '@/api/types'

/**
 * Appel audio d'une mission : jeton via POST /missions/{id}/call-token,
 * connexion LiveKit. Affiche le PSEUDONYME uniquement — jamais de numéro.
 * États : sonnerie → en cours / micro refusé → raccroché. Aucun enregistrement.
 */
export function CallButton({ mission }: { mission: Mission }) {
  const { user } = useAuth()
  const online = useOnline()
  const [open, setOpen] = useState(false)
  const [session, setSession] = useState<CallSession | null>(null)
  const [error, setError] = useState<string | null>(null)
  const sessionRef = useRef<CallSession | null>(null)
  useEffect(() => {
    sessionRef.current = session
  }, [session])

  const other = mission.client.id === user?.id ? mission.provider : mission.client

  useEffect(() => () => { void endCall(sessionRef.current) }, [])

  const start = async () => {
    if (!online) {
      setError('Vous êtes hors connexion — l’appel est impossible.')
      setOpen(true)
      return
    }
    setError(null)
    setOpen(true)
    try {
      const s = await startCall(mission.id, other.pseudo)
      setSession(s)
    } catch (e) {
      setError(e instanceof Error && e.message === 'serveur-injoignable'
        ? 'Serveur d’appel injoignable. Réessayez plus tard.'
        : 'Impossible de démarrer l’appel. Réessayez plus tard.')
      setOpen(false)
    }
  }

  const hangup = async () => {
    await endCall(session)
    setSession(null)
    setOpen(false)
  }

  const state = session?.state ?? 'ringing'

  return (
    <>
      <Button variant="outline" size="sm" icon={<Phone className="h-4 w-4" aria-hidden="true" />} onClick={start}>
        Appeler
      </Button>

      <Modal open={open} onClose={hangup} title="Appel audio">
        <div className="flex flex-col items-center py-4 text-center">
          <div className="flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-nuit-700 to-nuit-900 text-2xl font-bold text-soleil-300">
            {other.pseudo.slice(0, 2).toUpperCase()}
          </div>
          <p className="mt-4 font-display text-xl font-bold text-encre-900">{other.pseudo}</p>
          <p className="text-sm text-encre-400">Identité masquée — aucun numéro affiché</p>

          <div className="mt-4 min-h-8" aria-live="polite">
            {error ? (
              <p className="text-sm font-semibold text-argile-600">{error}</p>
            ) : state === 'ringing' ? (
              <p className="flex items-center gap-2 text-sm font-semibold text-encre-600">
                <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-soleil-500" aria-hidden="true" />
                Sonnerie…
              </p>
            ) : state === 'connected' ? (
              <p className="text-sm font-bold text-palme-600">En cours — appuiez pour raccrocher</p>
            ) : state === 'mic_denied' ? (
              <p className="flex items-center gap-2 text-sm font-semibold text-argile-600">
                <MicOff className="h-4 w-4" aria-hidden="true" /> Micro refusé — autorisez-le pour parler.
              </p>
            ) : (
              <p className="text-sm text-encre-400">Appel terminé.</p>
            )}
          </div>

          {/* Participants distants (pseudonymes LiveKit) — room null en mode mocks */}
          {session?.room && state === 'connected' && session.room.remoteParticipants.size > 0 && (
            <ul className="mt-2 space-y-1">
              {[...session.room.remoteParticipants.values()].map((p) => (
                <li key={p.sid} className="text-sm font-semibold text-encre-600">{participantLabel(p)}</li>
              ))}
            </ul>
          )}

          <Button variant="danger" className="mt-6 w-full" icon={<PhoneOff className="h-4 w-4" aria-hidden="true" />} onClick={hangup}>
            Raccrocher
          </Button>
          <p className="mt-3 text-xs text-encre-400">Appel audio uniquement — aucun enregistrement.</p>
        </div>
      </Modal>
    </>
  )
}
