import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { apiService } from '@/api'
import {
  Home,
  ClipboardList,
  MessageSquare,
  User as UserIcon,
  Users,
  Wallet as WalletIcon,
  Landmark,
  Search,
  LayoutGrid,
  Car,
  ScrollText,
  Activity,
  MessageSquarePlus,
  ShieldCheck,
  Settings,
  Bell,
  Sparkles,
  LogOut,
  ChevronUp,
} from 'lucide-react'
import { useAuth } from '@/lib/auth'
import { startSessionKeepAlive } from '@/lib/session'
import { useOnline } from '@/lib/offline'
import { Avatar } from '@/components/Avatar'
import { WifiOff } from 'lucide-react'
import { timeAgo } from '@/lib/format'

interface NavItem {
  to: string
  label: string
  icon: typeof Home
  end?: boolean
  roles?: string[]
}

/** Navigation principale — filtrée par rôle : le client gère ses demandes,
 *  l'intervenant voit les demandes à pourvoir. */
const mainNav: NavItem[] = [
  { to: '/app', label: 'Accueil', icon: Home, end: true },
  { to: '/app/services', label: 'Services', icon: LayoutGrid, roles: ['client'] },
  { to: '/app/demandes', label: 'Demandes', icon: ClipboardList, roles: ['client'] },
  { to: '/app/intervenant/demandes', label: 'À pourvoir', icon: Search, roles: ['provider'] },
  { to: '/app/missions', label: 'Missions', icon: MessageSquare },
  { to: '/app/portefeuille', label: 'Historique & paiements', icon: WalletIcon, roles: ['provider', 'client'] },
]

const staffNav: NavItem[] = [
  { to: '/app/responsable', label: 'Validation', icon: ShieldCheck, roles: ['manager', 'admin'], end: true },
  { to: '/app/responsable/alertes', label: 'Alertes', icon: ShieldCheck, roles: ['manager', 'admin'], end: true },
  { to: '/app/responsable/litiges', label: 'Litiges', icon: ClipboardList, roles: ['manager', 'admin'], end: true },
  { to: '/app/admin/comptes', label: 'Comptes', icon: Users, roles: ['admin'] },
  { to: '/app/admin/finances', label: 'Finances', icon: Landmark, roles: ['admin'] },
  { to: '/app/admin/tarifs', label: 'Tarifs', icon: Car, roles: ['admin'] },
  { to: '/app/admin/journal', label: 'Journal', icon: ScrollText, roles: ['admin', 'manager'] },
  { to: '/app/admin/supervision', label: 'Supervision', icon: Activity, roles: ['admin', 'manager'] },
  { to: '/app/admin/services-perso', label: 'Sur mesure', icon: MessageSquarePlus, roles: ['admin', 'manager'] },
  // Paramètres toujours en bas de la liste sidebar (admin uniquement —
  // les autres rôles y accèdent via le menu profil en bas de sidebar).
  { to: '/app/admin/parametres', label: 'Paramètres', icon: Settings, roles: ['admin'], end: true },
]

/** Menu du bas de sidebar — Profil, Paramètres, Nouveautés, Déconnexion. */
const userMenu: { to?: string; label: string; icon: typeof Home; danger?: boolean }[] = [
  { to: '/app/profil', label: 'Profil', icon: UserIcon },
  { to: '/app/parametres', label: 'Paramètres', icon: Settings },
  { to: '/app/nouveautes', label: 'Nouveautés', icon: Sparkles },
  { label: 'Déconnexion', icon: LogOut, danger: true },
]

function navClass({ isActive }: { isActive: boolean }) {
  return `flex flex-col items-center gap-1 rounded-xl px-2 py-2 text-[11px] font-bold transition-colors ${
    isActive ? 'text-nuit-900' : 'text-encre-400 hover:text-encre-600'
  }`
}

function sideLinkClass({ isActive }: { isActive: boolean }) {
  return `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-bold transition-colors ${
    isActive ? 'bg-nuit-900 text-white' : 'text-encre-600 hover:bg-sable-50 hover:text-encre-900'
  }`
}

/** Coquille applicative : sidebar desktop (style plateforme) + barre basse mobile
 *  + cloche de notifications en haut à droite du contenu. */
export function AppLayout() {
  // La session glisse de 1 h tant que l'app reste au premier plan.
  useEffect(() => startSessionKeepAlive(), [])

  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const online = useOnline()
  const [menuOpen, setMenuOpen] = useState(false)
  const [notifOpen, setNotifOpen] = useState(false)

  const signOut = async () => {
    setMenuOpen(false)
    await logout()
    navigate('/', { replace: true })
  }

  const role = user?.role ?? ''
  const inRole = (i: NavItem) => !i.roles || i.roles.includes(role)
  const visibleMain = mainNav.filter(inRole)
  const desktopNav = [...visibleMain.slice(0, -1), ...staffNav.filter(inRole), ...visibleMain.slice(-1)]
  const mobileNav = [...visibleMain, { to: '/app/profil', label: 'Profil', icon: UserIcon }]

  // Pastille de non-lues (toutes les 30 s) — cloche en haut à droite.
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
            <NavLink key={item.to} to={item.to} end={item.end} className={sideLinkClass}>
              <item.icon className="h-5 w-5" aria-hidden="true" />
              {item.label}
            </NavLink>
          ))}
        </nav>
        {/* Carte profil → menu vertical (Profil, Paramètres, Nouveautés, Déconnexion) */}
        <div className="relative border-t border-sable-100 p-4">
          {menuOpen && (
            <div className="fixed inset-0 z-40" onClick={() => setMenuOpen(false)} aria-hidden="true" />
          )}
          <button
            type="button"
            onClick={() => setMenuOpen((o) => !o)}
            aria-expanded={menuOpen}
            aria-haspopup="menu"
            className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-left transition-colors hover:bg-sable-50"
          >
            <Avatar pseudo={user?.pseudo ?? '?'} url={user?.avatar_url} size="sm" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-bold text-encre-900">{user?.pseudo}</p>
              <p className="text-xs capitalize text-encre-400">{user?.role}</p>
            </div>
            <ChevronUp className={`h-4 w-4 shrink-0 text-encre-400 transition-transform ${menuOpen ? 'rotate-180' : ''}`} aria-hidden="true" />
          </button>
          {menuOpen && (
            <div className="absolute inset-x-4 bottom-full z-50 mb-2 overflow-hidden rounded-2xl border border-sable-200 bg-white py-1.5 shadow-xl" role="menu">
              {userMenu.map((item) =>
                item.to ? (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    role="menuitem"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-3 px-4 py-2.5 text-sm font-bold text-encre-700 transition-colors hover:bg-sable-50"
                  >
                    <item.icon className="h-4 w-4 text-encre-400" aria-hidden="true" />
                    {item.label}
                  </NavLink>
                ) : (
                  <button
                    key={item.label}
                    type="button"
                    role="menuitem"
                    onClick={() => void signOut()}
                    className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm font-bold text-argile-600 transition-colors hover:bg-argile-50"
                  >
                    <item.icon className="h-4 w-4" aria-hidden="true" />
                    {item.label}
                  </button>
                ),
              )}
            </div>
          )}
        </div>
      </aside>

      {/* Contenu */}
      <div className="flex min-h-dvh min-w-0 flex-1 flex-col lg:pl-64">
        {/* Barre supérieure : cloche de notifications à droite (menu déroulant) */}
        <header className="sticky top-0 z-30 flex min-h-14 items-center justify-end gap-2 border-b border-sable-200/70 bg-sable-50/90 px-4 pb-2 pt-[env(safe-area-inset-top)] backdrop-blur sm:px-6 lg:px-8">
          <div className="relative">
            {notifOpen && (
              <div className="fixed inset-0 z-40" onClick={() => setNotifOpen(false)} aria-hidden="true" />
            )}
            <button
              type="button"
              onClick={() => setNotifOpen((o) => !o)}
              aria-expanded={notifOpen}
              aria-haspopup="menu"
              aria-label={unread > 0 ? `${unread} notifications non lues` : 'Notifications'}
              className="relative flex h-11 w-11 items-center justify-center rounded-xl text-encre-600 transition-colors hover:bg-sable-100 hover:text-encre-900"
            >
              <Bell className="h-6 w-6" aria-hidden="true" />
              {badge}
            </button>
            {notifOpen && (
              <div className="absolute right-0 top-full z-50 mt-2 w-80 max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border border-sable-200 bg-white shadow-xl" role="menu">
                <p className="border-b border-sable-100 px-4 py-2.5 text-xs font-bold uppercase tracking-wide text-encre-400">
                  Notifications{unread > 0 ? ` · ${unread} non lue${unread > 1 ? 's' : ''}` : ''}
                </p>
                <div className="max-h-80 overflow-y-auto">
                  {(notifsQ.data ?? []).length === 0 ? (
                    <p className="px-4 py-6 text-center text-sm text-encre-400">Aucune notification.</p>
                  ) : (
                    (notifsQ.data ?? []).slice(0, 6).map((n) => (
                      <Link
                        key={n.id}
                        to={n.link ?? '/app/notifications'}
                        role="menuitem"
                        onClick={() => setNotifOpen(false)}
                        className={`block border-b border-sable-50 px-4 py-3 transition-colors last:border-0 hover:bg-sable-50 ${n.read ? '' : 'bg-nuit-50/50'}`}
                      >
                        <p className={`text-sm ${n.read ? 'font-semibold text-encre-600' : 'font-bold text-encre-900'}`}>{n.title}</p>
                        {n.body && <p className="mt-0.5 line-clamp-2 text-xs text-encre-500">{n.body}</p>}
                        <p className="mt-1 text-[11px] text-encre-400">{timeAgo(n.created_at)}</p>
                      </Link>
                    ))
                  )}
                </div>
                <Link
                  to="/app/notifications"
                  onClick={() => setNotifOpen(false)}
                  className="block border-t border-sable-100 px-4 py-2.5 text-center text-sm font-bold text-nuit-900 transition-colors hover:bg-sable-50"
                >
                  Voir toutes les notifications
                </Link>
              </div>
            )}
          </div>
        </header>

        {!online && (
          <div className="sticky top-[calc(3.5rem+env(safe-area-inset-top))] z-30 flex items-center justify-center gap-2 bg-soleil-500 px-4 py-2 text-sm font-bold text-nuit-950" role="alert">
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
              <item.icon className="h-6 w-6" aria-hidden="true" />
              {item.label}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  )
}
