import { createContext, useCallback, useContext, useState, type ReactNode } from 'react'
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react'

interface Toast {
  id: number
  type: 'success' | 'error' | 'info'
  message: string
}

interface ToastCtx {
  toast: (type: Toast['type'], message: string) => void
}

const Ctx = createContext<ToastCtx | null>(null)
let seq = 0

const icons = {
  success: <CheckCircle2 className="h-5 w-5 text-palme-500" />,
  error: <AlertCircle className="h-5 w-5 text-argile-500" />,
  info: <Info className="h-5 w-5 text-nuit-700" />,
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([])

  const toast = useCallback((type: Toast['type'], message: string) => {
    const id = ++seq
    setToasts((t) => [...t, { id, type, message }])
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4500)
  }, [])

  return (
    <Ctx.Provider value={{ toast }}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-20 z-[70] flex flex-col items-center gap-2 px-4 sm:bottom-6" aria-live="polite">
        {toasts.map((t) => (
          <div
            key={t.id}
            className="pointer-events-auto flex w-full max-w-sm items-center gap-3 rounded-2xl border border-sable-200 bg-white px-4 py-3 shadow-douce"
            role="status"
          >
            {icons[t.type]}
            <p className="flex-1 text-sm font-semibold text-encre-900">{t.message}</p>
            <button
              type="button"
              aria-label="Fermer la notification"
              className="rounded-lg p-1 text-encre-400 hover:text-encre-600"
              onClick={() => setToasts((x) => x.filter((y) => y.id !== t.id))}
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
    </Ctx.Provider>
  )
}

export const useToast = () => {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('useToast doit être dans <ToastProvider>')
  return ctx.toast
}
