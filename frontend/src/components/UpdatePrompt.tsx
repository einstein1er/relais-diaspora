import { useRegisterSW } from 'virtual:pwa-register/react'
import { RefreshCw, X } from 'lucide-react'

/**
 * Bannière « nouvelle version » : en mode `prompt`, le SW attend le clic
 * de l'utilisateur avant d'activer la mise à jour (pas de reload forcé).
 */
export function UpdatePrompt() {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW()

  if (!needRefresh) return null

  return (
    <div
      role="alert"
      className="fixed inset-x-4 bottom-20 z-50 mx-auto flex max-w-md items-center gap-3 rounded-2xl bg-nuit-900 p-4 text-white shadow-douce lg:bottom-6"
    >
      <RefreshCw className="h-5 w-5 shrink-0 text-soleil-400" aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-bold">Nouvelle version disponible</p>
        <p className="text-xs text-white/70">Mettez à jour pour profiter des dernières nouveautés.</p>
      </div>
      <button
        type="button"
        onClick={() => setNeedRefresh(false)}
        aria-label="Plus tard"
        className="rounded-lg p-1.5 text-white/60 transition hover:bg-white/10 hover:text-white"
      >
        <X className="h-4 w-4" aria-hidden="true" />
      </button>
      <button
        type="button"
        onClick={() => updateServiceWorker(true)}
        className="shrink-0 rounded-xl bg-soleil-500 px-3 py-2 text-xs font-bold text-nuit-900 transition hover:bg-soleil-400"
      >
        Mettre à jour
      </button>
    </div>
  )
}
