import { useNavigate } from 'react-router-dom'
import { Card } from '@/components/Card'
import { Avatar } from '@/components/Avatar'
import { Badge } from '@/components/Badge'
import { Button } from '@/components/Button'
import { useAuth } from '@/lib/auth'
import { LogOut, ShieldCheck, Bell, Settings as SettingsIcon } from 'lucide-react'
import { Link } from 'react-router-dom'

const roleLabel: Record<string, string> = {
  client: 'Client', provider: 'Intervenant', manager: 'Responsable', admin: 'Administrateur',
}

export default function ProfilePage() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  if (!user) return null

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

      <Card className="divide-y divide-sable-100">
        <Link to="/app/parametres" className="flex items-center gap-3 px-5 py-4 transition-colors hover:bg-sable-50">
          <SettingsIcon className="h-5 w-5 text-nuit-900" aria-hidden="true" />
          <span className="font-semibold text-encre-900">Paramètres</span>
        </Link>
        <Link to="/app/parametres#notifications" className="flex items-center gap-3 px-5 py-4 transition-colors hover:bg-sable-50">
          <Bell className="h-5 w-5 text-nuit-900" aria-hidden="true" />
          <span className="font-semibold text-encre-900">Préférences de notifications</span>
        </Link>
        {user.role === 'provider' && (
          <Link to="/app/intervenant/statut" className="flex items-center gap-3 px-5 py-4 transition-colors hover:bg-sable-50">
            <ShieldCheck className="h-5 w-5 text-nuit-900" aria-hidden="true" />
            <span className="font-semibold text-encre-900">Statut de validation</span>
          </Link>
        )}
      </Card>

      <Button
        variant="danger"
        size="lg"
        className="w-full"
        icon={<LogOut className="h-5 w-5" aria-hidden="true" />}
        onClick={async () => {
          await logout()
          navigate('/connexion', { replace: true })
        }}
      >
        Se déconnecter
      </Button>
    </div>
  )
}
