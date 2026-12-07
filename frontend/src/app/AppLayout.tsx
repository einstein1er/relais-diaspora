import { useEffect } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { apiService } from '@/api'
import {
  Home,
  ClipboardList,
  MessageSquare,
  User as UserIcon,
  Search,
  ShieldCheck,
  Settings,
  Bell,
} from 'lucide-react'
import { useAuth } from '@/lib/auth'
import { startSessionKeepAlive } from '@/lib/session'
import { useOnline } from '@/lib/offline'
import { Avatar } from '@/components/Avatar'
import { WifiOff } from 'lucide-react'

interface NavItem {
  to: string
  label: string
  icon: typeof Home
  end?: boolean
  roles?: string[]
}

/** Navigation — filtrée par rôle : le client gère ses demandes,
 *  l'intervenant voit les demandes à pourvoir, le staff a ses écrans. */
const baseNav: NavItem[] = [
  { to: '/app', label: 'Accueil', icon: Home, end: true },
  { to: '/app/demandes', label: 'Demandes', icon: ClipboardList, roles: ['client'] },
  { to: '/app/intervenant/demandes', label: 'À pourvoir', icon: Search, roles: ['provider'] },
  { to: '/app/missions', label: 'Missions', icon: MessageSquare },
  { to: '/app/notifications', label: 'Notifications', icon: Bell },
  { to: '/app/profil', label: 'Profil', icon: UserIcon },
]

const staffNav: NavItem[] = [
  { to: '/app/responsable', label: 'Validation', icon: ShieldCheck, roles: ['manager', 'admin'] },
  { to: '/app/responsable/alertes', label: 'Alertes', icon: ShieldCheck, roles: ['manager', 'admin'] },
  { to: '/app/responsable/litiges', label: 'Litiges', icon: ClipboardList, roles: ['manager', 'admin'] },
  { to: '/app/admin/parametres', label: 'Paramètres', icon: Settings, roles: ['admin'] },
]

function navClass({ isActive }: { isActive: boolean }) {
  return `flex flex-col items-center gap-1 rounded-xl px-2 py-2 text-[11px] font-bold transition-colors ${
    isActive ? 'text-nuit-900' : 'text-encre-400 hover:text-encre-600'
  }`
}

/** Coquille applicative : sidebar desktop + barre basse mobile. */
export function AppLayout() {
  // La session glisse de 1 h tant que l'app reste au premier plan.
  useEffect(() => startSessionKeepAlive(), [])

  const { user } = useAuth()
  const online = useOnline()

  const role = user?.role ?? ''
  const visibleNav = baseNav.filter((i) => !i.roles || i.roles.includes(role))
  // Déjà 5 entrées max après filtrage des rôles — la 5e reste lisible en bas de page.
  const mobileNav = visibleNav
  const desktopNav = [...visibleNav.slice(0, -2), ...staffNav.filter((i) => !i.roles || i.roles.includes(role)), ...visibleNav.slice(-2)]

  // Pastille de non-lues sur l'entrée Notifications (toutes les 30 s).
  const notifsQ = useQuery({
    queryKey: ['notifications'],
    queryFn: () => apiService.listNotifications(),
    enabled: !!user,
    refetchInterval: 30_000,
  })
  const unread = notifsQ.data?.filter((n) => !n.read).length ?? 0
  const badge = unread > 0 ? (
    <span
      className="absolute -right-1.5 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-argile-500 px-1 text-[9px] font-bold leading-none text-white"
      aria-label={`${unread} notification${unread > 1 ? 's' : ''} non lue${unread > 1 ? 's' : ''}`}
    >
      {unread > 9 ? '9+' : unread}
    </span>
  ) : null

  return (
    <div className="flex min-h-dvh bg-sable-50">
      {/* Sidebar desktop */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-sable-200 bg-white lg:flex">
        <div className="flex h-16 items-center gap-2.5 border-b border-sable-100 px-5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-nuit-900 font-display text-lg font-bold text-soleil-400">R</div>
          <span className="font-display text-lg font-bold text-nuit-900">Relais Diaspora</span>
        </div>
        <nav className="flex-1 space-y-1 overflow-y-auto p-4" aria-label="Navigation principale">
          {desktopNav.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-bold transition-colors ${
                  isActive ? 'bg-nuit-900 text-white' : 'text-encre-600 hover:bg-sable-50 hover:text-encre-900'
                }`
              }
            >
              <span className="relative inline-flex">
                <item.icon className="h-5 w-5" aria-hidden="true" />
                {item.to === '/app/notifications' && badge}
              </span>
              {item.label}
            </NavLink>
          ))}
        </nav>
        <div className="border-t border-sable-100 p-4">
          <div className="flex items-center gap-3">
            <Avatar pseudo={user?.pseudo ?? '?'} url={user?.avatar_url} size="sm" />
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-encre-900">{user?.pseudo}</p>
              <p className="text-xs capitalize text-encre-400">{user?.role}</p>
            </div>
          </div>
        </div>
      </aside>

      {/* Contenu */}
      <div className="flex min-h-dvh min-w-0 flex-1 flex-col lg:pl-64">
        {!online && (
          <div className="sticky top-0 z-30 flex items-center justify-center gap-2 bg-soleil-500 px-4 py-2 text-sm font-bold text-nuit-950" role="alert">
            <WifiOff className="h-4 w-4" aria-hidden="true" />
            Vous êtes hors connexion — les actions d'envoi sont suspendues.
          </div>
        )}
        <main className="flex-1 px-4 pb-24 pt-5 sm:px-6 lg:px-8 lg:pb-10" id="contenu">
          <Outlet />
        </main>
      </div>

      {/* Barre de navigation basse — mobile */}
      <nav
        className="fixed inset-x-0 bottom-0 z-40 border-t border-sable-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden"
        aria-label="Navigation mobile"
      >
        <div className="mx-auto flex max-w-md items-stretch justify-around">
          {mobileNav.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.end} className={navClass}>
              <span className="relative inline-flex">
                <item.icon className="h-6 w-6" aria-hidden="true" />
                {item.to === '/app/notifications' && badge}
              </span>
              {item.label}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  )
}
