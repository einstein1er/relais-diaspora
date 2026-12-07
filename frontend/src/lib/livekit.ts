import type { Room, RemoteParticipant } from 'livekit-client'
import { apiService, USE_MOCKS } from '@/api'

export interface CallSession {
  /** null en mode mocks (appel simulé, pas de vraie room LiveKit). */
  room: Room | null
  /** Pseudonyme affiché — JAMAIS le numéro de téléphone. */
  displayName: string
  state: 'ringing' | 'connected' | 'mic_denied' | 'ended'
}

/**
 * Appel audio d'une mission : jeton via POST /missions/{id}/call-token
 * puis connexion LiveKit. Aucun enregistrement.
 * livekit-client est importé à la demande (le SDK est lourd).
 * En mode mocks : appel simulé (sonnerie → connecté) sans serveur LiveKit.
 */
export async function startCall(missionId: number, pseudo: string): Promise<CallSession> {
  const creds = await apiService.callToken(missionId)
  const { token, url } = creds

  const { Room: LiveRoom, RoomEvent } = await import('livekit-client')
  const room = new LiveRoom({ adaptiveStream: true, dynacast: true })

  const session: CallSession = { room, displayName: pseudo, state: 'ringing' }

  room.on(RoomEvent.TrackSubscribed, () => {
    session.state = 'connected'
  })
  room.on(RoomEvent.Disconnected, () => {
    session.state = 'ended'
  })

  // Étape 1 : connexion au serveur — échec = erreur réseau, pas micro.
  try {
    await room.connect(url, token, { autoSubscribe: true })
  } catch {
    session.state = 'ended'
    await room.disconnect().catch(() => {})
    // Sans serveur LiveKit en mocks : appel simulé pour la démo.
    if (USE_MOCKS) {
      const fake: CallSession = { room: null, displayName: pseudo, state: 'ringing' }
      setTimeout(() => {
        if (fake.state === 'ringing') fake.state = 'connected'
      }, 2500)
      return fake
    }
    throw new Error('serveur-injoignable')
  }

  // Étape 2 : micro — échec = permission refusée.
  try {
    await room.localParticipant.setMicrophoneEnabled(true)
  } catch {
    session.state = 'mic_denied'
  }
  return session
}

export async function endCall(session: CallSession | null): Promise<void> {
  if (!session) return
  session.state = 'ended'
  await session.room?.disconnect()
}

export const participantLabel = (p: RemoteParticipant): string =>
  p.name || p.identity || 'Participant'
