import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiService, ApiError, USE_MOCKS, type Message, type Mission } from '@/api'
import { getEcho } from '@/lib/echo'
import { useAuth } from '@/lib/auth'
import { Card } from '@/components/Card'
import { Button } from '@/components/Button'
import { Modal } from '@/components/Modal'
import { Avatar } from '@/components/Avatar'
import { ListSkeleton } from '@/components/States'
import { useToast } from '@/components/Toast'
import { useOnline } from '@/lib/offline'
import { formatDateTime } from '@/lib/format'
import { ShieldCheck, Send, AlertTriangle } from 'lucide-react'

const PRIVACY_KEY = 'relais_chat_privacy_accepted'

/**
 * Chat de mission : envoi par REST (POST), réception temps réel via Echo
 * (Reverb) avec repli sur polling. Les coordonnées sont masquées côté
 * serveur — tout message masqué est signalé à l'utilisateur.
 */
export function ChatPanel({ mission }: { mission: Mission }) {
  const { user } = useAuth()
  const qc = useQueryClient()
  const toast = useToast()
  const online = useOnline()
  const [body, setBody] = useState('')
  const [showPrivacy, setShowPrivacy] = useState(false)
  const [accepted, setAccepted] = useState(() => sessionStorage.getItem(PRIVACY_KEY) === '1')
  const bottomRef = useRef<HTMLDivElement>(null)

  const messagesQ = useQuery({
    queryKey: ['messages', mission.id],
    queryFn: () => apiService.listMessages(mission.id),
    // Polling de repli quand Echo n'est pas configuré (mocks ou sans Reverb).
    refetchInterval: USE_MOCKS ? 4000 : false,
  })

  // Réception temps réel via Echo (canal privé mission.{id}) — envoi toujours REST.
  useEffect(() => {
    const echo = getEcho()
    if (!echo) return
    const ch = echo.private(`mission.${mission.id}`)
    const onMessage = (msg: Message) => {
      qc.setQueryData<Message[]>(['messages', mission.id], (old = []) =>
        old.some((m) => m.id === msg.id) ? old : [...old, msg],
      )
    }
    ch.listen('.message.sent', onMessage)
    return () => {
      ch.stopListening('.message.sent')
      echo.leave(`mission.${mission.id}`)
    }
  }, [mission.id, qc])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messagesQ.data?.length])

  const send = useMutation({
    mutationFn: (text: string) => apiService.sendMessage(mission.id, { body: text }),
    onSuccess: (msg) => {
      setBody('')
      qc.setQueryData<Message[]>(['messages', mission.id], (old = []) =>
        old.some((m) => m.id === msg.id) ? old : [...old, msg],
      )
      if (msg.was_masked) {
        toast('info', `Un élément a été masqué pour votre protection (${msg.masked_reason ?? 'contact'}).`)
      }
    },
    onError: (e) => {
      toast('error', e instanceof ApiError ? e.message : 'Envoi impossible.')
    },
  })

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const text = body.trim()
    if (!text || send.isPending) return
    if (!online) {
      toast('error', 'Vous êtes hors connexion — le message n\u2019a pas pu être envoyé.')
      return
    }
    if (!accepted) {
      setShowPrivacy(true)
      return
    }
    send.mutate(text)
  }

  const acceptPrivacy = () => {
    setAccepted(true)
    sessionStorage.setItem(PRIVACY_KEY, '1')
    setShowPrivacy(false)
    const text = body.trim()
    if (text) send.mutate(text)
  }

  const other = mission.client.id === user?.id ? mission.provider : mission.client
  const messages = messagesQ.data ?? []

  return (
    <Card className="flex h-[28rem] flex-col overflow-hidden">
      {/* En-tête */}
      <div className="flex items-center gap-3 border-b border-sable-200 bg-sable-50/60 px-4 py-3">
        <Avatar pseudo={other.pseudo} url={other.avatar_url} size="sm" />
        <div className="min-w-0">
          <p className="truncate text-sm font-bold text-encre-900">{other.pseudo}</p>
          <p className="text-xs text-encre-400">Coordonnées masquées par Relais Diaspora</p>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4" aria-live="polite" aria-label="Messages de la mission">
        {messagesQ.isLoading ? (
          <ListSkeleton rows={3} />
        ) : messages.length === 0 ? (
          <p className="py-8 text-center text-sm text-encre-400">Démarrez la conversation — restez dans le cadre de la mission.</p>
        ) : (
          messages.map((m) => {
            const mine = m.sender_id === user?.id
            return (
              <div key={m.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm ${
                    mine ? 'bg-nuit-900 text-white' : 'bg-sable-100 text-encre-900'
                  }`}
                >
                  {m.was_masked && (
                    <p className="mb-1 flex items-center gap-1 text-[11px] font-bold text-argile-600">
                      <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                      {mine ? 'Partie masquée' : 'Coordonnée masquée'} — {m.masked_reason ?? 'contact'}
                    </p>
                  )}
                  <p className="whitespace-pre-wrap break-words">{m.body}</p>
                  <p className={`mt-1 text-right text-[10px] ${mine ? 'text-white/60' : 'text-encre-400'}`}>
                    {formatDateTime(m.created_at)}
                  </p>
                </div>
              </div>
            )
          })
        )}
        <div ref={bottomRef} />
      </div>

      {/* Saisie */}
      <form onSubmit={submit} className="flex gap-2 border-t border-sable-200 p-3">
        <label htmlFor="chat-input" className="sr-only">Votre message</label>
        <input
          id="chat-input"
          size={1}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder={online ? 'Écrire un message…' : 'Hors connexion — envoi impossible'}
          disabled={!online}
          maxLength={1000}
          className="min-h-11 min-w-0 flex-1 rounded-xl border border-sable-200 bg-sable-50 px-4 text-sm text-encre-900 placeholder:text-encre-400 focus:border-nuit-900 focus:outline-none focus:ring-2 focus:ring-nuit-900/20"
        />
        <Button type="submit" size="sm" loading={send.isPending} disabled={!online || !body.trim()} aria-label="Envoyer">
          <Send className="h-4 w-4" aria-hidden="true" />
        </Button>
      </form>

      {/* Modale sécurité avant le 1er message */}
      <Modal open={showPrivacy} onClose={() => setShowPrivacy(false)} title="Avant de commencer">
        <div className="flex items-start gap-3">
          <ShieldCheck className="mt-0.5 h-8 w-8 shrink-0 text-palme-500" aria-hidden="true" />
          <div>
            <p className="text-sm font-semibold text-encre-900">Pour votre sécurité</p>
            <p className="mt-1 text-sm text-encre-600">
              Les coordonnées (téléphone, e-mail, adresses précises) sont analysées et masquées
              automatiquement. Partagez-les et votre message sera bloqué ou caviardé.
            </p>
            <p className="mt-2 text-xs text-encre-400">
              Les prix, quantités, dates et numéros de commande restent visibles — le serveur décide, jamais vous.
            </p>
          </div>
        </div>
        <Button className="mt-5 w-full" onClick={acceptPrivacy}>J'ai compris, continuer</Button>
      </Modal>
    </Card>
  )
}
