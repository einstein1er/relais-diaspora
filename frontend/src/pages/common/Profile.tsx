import { useNavigate } from 'react-router-dom'
import { Card } from '@/components/Card'
import { Avatar } from '@/components/Avatar'
import { Badge } from '@/components/Badge'
import { Button } from '@/components/Button'
import { useAuth } from '@/lib/auth'
import {
  LogOut,
  ShieldCheck,
  ClipboardList,
  MessageSquare,
  Search,
  Scale,
  Bell,
  Wallet,
  Settings,
  ChevronRight,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import type { Role } from '@/api/types'

const roleLabel: Record<string, string> = {
  client: 'Client', provider: 'Intervenant', manager: 'Responsable', admin: 'Administrateur',
}

/** Raccourcis utiles selon le rôle — le profil n'est plus une page de réglages
 *  (Paramètres via le menu profil / cette page, notifications via la cloche). */
const quickLinks: Record<Role, { to: string; label: string; desc: string; icon: typeof ClipboardList }[]> = {
  client: [
    { to: '/app/demandes', label: 'Mes demandes', desc: 'Publier et suivre vos besoins', icon: ClipboardList },
    { to: '/app/missions', label: 'Mes missions', desc: 'Suivi, livraisons et paiements', icon: MessageSquare },
    { to: '/app/portefeuille', label: 'Historique & paiements', desc: 'Ce que vous avez payé et la répartition', icon: Wallet },
    { to: '/app/notifications', label: 'Notifications', desc: 'Offres, étapes et alertes', icon: Bell },
    { to: '/app/parametres', label: 'Paramètres', desc: 'Notifications, application, à propos', icon: Settings },
  ],
  provider: [
    { to: '/app/intervenant/demandes', label: 'Demandes à pourvoir', desc: 'Trouver votre prochaine mission', icon: Search },
    { to: '/app/missions', label: 'Mes missions', desc: 'Étapes, preuves et versements', icon: MessageSquare },
    { to: '/app/intervenant/statut', label: 'Statut de validation', desc: 'Votre dossier intervenant', icon: ShieldCheck },
    { to: '/app/portefeuille', label: 'Historique & paiements', desc: 'Gains, retraits et répartition', icon: Wallet },
    { to: '/app/notifications', label: 'Notifications', desc: 'Offres et messages', icon: Bell },
    { to: '/app/parametres', label: 'Paramètres', desc: 'Notifications, application, à propos', icon: Settings },
  ],
  manager: [
    { to: '/app/responsable', label: 'Validation', desc: 'Comptes intervenants en attente', icon: ShieldCheck },
    { to: '/app/responsable/alertes', label: 'Alertes', desc: 'Contacts détectés et signalements', icon: Bell },
    { to: '/app/responsable/litiges', label: 'Litiges', desc: 'Trancher les désaccords', icon: Scale },
    { to: '/app/parametres', label: 'Paramètres', desc: 'Notifications, application, à propos', icon: Settings },
  ],
  admin: [
    { to: '/app/responsable', label: 'Validation', desc: 'Comptes en attente', icon: ShieldCheck },
    { to: '/app/responsable/alertes', label: 'Alertes', desc: 'Signalements et détections', icon: Bell },
    { to: '/app/responsable/litiges', label: 'Litiges', desc: 'Décisions de litige', icon: Scale },
    { to: '/app/admin/parametres', label: 'Paramètres admin', desc: 'Configuration de la plateforme', icon: ShieldCheck },
    { to: '/app/admin/comptes', label: 'Comptes', desc: 'Créer et gérer les utilisateurs', icon: ShieldCheck },
    { to: '/app/admin/finances', label: 'Finances', desc: 'Flux, commissions et retraits', icon: Wallet },
    { to: '/app/admin/supervision', label: 'Supervision', desc: 'Vue d’ensemble de la plateforme', icon: ShieldCheck },
    { to: '/app/parametres', label: 'Paramètres', desc: 'Notifications, application, à propos', icon: Settings },
  ],
}

export default function ProfilePage() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  if (!user) return null
  const links = quickLinks[user.role] ?? quickLinks.client

  return (
    <div className="mx-auto max-w-lg space-y-5">
      <Card hero className="p-6">
        <div className="flex items-center gap-4">
          <Avatar pseudo={user.pseudo} url={user.avatar_url} size="lg" />
          <div>
            <h1 className="font-display text-2xl font-bold">{user.pseudo}</h1>
            <div className="mt-1 flex gap-2">
              <Badge tone="soleil">{roleLabel[user.role] ?? user.role}</Badge>
              <Badge tone={user.status === 'active' ? 'palme' : 'argile'}>
                {user.status === 'active' ? 'Compte actif' : user.status}
              </Badge>
            </div>
          </div>
        </div>
        {user.email && <p className="mt-4 text-sm text-white/75">{user.email}</p>}
      </Card>

      <div>
        <h2 className="mb-2 px-1 font-display text-sm font-bold uppercase tracking-wide text-encre-400">
          Accès rapides
        </h2>
        <Card className="divide-y divide-sable-100">
          {links.map((l) => (
            <Link
              key={l.to}
              to={l.to}
              className="group flex items-center gap-3 px-5 py-4 transition-colors hover:bg-sable-50"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-nuit-50 text-nuit-900">
                <l.icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold text-encre-900">{l.label}</span>
                <span className="block text-xs text-encre-400">{l.desc}</span>
              </span>
              <ChevronRight className="h-4 w-4 text-encre-300 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </Link>
          ))}
        </Card>
      </div>

      <Button
        variant="danger"
        size="lg"
        className="w-full"
        icon={<LogOut className="h-5 w-5" aria-hidden="true" />}
        onClick={async () => {
          await logout()
          navigate('/', { replace: true })
        }}
      >
        Se déconnecter
      </Button>
    </div>
  )
}
