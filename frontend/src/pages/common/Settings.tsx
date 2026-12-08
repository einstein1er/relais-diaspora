import { useState } from 'react'
import { Card } from '@/components/Card'
import { Button } from '@/components/Button'
import { useToast } from '@/components/Toast'
import { Download } from 'lucide-react'

/** Paramètres : notifications, install PWA, à propos. */
export default function SettingsPage() {
  const toast = useToast()
  const [notif, setNotif] = useState(() => localStorage.getItem('relais_notif_pref') !== 'off')

  const toggleNotif = (v: boolean) => {
    setNotif(v)
    localStorage.setItem('relais_notif_pref', v ? 'on' : 'off')
    toast('success', v ? 'Notifications activées.' : 'Notifications désactivées.')
  }

  const isStandalone = window.matchMedia('(display-mode: standalone)').matches

  const install = async () => {
    const w = window as unknown as {
      deferredPrompt?: { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> }
    }
    if (w.deferredPrompt) {
      await w.deferredPrompt.prompt()
      const { outcome } = await w.deferredPrompt.userChoice
      w.deferredPrompt = undefined
      if (outcome === 'accepted') toast('success', 'Application installée. Retrouvez-la sur votre écran d’accueil.')
    } else {
      toast('info', 'Installation : menu du navigateur → « Installer l’application » ou « Ajouter à l’écran d’accueil ».')
    }
  }

  return (
    <div className="mx-auto max-w-lg space-y-5">
      <h1 className="font-display text-2xl font-bold text-encre-900">Paramètres</h1>

      <Card className="p-5">
        <h2 className="font-bold text-encre-900">Notifications</h2>
        <label className="mt-3 flex min-h-12 cursor-pointer items-center justify-between gap-4">
          <span className="text-sm text-encre-600">Mises à jour de mission et messages</span>
          <input
            type="checkbox"
            checked={notif}
            onChange={(e) => toggleNotif(e.target.checked)}
            className="h-6 w-6 accent-nuit-900"
          />
        </label>
      </Card>

      <Card className="p-5">
        <h2 className="font-bold text-encre-900">Application</h2>
        <p className="mt-1 text-sm text-encre-600">
          {isStandalone
            ? 'Relais Diaspora est déjà installée sur cet appareil.'
            : 'Relais Diaspora est installable sur votre téléphone.'}
        </p>
        {!isStandalone && (
          <Button variant="outline" className="mt-4" icon={<Download className="h-4 w-4" />} onClick={install}>
            Installer l’application
          </Button>
        )}
      </Card>

      <Card className="p-5">
        <h2 className="font-bold text-encre-900">Confidentialité</h2>
        <p className="mt-1 text-sm leading-relaxed text-encre-600">
          Vos coordonnées (téléphone, e-mail) ne sont <strong>jamais affichées</strong> aux autres
          utilisateurs. Les messages sont analysés pour masquer automatiquement toute tentative
          de partage de contact.
        </p>
      </Card>
    </div>
  )
}
